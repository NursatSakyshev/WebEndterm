from django.contrib.auth import get_user_model
from django.db.models import Count
from drf_spectacular.utils import extend_schema
from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .permissions import IsModerator
from .serializers import LogoutSerializer, RegisterSerializer, UserRoleSerializer, UserSerializer

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """Sign up. Returns the user and a JWT pair so the client is logged in immediately."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    @extend_schema(responses={201: UserSerializer})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    """Log out: blacklist the refresh token so it can't be used again."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=LogoutSerializer, responses={205: None})
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            RefreshToken(serializer.validated_data["refresh"]).blacklist()
        except TokenError:
            return Response(
                {"error": {"status": 400, "message": "Invalid or expired refresh token", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(generics.RetrieveUpdateDestroyAPIView):
    """Current user's account: view, edit profile, delete account."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "patch", "delete"]

    def get_object(self):
        return self.request.user


class UserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """
    Moderator-only user management (change role / activate).
    Query params: ?search=, ?role=user|moderator, ?is_active=, ?ordering=date_joined|username|attempts_count, ?page=
    """

    serializer_class = UserRoleSerializer
    permission_classes = [IsModerator]
    http_method_names = ["get", "patch"]
    search_fields = ["username", "email"]
    filterset_fields = ["role", "is_active"]
    ordering_fields = ["date_joined", "username", "attempts_count"]
    ordering = ["-date_joined"]

    def get_queryset(self):
        return User.objects.annotate(attempts_count=Count("attempts"))
