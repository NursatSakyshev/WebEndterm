import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from quiz.models import AnswerOption, Category, Question

DEFAULT_FILE = Path(__file__).resolve().parents[2] / "fixtures" / "questions.json"


class Command(BaseCommand):
    help = "Load categories and questions from a JSON file. Safe to run many times: existing questions are skipped."

    def add_arguments(self, parser):
        parser.add_argument("--file", default=str(DEFAULT_FILE), help="Path to the JSON file")

    @transaction.atomic
    def handle(self, *args, **options):
        path = Path(options["file"])
        if not path.exists():
            raise CommandError(f"File not found: {path}")
        data = json.loads(path.read_text(encoding="utf-8"))

        categories = {}
        for c in data.get("categories", []):
            category, _ = Category.objects.get_or_create(
                name=c["name"], defaults={"description": c.get("description", "")}
            )
            categories[category.name] = category

        created = skipped = 0
        for i, q in enumerate(data.get("questions", []), start=1):
            options = q["options"]
            correct = q["correct"]
            if not 0 <= correct < len(options):
                raise CommandError(f"Question #{i}: 'correct' index {correct} is out of range")
            category = categories.get(q["category"])
            if category is None:
                category, _ = Category.objects.get_or_create(name=q["category"])
                categories[category.name] = category

            if Question.objects.filter(text=q["text"]).exists():
                skipped += 1
                continue

            question = Question.objects.create(
                category=category,
                text=q["text"],
                explanation=q.get("explanation", ""),
                rule_reference=q.get("rule_reference", ""),
                difficulty=q.get("difficulty", Question.Difficulty.MEDIUM),
                image_url=q.get("image_url", ""),
            )
            AnswerOption.objects.bulk_create(
                AnswerOption(question=question, text=text, is_correct=(idx == correct))
                for idx, text in enumerate(options)
            )
            created += 1

        self.stdout.write(
            self.style.SUCCESS(f"Categories: {len(categories)}. Questions created: {created}, skipped (exist): {skipped}.")
        )
