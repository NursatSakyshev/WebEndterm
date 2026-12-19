"""Business logic that doesn't belong to a single view."""

from django.db import transaction
from django.db.models import Avg, Count, F, Max, OuterRef, Q, QuerySet, Subquery
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from config.exceptions import Conflict

from .models import AnswerOption, AttemptItem, Question, TestAttempt


def mistakes_queryset(user) -> QuerySet[Question]:
    """Questions whose LATEST answer by this user was wrong (fixed ones drop out)."""
    latest = (
        AttemptItem.objects.filter(attempt__user=user, question=OuterRef("pk"), answered_at__isnull=False)
        .order_by("-answered_at")
        .values("is_correct")[:1]
    )
    return Question.objects.annotate(last_correct=Subquery(latest)).filter(last_correct=False)


@transaction.atomic
def start_attempt(user, *, mode, size, category=None, collection=None) -> TestAttempt:
    if mode == TestAttempt.Mode.MISTAKES:
        pool = mistakes_queryset(user)
    elif mode == TestAttempt.Mode.COLLECTION:
        pool = collection.questions.all()
    else:
        pool = Question.objects.all()
    if category:
        pool = pool.filter(category=category)

    question_ids = list(pool.order_by("?").values_list("id", flat=True)[:size])
    if not question_ids:
        raise ValidationError({"detail": "No questions available for these settings."})

    attempt = TestAttempt.objects.create(
        user=user, mode=mode, category=category, collection=collection, total=len(question_ids)
    )
    AttemptItem.objects.bulk_create(
        AttemptItem(attempt=attempt, question_id=qid, position=i) for i, qid in enumerate(question_ids, start=1)
    )
    return attempt


def answer_question(attempt: TestAttempt, *, question_id: int, option_id: int) -> AttemptItem:
    if attempt.is_finished:
        raise Conflict("This attempt is already finished.")

    item = attempt.items.select_related("question").filter(question_id=question_id).first()
    if item is None:
        raise ValidationError({"question": "This question is not part of the attempt."})
    if item.answered_at is not None:
        raise Conflict("This question has already been answered.")

    option = AnswerOption.objects.filter(id=option_id, question_id=question_id).first()
    if option is None:
        raise ValidationError({"option": "This option does not belong to the question."})

    item.selected_option = option
    item.is_correct = option.is_correct
    item.answered_at = timezone.now()
    item.save(update_fields=["selected_option", "is_correct", "answered_at"])
    return item


def finish_attempt(attempt: TestAttempt) -> TestAttempt:
    if attempt.is_finished:
        raise Conflict("This attempt is already finished.")
    attempt.score = attempt.items.filter(is_correct=True).count()
    attempt.finished_at = timezone.now()
    attempt.save(update_fields=["score", "finished_at"])
    return attempt


def check_trial(answers: list[dict]) -> dict:
    """Check a guest's answers without saving anything."""
    question_ids = {a["question"] for a in answers}
    questions = {q.id: q for q in Question.objects.filter(id__in=question_ids).prefetch_related("options")}

    results, score = [], 0
    for a in answers:
        question = questions.get(a["question"])
        if question is None:
            raise ValidationError({"answers": f"Question {a['question']} does not exist."})
        options = {o.id: o for o in question.options.all()}
        if a["option"] not in options:
            raise ValidationError({"answers": f"Option {a['option']} does not belong to question {question.id}."})
        correct = next(o for o in options.values() if o.is_correct)
        is_correct = a["option"] == correct.id
        score += is_correct
        results.append(
            {
                "question": question.id,
                "selected_option": a["option"],
                "correct_option": correct.id,
                "is_correct": is_correct,
                "explanation": question.explanation,
                "rule_reference": question.rule_reference,
            }
        )
    return {"score": score, "total": len(answers), "results": results}


def percent_expression():
    return F("score") * 100 / F("total")


def user_stats(user) -> dict:
    finished = user.attempts.filter(finished_at__isnull=False, total__gt=0).annotate(percent=percent_expression())
    summary = finished.aggregate(attempts=Count("id"), avg_percent=Avg("percent"), best_percent=Max("percent"))

    answered = AttemptItem.objects.filter(attempt__user=user, answered_at__isnull=False)
    by_category = [
        {
            "category_id": row["question__category_id"],
            "category_name": row["question__category__name"],
            "answered": row["answered"],
            "correct": row["correct"],
            "accuracy": round(row["correct"] * 100 / row["answered"]),
        }
        for row in answered.values("question__category_id", "question__category__name")
        .annotate(answered=Count("id"), correct=Count("id", filter=Q(is_correct=True)))
        .order_by("question__category__name")
    ]

    recent = list(finished.order_by("-finished_at").values("id", "finished_at", "score", "total", "percent")[:10])
    recent.reverse()

    return {
        "attempts_finished": summary["attempts"],
        "avg_percent": round(summary["avg_percent"] or 0),
        "best_percent": summary["best_percent"] or 0,
        "questions_answered": answered.count(),
        "mistakes_to_review": mistakes_queryset(user).count(),
        "saved_questions": user.saved_questions.count(),
        "collections": user.collections.count(),
        "by_category": by_category,
        "recent_attempts": recent,
    }
