from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    """Topic of the traffic rules: road signs, intersections, overtaking..."""

    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, allow_unicode=True, blank=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Question(models.Model):
    class Difficulty(models.TextChoices):
        EASY = "easy", "Easy"
        MEDIUM = "medium", "Medium"
        HARD = "hard", "Hard"

    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="questions")
    text = models.TextField()
    explanation = models.TextField(blank=True)
    rule_reference = models.CharField(max_length=100, blank=True, help_text="e.g. 'ПДД РК, раздел 24, п. 2'")
    difficulty = models.CharField(max_length=10, choices=Difficulty.choices, default=Difficulty.MEDIUM)
    image_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.text[:60]


class AnswerOption(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="options")
    text = models.CharField(max_length=500)
    is_correct = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.text


class TestAttempt(models.Model):
    """One test run of a logged-in user. Guests use the trial endpoints, which save nothing."""

    class Mode(models.TextChoices):
        RANDOM = "random", "Random questions"
        MISTAKES = "mistakes", "Work on mistakes"
        COLLECTION = "collection", "From a collection"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="attempts")
    mode = models.CharField(max_length=20, choices=Mode.choices, default=Mode.RANDOM)
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, related_name="attempts", null=True, blank=True)
    collection = models.ForeignKey(
        "Collection", on_delete=models.SET_NULL, related_name="attempts", null=True, blank=True
    )
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    score = models.PositiveIntegerField(default=0)
    total = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-started_at"]

    @property
    def is_finished(self) -> bool:
        return self.finished_at is not None

    def __str__(self):
        return f"Attempt #{self.pk} ({self.user})"


class AttemptItem(models.Model):
    """A question inside an attempt (fixed order) and the user's answer to it, once given."""

    attempt = models.ForeignKey(TestAttempt, on_delete=models.CASCADE, related_name="items")
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="attempt_items")
    position = models.PositiveSmallIntegerField()
    selected_option = models.ForeignKey(
        AnswerOption, on_delete=models.SET_NULL, related_name="+", null=True, blank=True
    )
    is_correct = models.BooleanField(null=True)
    answered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(fields=["attempt", "question"], name="unique_question_per_attempt"),
            models.UniqueConstraint(fields=["attempt", "position"], name="unique_position_per_attempt"),
        ]


class SavedQuestion(models.Model):
    """User's bookmark on a question, with an optional personal note."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_questions")
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="saved_by")
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "question"], name="unique_saved_question"),
        ]


class Collection(models.Model):
    """User-made set of questions, e.g. 'Hard intersections'."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="collections")
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    questions = models.ManyToManyField(Question, related_name="collections", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "name"], name="unique_collection_name_per_user"),
        ]

    def __str__(self):
        return self.name
