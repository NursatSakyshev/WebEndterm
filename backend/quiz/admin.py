from django.contrib import admin

from .models import AnswerOption, AttemptItem, Category, Collection, Question, SavedQuestion, TestAttempt


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    extra = 3


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("id", "text", "category", "difficulty")
    list_filter = ("category", "difficulty")
    search_fields = ("text",)
    inlines = [AnswerOptionInline]


class AttemptItemInline(admin.TabularInline):
    model = AttemptItem
    extra = 0


@admin.register(TestAttempt)
class TestAttemptAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "mode", "category", "score", "total", "started_at", "finished_at")
    list_filter = ("mode", "category")
    inlines = [AttemptItemInline]


admin.site.register(SavedQuestion)
admin.site.register(Collection)
