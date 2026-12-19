from django.db.models import Count, Prefetch, Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import generics, mixins, permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsModeratorOrReadOnly
from config.exceptions import Conflict

from . import services
from .filters import AttemptFilter, QuestionFilter, SavedQuestionFilter
from .models import AttemptItem, Category, Collection, Question, SavedQuestion, TestAttempt
from .serializers import (
    AnswerSubmitSerializer,
    AttemptCreateSerializer,
    AttemptDetailSerializer,
    AttemptItemSerializer,
    AttemptListSerializer,
    CategorySerializer,
    CollectionDetailSerializer,
    CollectionQuestionSerializer,
    CollectionSerializer,
    QuestionPublicSerializer,
    QuestionSerializer,
    SavedQuestionSerializer,
    TrialCheckSerializer,
)

QUESTION_QS = Question.objects.select_related("category").prefetch_related("options")


class CategoryViewSet(viewsets.ModelViewSet):
    """
    Question categories. Guests/users: read. Moderators: create, update, delete.
    Query params: ?search=, ?ordering=name|-questions_count, ?page=, ?page_size=
    """

    serializer_class = CategorySerializer
    permission_classes = [IsModeratorOrReadOnly]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "questions_count"]
    ordering = ["name"]

    def get_queryset(self):
        return Category.objects.annotate(questions_count=Count("questions"))

    def perform_destroy(self, instance):
        if instance.questions.exists():
            raise Conflict("Category has questions. Move or delete them first.")
        instance.delete()


class QuestionViewSet(viewsets.ModelViewSet):
    """
    Question bank (study mode: correct answers are shown).
    Guests/users: read. Moderators: create, update, delete (options are sent nested).
    Query params: ?category=, ?category_slug=, ?difficulty=easy|medium|hard, ?has_image=true|false,
    ?search=, ?ordering=id|-created_at|category__name, ?page=, ?page_size=
    """

    queryset = QUESTION_QS
    serializer_class = QuestionSerializer
    permission_classes = [IsModeratorOrReadOnly]
    filterset_class = QuestionFilter
    search_fields = ["text", "explanation", "rule_reference"]
    ordering_fields = ["id", "created_at", "category__name", "difficulty"]
    ordering = ["id"]


class AttemptViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """
    The current user's test attempts.
    Query params (list): ?category=, ?mode=random|mistakes|collection, ?finished=true|false,
    ?started_after=YYYY-MM-DD, ?started_before=YYYY-MM-DD, ?ordering=-started_at|-percent|-score, ?page=
    """

    permission_classes = [permissions.IsAuthenticated]
    filterset_class = AttemptFilter
    ordering_fields = ["started_at", "finished_at", "score", "percent"]
    ordering = ["-started_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # schema generation, no real user
            return TestAttempt.objects.none()
        qs = (
            TestAttempt.objects.filter(user=self.request.user)
            .select_related("category", "collection")
            .annotate(
                answered=Count("items", filter=Q(items__answered_at__isnull=False)),
                percent=services.percent_expression(),
            )
        )
        if self.action in ("retrieve", "create", "finish"):
            qs = qs.prefetch_related(
                Prefetch(
                    "items",
                    queryset=AttemptItem.objects.select_related("question__category").prefetch_related(
                        "question__options"
                    ),
                )
            )
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return AttemptListSerializer
        if self.action == "create":
            return AttemptCreateSerializer
        if self.action == "answer":
            return AnswerSubmitSerializer
        return AttemptDetailSerializer

    def _detail(self, pk, status_code=status.HTTP_200_OK):
        attempt = self.get_queryset().get(pk=pk)
        return Response(AttemptDetailSerializer(attempt, context=self.get_serializer_context()).data, status=status_code)

    @extend_schema(request=AttemptCreateSerializer, responses={201: AttemptDetailSerializer})
    def create(self, request, *args, **kwargs):
        """Start a test: random / work on mistakes / from one of your collections."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        attempt = services.start_attempt(request.user, **serializer.validated_data)
        return self._detail(attempt.pk, status.HTTP_201_CREATED)

    @extend_schema(request=AnswerSubmitSerializer, responses={200: AttemptItemSerializer})
    @action(detail=True, methods=["post"])
    def answer(self, request, pk=None):
        """Answer one question. Returns the correct option and explanation right away."""
        attempt = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = services.answer_question(
            attempt,
            question_id=serializer.validated_data["question"],
            option_id=serializer.validated_data["option"],
        )
        return Response(AttemptItemSerializer(item, context=self.get_serializer_context()).data)

    @extend_schema(request=None, responses={200: AttemptDetailSerializer})
    @action(detail=True, methods=["post"])
    def finish(self, request, pk=None):
        """Finish the test and calculate the score (unanswered questions count as wrong)."""
        attempt = services.finish_attempt(self.get_object())
        return self._detail(attempt.pk)


class MistakesView(generics.ListAPIView):
    """
    'Work on mistakes': questions whose latest answer by the current user was wrong.
    Query params: ?category=, ?difficulty=, ?search=, ?page=
    """

    serializer_class = QuestionSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_class = QuestionFilter
    search_fields = ["text"]
    ordering_fields = ["id", "category__name"]
    ordering = ["id"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # schema generation, no real user
            return Question.objects.none()
        return services.mistakes_queryset(self.request.user).select_related("category").prefetch_related("options")


class StatsView(APIView):
    """Current user's progress: totals, accuracy per category, last 10 results."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def get(self, request):
        return Response(services.user_stats(request.user))


class TrialQuestionsView(APIView):
    """Guest trial test: random questions WITHOUT answers. Nothing is saved."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter("category", int, required=False),
            OpenApiParameter("size", int, required=False, description="1-10, default 10"),
        ],
        responses={200: QuestionPublicSerializer(many=True)},
    )
    def get(self, request):
        try:
            size = int(request.query_params.get("size", 10))
            category = request.query_params.get("category")
            category = int(category) if category else None
        except ValueError:
            raise ValidationError({"detail": "size and category must be integers."})
        if not 1 <= size <= 10:
            raise ValidationError({"size": "Must be between 1 and 10."})

        qs = QUESTION_QS
        if category is not None:
            if not Category.objects.filter(pk=category).exists():
                raise NotFound("Category not found.")
            qs = qs.filter(category_id=category)
        questions = list(qs.order_by("?")[:size])
        return Response(QuestionPublicSerializer(questions, many=True).data)


class TrialCheckView(APIView):
    """Check a guest's trial answers. Returns the score and correct answers; nothing is saved."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=TrialCheckSerializer,
        responses={
            200: inline_serializer(
                "TrialResult",
                {"score": serializers.IntegerField(), "total": serializers.IntegerField(), "results": serializers.ListField()},
            )
        },
    )
    def post(self, request):
        serializer = TrialCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(services.check_trial(serializer.validated_data["answers"]))


