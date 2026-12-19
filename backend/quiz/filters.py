import django_filters

from .models import Question, SavedQuestion, TestAttempt


class QuestionFilter(django_filters.FilterSet):
    category = django_filters.NumberFilter(field_name="category_id")
    category_slug = django_filters.CharFilter(field_name="category__slug")
    difficulty = django_filters.ChoiceFilter(choices=Question.Difficulty.choices)
    has_image = django_filters.BooleanFilter(method="filter_has_image")

    class Meta:
        model = Question
        fields = ["category", "category_slug", "difficulty", "has_image"]

    def filter_has_image(self, queryset, name, value):
        return queryset.exclude(image_url="") if value else queryset.filter(image_url="")


class AttemptFilter(django_filters.FilterSet):
    category = django_filters.NumberFilter(field_name="category_id")
    mode = django_filters.ChoiceFilter(choices=TestAttempt.Mode.choices)
    finished = django_filters.BooleanFilter(field_name="finished_at", lookup_expr="isnull", exclude=True)
    started_after = django_filters.DateFilter(field_name="started_at", lookup_expr="date__gte")
    started_before = django_filters.DateFilter(field_name="started_at", lookup_expr="date__lte")

    class Meta:
        model = TestAttempt
        fields = ["category", "mode", "finished", "started_after", "started_before"]


class SavedQuestionFilter(django_filters.FilterSet):
    category = django_filters.NumberFilter(field_name="question__category_id")
    difficulty = django_filters.ChoiceFilter(field_name="question__difficulty", choices=Question.Difficulty.choices)

    class Meta:
        model = SavedQuestion
        fields = ["category", "difficulty"]
