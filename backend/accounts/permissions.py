from rest_framework import permissions


def _is_moderator(user) -> bool:
    return bool(user and user.is_authenticated and user.is_moderator)


class IsModerator(permissions.BasePermission):
    def has_permission(self, request, view):
        return _is_moderator(request.user)


class IsModeratorOrReadOnly(permissions.BasePermission):
    """Anyone (incl. guests) can read; only moderators can create/edit/delete."""

    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or _is_moderator(request.user)