class SavedQuestionViewSet(viewsets.ModelViewSet):
    """
    Bookmarks with personal notes.
    Query params: ?category=, ?difficulty=, ?search= (question text or note), ?ordering=-created_at, ?page=
    """

    serializer_class = SavedQuestionSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_class = SavedQuestionFilter
    search_fields = ["question__text", "note"]
    ordering_fields = ["created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # schema generation, no real user
            return SavedQuestion.objects.none()
        return SavedQuestion.objects.filter(user=self.request.user).select_related("question__category").prefetch_related(
            "question__options"
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CollectionViewSet(viewsets.ModelViewSet):
    """
    The current user's own question collections.
    Query params: ?search=, ?ordering=name|-updated_at|-questions_count, ?page=
    """

    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete"]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "updated_at", "questions_count"]
    ordering = ["-updated_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # schema generation, no real user
            return Collection.objects.none()
        qs = Collection.objects.filter(user=self.request.user).annotate(questions_count=Count("questions"))
        if self.action == "retrieve":
            qs = qs.prefetch_related(Prefetch("questions", queryset=QUESTION_QS))
        return qs

    def get_serializer_class(self):
        if self.action == "retrieve":
            return CollectionDetailSerializer
        if self.action in ("add_question",):
            return CollectionQuestionSerializer
        return CollectionSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @extend_schema(request=CollectionQuestionSerializer, responses={201: None})
    @action(detail=True, methods=["post"], url_path="questions")
    def add_question(self, request, pk=None):
        """Add a question to the collection."""
        collection = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = serializer.validated_data["question"]
        if collection.questions.filter(pk=question.pk).exists():
            raise Conflict("The question is already in this collection.")
        collection.questions.add(question)
        collection.save(update_fields=["updated_at"])
        return Response({"collection": collection.pk, "question": question.pk}, status=status.HTTP_201_CREATED)

    @extend_schema(request=None, responses={204: None})
    @action(detail=True, methods=["delete"], url_path=r"questions/(?P<question_id>\d+)")
    def remove_question(self, request, pk=None, question_id=None):
        """Remove a question from the collection."""
        collection = self.get_object()
        if not collection.questions.filter(pk=question_id).exists():
            raise NotFound("The question is not in this collection.")
        collection.questions.remove(question_id)
        collection.save(update_fields=["updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
