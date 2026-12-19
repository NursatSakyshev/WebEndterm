# PDD Trainer

A web app for preparing for the theory part of the driving exam on the traffic rules (PDD) of the Republic of Kazakhstan.

**Problem.** Passing the theory exam takes more than grinding through hundreds of questions: you need to see which topics you get wrong and practice exactly those. Ordinary question books don't track that.

**Solution.**
- Topic-based tests with an instant breakdown of every answer and a reference to the relevant traffic rule or article of the Code of Administrative Offenses (KoAP RK).
- Attempt history and accuracy statistics by topic.
- "Mistakes" mode: a question leaves it only once you answer it correctly.
- Bookmarks with personal notes and your own question collections.

## Stack

| Layer | Technologies |
|---|---|
| Backend | Python 3.12, Django 5, Django REST Framework, SimpleJWT, django-filter, drf-spectacular |
| Database | PostgreSQL 16 |
| Frontend | React 18, TypeScript, Vite, React Router 6, Axios |
| Infra | Docker, Docker Compose |

## Quick start

Only Docker is required.

```bash
cp .env.example .env
```

Fill in `.env`:
- `DJANGO_SECRET_KEY` — for example, `python -c "import secrets; print(secrets.token_urlsafe(50))"`;
- `POSTGRES_PASSWORD` — any password;
- `MODERATOR_USERNAME`, `MODERATOR_EMAIL`, `MODERATOR_PASSWORD` — the first moderator (optional).

```bash
docker compose up --build
```

On startup the backend automatically:
1. applies migrations;
2. creates a moderator from `MODERATOR_*` if the variables are set;
3. loads topics and questions from `backend/quiz/fixtures/questions.json`. Running it again does not create duplicates.

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| REST API | http://localhost:8000/api/ |
| Swagger UI | http://localhost:8000/api/docs/ |
| Django admin | http://localhost:8000/admin/ |

Users sign up through the app. There are no demo accounts or hardcoded credentials.

Useful commands:

```bash
docker compose down -v && docker compose up -d     # start with a clean database
docker compose exec backend python manage.py seed_questions --file path/to.json   # load your own questions
```

## Features

| | Guest | User | Moderator |
|---|:-:|:-:|:-:|
| Topics and question bank with answers and explanations | ✅ | ✅ | ✅ |
| 10-question trial test (not saved) | ✅ | ✅ | ✅ |
| Tests: random / from mistakes / from your own collection | — | ✅ | ✅ |
| Attempt history and resuming a test after reload | — | ✅ | ✅ |
| Per-topic statistics, mistakes practice | — | ✅ | ✅ |
| Bookmarks with notes, custom collections | — | ✅ | ✅ |
| Profile management and account deletion | — | ✅ | ✅ |
| Creating and editing topics and questions | — | — | ✅ |
| Assigning moderators, blocking users | — | — | ✅ |

All lists support filtering, search, sorting and pagination via query parameters. On the frontend they are all kept in the URL, so they survive a page reload and can be shared as a link.

## API

- **Documentation:** [`docs/API.md`](docs/API.md) — all endpoints, parameters, request and response examples, status codes.
- **Swagger UI:** http://localhost:8000/api/docs/ — generated from the code.
- **Postman:** [`postman/`](postman/)
  1. Import `PDD_Trainer.postman_collection.json` and `PDD_Trainer.postman_environment.json`.
  2. Select the **PDD Trainer — local** environment and fill in `modUsername` and `modPassword` (the `MODERATOR_*` values from `.env`).
  3. Click **Run collection**.

  The 64-request collection covers every scenario, including error cases (400/401/403/404/409), and deletes the data it created at the end.

About 40 endpoints in these groups: Auth, Users, Categories, Questions, Trial, Attempts, Mistakes, Stats, Saved, Collections.

## Repository structure

```
.
├── docker-compose.yml
├── .env.example              # environment variable template (no secrets)
├── backend/
│   ├── config/               # settings, urls, pagination, unified error format
│   ├── accounts/             # User + roles, registration, JWT, /me, user management
│   └── quiz/
│       ├── models.py         # Category, Question, AnswerOption, TestAttempt, AttemptItem, SavedQuestion, Collection
│       ├── serializers.py    # validation
│       ├── filters.py        # query parameter filters
│       ├── services.py       # business logic: starting a test, answers, mistakes, statistics
│       ├── views.py, urls.py
│       ├── fixtures/questions.json
│       └── management/commands/seed_questions.py
├── frontend/src/
│   ├── api/                  # all HTTP requests (separated from the UI)
│   ├── hooks/                # useUrlParams (state in the URL), useFetch
│   ├── context/              # AuthContext
│   ├── components/           # Layout, QuestionCard, TestQuestion, Pagination, permission-guarded routes…
│   ├── pages/                # pages
│   └── types/
├── docs/API.md
└── postman/
```

## Security

- Secrets live only in `.env`, which is in `.gitignore`. The repository contains `.env.example` with no values.
- Passwords are checked by Django's standard validators: length, commonness, similarity to the username.
- Correct answers are not sent to the client during a test: checking happens on the server.
- A role cannot be passed from the client at registration. Other users' data is inaccessible (404).
- Refresh tokens are rotated and blacklisted on logout.

## Question source

The questions are based on the traffic rules of the Republic of Kazakhstan and the KoAP RK. The explanations were written independently, each with a reference to the relevant rule or article of the code. Fine amounts are current as of when the questions were written. A moderator can correct them through the interface.
