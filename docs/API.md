# PDD Trainer — API documentation

REST API тренажёра по ПДД РК.

- **Base URL:** `http://localhost:8000/api`
- **Формат:** JSON (`Content-Type: application/json`)
- **Интерактивная документация (Swagger UI):** `http://localhost:8000/api/docs/`
- **OpenAPI-схема:** `http://localhost:8000/api/schema/`
- **Postman:** `postman/PDD_Trainer.postman_collection.json` + `postman/PDD_Trainer.postman_environment.json`

---

## Содержание

1. [Аутентификация](#аутентификация)
2. [Роли и права](#роли-и-права)
3. [Общие соглашения](#общие-соглашения): пагинация, фильтры, ошибки, статус-коды
4. [Auth](#auth)
5. [Users (модератор)](#users-модератор)
6. [Categories](#categories)
7. [Questions](#questions)
8. [Trial test (гость)](#trial-test-гость)
9. [Attempts](#attempts)
10. [Mistakes и Stats](#mistakes-и-stats)
11. [Saved questions](#saved-questions)
12. [Collections](#collections)
13. [Модели данных](#модели-данных)

---

## Аутентификация

Используется JWT (`djangorestframework-simplejwt`).

1. `POST /auth/register/` или `POST /auth/login/` возвращает пару токенов `access` и `refresh`.
2. Защищённые запросы отправляются с заголовком:
   ```
   Authorization: Bearer <access>
   ```
3. Access-токен живёт **30 минут**. Новый получают через `POST /auth/refresh/`. Refresh живёт **7 дней** и при каждом обновлении заменяется новым (rotation), а старый попадает в чёрный список.
4. `POST /auth/logout/` вносит refresh-токен в чёрный список, и обновить сессию им больше нельзя.

## Роли и права

| Возможность | Гость | Пользователь (`user`) | Модератор (`moderator`) |
|---|:-:|:-:|:-:|
| Просмотр тем и вопросов (с ответами, режим изучения) | ✅ | ✅ | ✅ |
| Пробный тест (`/trial/…`), без сохранения | ✅ | ✅ | ✅ |
| Свои попытки, ошибки, статистика | — | ✅ | ✅ |
| Свои закладки и подборки | — | ✅ | ✅ |
| Создание, изменение и удаление тем и вопросов | — | — | ✅ |
| Управление ролями пользователей | — | — | ✅ |

- При регистрации всегда назначается роль `user`: передать роль с клиента нельзя.
- Первый модератор создаётся при старте контейнера из переменных `MODERATOR_*` в `.env`. Дальнейшие модераторы назначаются через `PATCH /users/{id}/`.
- Чужие попытки, закладки и подборки возвращают **404**, а не 403, чтобы не раскрывать, существует ли объект.

## Общие соглашения

### Пагинация
Все списки разбиты на страницы.

| Параметр | По умолчанию | Описание |
|---|---|---|
| `page` | `1` | Номер страницы |
| `page_size` | `10` | Размер страницы (максимум 100) |

```json
{
  "count": 35,
  "next": "http://localhost:8000/api/questions/?page=2",
  "previous": null,
  "results": [ ... ]
}
```

### Поиск и сортировка
- `?search=текст` — поиск без учёта регистра по полям, указанным у эндпоинта.
- `?ordering=поле` — сортировка по возрастанию, `?ordering=-поле` — по убыванию.

### Формат ошибок
Все ошибки возвращаются в одном формате:

```json
{
  "error": {
    "status": 400,
    "message": "Validation error",
    "details": {
      "email": ["Введите правильный адрес электронной почты."],
      "password_confirm": ["Passwords do not match."]
    }
  }
}
```

Для ошибок без привязки к полям поле `details` равно `null`, а текст лежит в `message`.

### Статус-коды

| Код | Когда |
|---|---|
| `200 OK` | Успешное чтение или изменение |
| `201 Created` | Создан объект (регистрация, тема, вопрос, попытка, закладка, подборка) |
| `204 No Content` | Успешное удаление |
| `205 Reset Content` | Успешный logout |
| `400 Bad Request` | Ошибка валидации, неверные параметры запроса |
| `401 Unauthorized` | Нет токена, токен истёк или неверный логин/пароль |
| `403 Forbidden` | Не хватает прав (например, пользователь пытается создать вопрос) |
| `404 Not Found` | Объект не найден или принадлежит другому пользователю |
| `409 Conflict` | Конфликт состояния: повторный ответ, повторное завершение, тема с вопросами, дубль в подборке |

---

## Auth

### `POST /auth/register/`
Регистрация. Доступно всем. После неё пользователь сразу залогинен.

```json
{
  "username": "aidos",
  "email": "aidos@example.com",
  "password": "Str0ngPass!42",
  "password_confirm": "Str0ngPass!42",
  "first_name": "Айдос",
  "last_name": ""
}
```
**201**
```json
{
  "user": { "id": 2, "username": "aidos", "email": "aidos@example.com", "first_name": "Айдос", "last_name": "", "role": "user", "date_joined": "2026-12-18T01:09:20+05:00" },
  "access": "eyJ...",
  "refresh": "eyJ..."
}
```
**400**: логин или email уже заняты, пароль слишком простой, пароли не совпадают.

### `POST /auth/login/`
```json
{ "username": "aidos", "password": "Str0ngPass!42" }
```
**200** `{ "access": "...", "refresh": "..." }` · **401** неверные данные.

### `POST /auth/refresh/`
```json
{ "refresh": "<refresh>" }
```
**200** `{ "access": "...", "refresh": "..." }` · **401** токен недействителен или уже в чёрном списке.

### `POST /auth/logout/` 🔒
```json
{ "refresh": "<refresh>" }
```
**205** · **400** токен недействителен.

### `GET /auth/me/` 🔒
Текущий пользователь. **200** — объект User.

### `PATCH /auth/me/` 🔒
Изменение профиля. Можно менять `email`, `first_name` и `last_name`. Поля `username` и `role` только для чтения.
**200** · **400** email занят.

### `DELETE /auth/me/` 🔒
Удаление своего аккаунта вместе с попытками, закладками и подборками. **204**

---

## Users (модератор)

🔒 Только для модераторов, остальные получают **403**.

### `GET /users/`
| Параметр | Описание |
|---|---|
| `search` | Логин или email |
| `role` | `user` или `moderator` |
| `is_active` | `true` или `false` |
| `ordering` | `date_joined`, `username`, `attempts_count` (с `-` по убыванию) |

```json
{ "id": 2, "username": "aidos", "email": "aidos@example.com", "role": "user", "is_active": true, "date_joined": "...", "attempts_count": 4 }
```

### `GET /users/{id}/`

### `PATCH /users/{id}/`
```json
{ "role": "moderator" }
```
или `{ "is_active": false }`. **400**, если модератор пытается снять роль сам с себя или заблокировать себя.

---

## Categories

Темы вопросов. Читать могут все, изменять только модератор.

### `GET /categories/`
| Параметр | Описание |
|---|---|
| `search` | По названию и описанию |
| `ordering` | `name`, `questions_count` |

```json
{ "id": 1, "name": "Штрафы и ответственность", "slug": "штрафы-и-ответственность", "description": "...", "questions_count": 10 }
```

### `GET /categories/{id}/`
### `POST /categories/` 🔒 модератор
```json
{ "name": "Дорожные знаки", "description": "Предупреждающие, запрещающие…" }
```
`slug` генерируется автоматически. **201** · **400** название пустое или уже занято.

### `PATCH /categories/{id}/` 🔒 модератор
### `DELETE /categories/{id}/` 🔒 модератор
**204** · **409**, если в теме есть вопросы.

---

## Questions

Банк вопросов (режим изучения): ответ содержит `is_correct` и объяснение.

### `GET /questions/`
| Параметр | Описание |
|---|---|
| `category` | id темы |
| `category_slug` | slug темы |
| `difficulty` | `easy`, `medium`, `hard` |
| `has_image` | `true` или `false` |
| `search` | По тексту, объяснению и ссылке на правило |
| `ordering` | `id`, `created_at`, `category__name`, `difficulty` |

```json
{
  "id": 7,
  "category": 1,
  "category_detail": { "id": 1, "name": "Штрафы и ответственность", "slug": "..." },
  "text": "Проезд на запрещающий сигнал светофора … влечёт штраф в размере:",
  "explanation": "Проезд на красный … наказывается штрафом 10 МРП.",
  "rule_reference": "КоАП РК, ст. 599 ч. 1",
  "difficulty": "easy",
  "image_url": "",
  "options": [
    { "id": 19, "text": "3 МРП", "is_correct": false },
    { "id": 20, "text": "5 МРП", "is_correct": false },
    { "id": 21, "text": "10 МРП", "is_correct": true }
  ],
  "saved_id": null,
  "created_at": "...",
  "updated_at": "..."
}
```
`saved_id` — id закладки текущего пользователя на этот вопрос, или `null` (у гостя всегда `null`).

### `GET /questions/{id}/`

### `POST /questions/` 🔒 модератор
```json
{
  "category": 1,
  "text": "Какой сигнал запрещает движение?",
  "explanation": "…",
  "rule_reference": "ПДД РК, раздел 5",
  "difficulty": "easy",
  "image_url": "",
  "options": [
    { "text": "Красный", "is_correct": true },
    { "text": "Зелёный", "is_correct": false }
  ]
}
```
Правила валидации: от 2 до 6 вариантов, правильный ровно один. **201** · **400**

### `PATCH /questions/{id}/` 🔒 модератор
Если передан массив `options`, то:
- варианты **с `id`** обновляются;
- варианты **без `id`** создаются;
- варианты, которых **нет в массиве**, удаляются.

### `DELETE /questions/{id}/` 🔒 модератор
**204**

---

## Trial test (гость)

Пробный тест без авторизации. **Ничего не сохраняется** в БД.

### `GET /trial/questions/`
| Параметр | Описание |
|---|---|
| `category` | id темы (необязательно) |
| `size` | 1–10, по умолчанию 10 |

Возвращает массив вопросов **без правильных ответов** (`options: [{id, text}]`).
**400** неверный `size` · **404** тема не найдена.

### `POST /trial/check/`
```json
{ "answers": [ { "question": 7, "option": 21 }, { "question": 12, "option": 33 } ] }
```
**200**
```json
{
  "score": 1,
  "total": 2,
  "results": [
    { "question": 7, "selected_option": 21, "correct_option": 21, "is_correct": true, "explanation": "...", "rule_reference": "..." }
  ]
}
```

---

## Attempts

🔒 Попытки (тесты) текущего пользователя. Чужие попытки возвращают **404**.

### `POST /attempts/`
Начать тест.
```json
{ "mode": "random", "category": 1, "size": 20 }
```
| Поле | Описание |
|---|---|
| `mode` | `random` — случайные вопросы; `mistakes` — вопросы, на которые последний ответ был неверным; `collection` — вопросы из своей подборки |
| `category` | Ограничить темой (необязательно) |
| `collection` | id своей подборки, обязательно для `mode=collection` |
| `size` | 1–40, по умолчанию 20 |

**201** — объект AttemptDetail. Правильные ответы в нём скрыты (`correct_option: null`).
**400**: нет подходящих вопросов, чужая подборка или неверный `size`.

### `GET /attempts/`
| Параметр | Описание |
|---|---|
| `mode` | `random`, `mistakes`, `collection` |
| `category` | id темы |
| `finished` | `true` — завершённые, `false` — незавершённые |
| `started_after`, `started_before` | Дата `YYYY-MM-DD` |
| `ordering` | `started_at`, `finished_at`, `score`, `percent` |

```json
{ "id": 12, "mode": "random", "category": { "id": 1, "name": "...", "slug": "..." }, "collection_name": null,
  "started_at": "...", "finished_at": "...", "is_finished": true, "score": 16, "total": 20, "answered": 20, "percent": 80 }
```

### `GET /attempts/{id}/`
AttemptDetail: попытка плюс `items` (вопросы в фиксированном порядке). Через этот эндпоинт тест **продолжают после перезагрузки страницы**.
```json
{
  "...": "поля Attempt",
  "items": [
    {
      "id": 101, "position": 1,
      "question": { "id": 7, "category": {...}, "text": "...", "difficulty": "easy", "image_url": "", "options": [ { "id": 19, "text": "3 МРП" } ] },
      "selected_option": 20, "is_correct": false, "answered_at": "...",
      "correct_option": 21, "explanation": "...", "rule_reference": "КоАП РК, ст. 599 ч. 1"
    }
  ]
}
```
`correct_option`, `explanation` и `rule_reference` раскрываются только после ответа на вопрос или после завершения теста.

### `POST /attempts/{id}/answer/`
```json
{ "question": 7, "option": 20 }
```
**200** — обновлённый item с правильным ответом и объяснением.
**400** вопрос не из этой попытки или вариант не от этого вопроса · **409** вопрос уже отвечен или попытка завершена.

### `POST /attempts/{id}/finish/`
Считает `score`. Вопросы без ответа засчитываются как ошибки. **200** — AttemptDetail · **409** уже завершена.

### `DELETE /attempts/{id}/`
**204**

---

## Mistakes и Stats

### `GET /mistakes/` 🔒
Вопросы, на которые **последний** ответ пользователя был неверным. После правильного ответа вопрос пропадает из списка.
Параметры: `category`, `difficulty`, `search`, `ordering` (`id`, `category__name`), `page`. Формат такой же, как у `/questions/`.

### `GET /stats/me/` 🔒
```json
{
  "attempts_finished": 6,
  "avg_percent": 74,
  "best_percent": 100,
  "questions_answered": 58,
  "mistakes_to_review": 9,
  "saved_questions": 3,
  "collections": 1,
  "by_category": [
    { "category_id": 1, "category_name": "Штрафы и ответственность", "answered": 20, "correct": 13, "accuracy": 65 }
  ],
  "recent_attempts": [
    { "id": 12, "finished_at": "...", "score": 16, "total": 20, "percent": 80 }
  ]
}
```

---

## Saved questions

🔒 Закладки текущего пользователя с личной заметкой.

### `GET /saved/`
Параметры: `category`, `difficulty`, `search` (по тексту вопроса и заметке), `ordering` (`created_at`), `page`.
```json
{ "id": 4, "question": { "...": "Question" }, "note": "Перепутал цвета", "created_at": "..." }
```

### `POST /saved/`
```json
{ "question_id": 7, "note": "Перепутал цвета" }
```
**201** · **400** вопрос уже в закладках.

### `GET /saved/{id}/` · `PATCH /saved/{id}/` · `DELETE /saved/{id}/`
У `PATCH` меняется только `note`.

---

## Collections

🔒 Собственные подборки вопросов.

### `GET /collections/`
Параметры: `search` (название, описание), `ordering` (`name`, `updated_at`, `questions_count`), `page`.
```json
{ "id": 3, "name": "Светофоры", "description": "...", "questions_count": 5, "created_at": "...", "updated_at": "..." }
```

### `POST /collections/`
```json
{ "name": "Светофоры", "description": "Сложные вопросы про сигналы" }
```
**201** · **400** подборка с таким названием уже есть (без учёта регистра).

### `GET /collections/{id}/`
Подборка плюс полный список `questions` (объекты Question).

### `PATCH /collections/{id}/` · `DELETE /collections/{id}/`

### `POST /collections/{id}/questions/`
Добавить вопрос.
```json
{ "question": 7 }
```
**201** · **409** вопрос уже в подборке.

### `DELETE /collections/{id}/questions/{question_id}/`
Убрать вопрос из подборки. **204** · **404** вопроса нет в подборке.

---

## Модели данных

```
User ──< TestAttempt ──< AttemptItem >── Question >── Category
  │           │                │  └── selected_option → AnswerOption
  │           └── collection → Collection
  ├──< SavedQuestion >── Question
  └──< Collection >──<  Question   (many-to-many)
Question ──< AnswerOption
```

| Модель | Поля | Связи |
|---|---|---|
| **User** | username, email (уникальный), role (`user`/`moderator`), is_active | — |
| **Category** | name (уникальный), slug, description | 1 → N Question |
| **Question** | text, explanation, rule_reference, difficulty, image_url | N → 1 Category; 1 → N AnswerOption |
| **AnswerOption** | text, is_correct | N → 1 Question |
| **TestAttempt** | mode, started_at, finished_at, score, total | N → 1 User; N → 1 Category (nullable); N → 1 Collection (nullable) |
| **AttemptItem** | position, is_correct, answered_at | N → 1 TestAttempt; N → 1 Question; N → 1 AnswerOption (выбранный) |
| **SavedQuestion** | note, created_at | N → 1 User; N → 1 Question; уникальная пара (user, question) |
| **Collection** | name, description | N → 1 User; M ↔ N Question; уникальная пара (user, name) |
