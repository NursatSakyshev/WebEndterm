from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AttemptViewSet,
    CategoryViewSet,
    CollectionViewSet,
    MistakesView,
    QuestionViewSet,
    SavedQuestionViewSet,
    StatsView,
    TrialCheckView,
    TrialQuestionsView,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("questions", QuestionViewSet, basename="question")
router.register("attempts", AttemptViewSet, basename="attempt")
router.register("saved", SavedQuestionViewSet, basename="saved")
router.register("collections", CollectionViewSet, basename="collection")

urlpatterns = [
    path("mistakes/", MistakesView.as_view(), name="mistakes"),
    path("stats/me/", StatsView.as_view(), name="stats-me"),
    path("trial/questions/", TrialQuestionsView.as_view(), name="trial-questions"),
    path("trial/check/", TrialCheckView.as_view(), name="trial-check"),
    *router.urls,
]
