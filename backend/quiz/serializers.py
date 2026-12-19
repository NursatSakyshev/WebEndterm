from django.db import transaction
from rest_framework import serializers

from .models import AnswerOption, AttemptItem, Category, Collection, Question, SavedQuestion, TestAttempt


# ---------- Categories ----------


class CategorySerializer(serializers.ModelSerializer):
    questions_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "questions_count")
        read_only_fields = ("id", "slug", "questions_count")


class CategoryShortSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug")


# ---------- Questions ----------


class AnswerOptionSerializer(serializers.ModelSerializer):
    """Option with the correct flag: used for browsing questions and for moderators."""

    id = serializers.IntegerField(required=False)

    class Meta:
        model = AnswerOption
        fields = ("id", "text", "is_correct")


class AnswerOptionPublicSerializer(serializers.ModelSerializer):
    """Option WITHOUT the correct flag: used inside a running test."""

    class Meta:
        model = AnswerOption
        fields = ("id", "text")


class QuestionSerializer(serializers.ModelSerializer):
    """Read + moderator write. Options are nested and written together with the question."""

    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all())
    category_detail = CategoryShortSerializer(source="category", read_only=True)
    options = AnswerOptionSerializer(many=True)
    saved_id = serializers.SerializerMethodField(help_text="Id of the current user's bookmark, or null")

    class Meta:
        model = Question
        fields = (
            "id",
            "category",
            "category_detail",
            "text",
            "explanation",
            "rule_reference",
            "difficulty",
            "image_url",
            "options",
            "saved_id",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def get_saved_id(self, obj) -> int | None:
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        # one query per request: the context is shared by all nested/listed serializers
        saved = self.context.get("_saved_map")
        if saved is None:
            saved = dict(SavedQuestion.objects.filter(user=request.user).values_list("question_id", "id"))
            self.context["_saved_map"] = saved
        return saved.get(obj.id)

    def validate_options(self, options):
        if len(options) < 2:
            raise serializers.ValidationError("A question needs at least 2 options.")
        if len(options) > 6:
            raise serializers.ValidationError("A question can have at most 6 options.")
        if sum(1 for o in options if o.get("is_correct")) != 1:
            raise serializers.ValidationError("Exactly one option must be correct.")
        return options

    @transaction.atomic
    def create(self, validated_data):
        options = validated_data.pop("options")
        question = Question.objects.create(**validated_data)
        AnswerOption.objects.bulk_create(
            AnswerOption(question=question, text=o["text"], is_correct=o.get("is_correct", False)) for o in options
        )
        return question

    @transaction.atomic
    def update(self, instance, validated_data):
        options = validated_data.pop("options", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if options is not None:
            # options with an id are updated, without an id are created, missing ones are removed
            existing = {o.id: o for o in instance.options.all()}
            keep_ids = set()
            for data in options:
                option_id = data.get("id")
                if option_id is not None:
                    if option_id not in existing:
                        raise serializers.ValidationError(
                            {"options": f"Option {option_id} does not belong to this question."}
                        )
                    option = existing[option_id]
                    option.text = data["text"]
                    option.is_correct = data.get("is_correct", False)
                    option.save()
                    keep_ids.add(option_id)
                else:
                    keep_ids.add(
                        AnswerOption.objects.create(
                            question=instance, text=data["text"], is_correct=data.get("is_correct", False)
                        ).id
                    )
            instance.options.exclude(id__in=keep_ids).delete()
        return instance


class QuestionPublicSerializer(serializers.ModelSerializer):
    """Question for a running test: no correct answer, no explanation."""

    options = AnswerOptionPublicSerializer(many=True, read_only=True)
    category = CategoryShortSerializer(read_only=True)

    class Meta:
        model = Question
        fields = ("id", "category", "text", "difficulty", "image_url", "options")


# ---------- Attempts ----------


class AttemptCreateSerializer(serializers.Serializer):
    mode = serializers.ChoiceField(choices=TestAttempt.Mode.choices, default=TestAttempt.Mode.RANDOM)
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all(), required=False, allow_null=True)
    collection = serializers.PrimaryKeyRelatedField(queryset=Collection.objects.all(), required=False, allow_null=True)
    size = serializers.IntegerField(min_value=1, max_value=40, default=20)

    def validate_collection(self, collection):
        if collection and collection.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Collection not found.")
        return collection

    def validate(self, attrs):
        if attrs["mode"] == TestAttempt.Mode.COLLECTION and not attrs.get("collection"):
            raise serializers.ValidationError({"collection": "Required for mode 'collection'."})
        return attrs


class AttemptItemSerializer(serializers.ModelSerializer):
    """The correct answer and explanation are revealed only after the question is answered
    (or the attempt is finished)."""

    question = QuestionPublicSerializer(read_only=True)
    correct_option = serializers.SerializerMethodField()
    explanation = serializers.SerializerMethodField()
    rule_reference = serializers.SerializerMethodField()

    class Meta:
        model = AttemptItem
        fields = (
            "id",
            "position",
            "question",
            "selected_option",
            "is_correct",
            "answered_at",
            "correct_option",
            "explanation",
            "rule_reference",
        )

    def _revealed(self, item):
        return item.answered_at is not None or item.attempt.is_finished

    def get_correct_option(self, item) -> int | None:
        if not self._revealed(item):
            return None
        correct = next((o for o in item.question.options.all() if o.is_correct), None)
        return correct.id if correct else None

    def get_explanation(self, item) -> str | None:
        return item.question.explanation if self._revealed(item) else None

    def get_rule_reference(self, item) -> str | None:
        return item.question.rule_reference if self._revealed(item) else None


class AttemptListSerializer(serializers.ModelSerializer):
    category = CategoryShortSerializer(read_only=True)
    collection_name = serializers.CharField(source="collection.name", read_only=True, default=None)
    percent = serializers.IntegerField(read_only=True)
    answered = serializers.IntegerField(read_only=True)
    is_finished = serializers.BooleanField(read_only=True)

    class Meta:
        model = TestAttempt
        fields = (
            "id",
            "mode",
            "category",
            "collection_name",
            "started_at",
            "finished_at",
            "is_finished",
            "score",
            "total",
            "answered",
            "percent",
        )


class AttemptDetailSerializer(AttemptListSerializer):
    items = AttemptItemSerializer(many=True, read_only=True)

    class Meta(AttemptListSerializer.Meta):
        fields = AttemptListSerializer.Meta.fields + ("items",)


class AnswerSubmitSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    option = serializers.IntegerField()


# ---------- Trial test (guests) ----------


class TrialCheckSerializer(serializers.Serializer):
    answers = AnswerSubmitSerializer(many=True, allow_empty=False, max_length=40)


# ---------- Saved questions ----------


class SavedQuestionSerializer(serializers.ModelSerializer):
    question = QuestionSerializer(read_only=True)
    question_id = serializers.PrimaryKeyRelatedField(
        queryset=Question.objects.all(), source="question", write_only=True
    )

    class Meta:
        model = SavedQuestion
        fields = ("id", "question", "question_id", "note", "created_at")
        read_only_fields = ("id", "created_at")

    def validate(self, attrs):
        user = self.context["request"].user
        question = attrs.get("question")
        if self.instance is not None and question and question != self.instance.question:
            raise serializers.ValidationError({"question_id": "Can't change the question of a bookmark."})
        if self.instance is None and SavedQuestion.objects.filter(user=user, question=question).exists():
            raise serializers.ValidationError({"question_id": "This question is already saved."})
        return attrs


# ---------- Collections ----------


class CollectionSerializer(serializers.ModelSerializer):
    questions_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Collection
        fields = ("id", "name", "description", "questions_count", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_name(self, name):
        user = self.context["request"].user
        qs = Collection.objects.filter(user=user, name__iexact=name)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("You already have a collection with this name.")
        return name


class CollectionDetailSerializer(CollectionSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta(CollectionSerializer.Meta):
        fields = CollectionSerializer.Meta.fields + ("questions",)


class CollectionQuestionSerializer(serializers.Serializer):
    question = serializers.PrimaryKeyRelatedField(queryset=Question.objects.all())
