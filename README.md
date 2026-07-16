# CodeCraftHub

A simple personal learning goal tracker API. Keep track of the courses you want to learn, their descriptions, target completion dates, and progress status — all backed by a plain JSON file (no database required).

## Overview

CodeCraftHub is a beginner-friendly REST API built with **Node.js** and **Express**. It was created to practice core REST API concepts: routing, request validation, CRUD operations, and file-based data persistence. All course data is stored in `courses.json`, which is created automatically the first time the server runs.

## Features

- Full CRUD support for courses (Create, Read, Update, Delete)
- Course data stored in a human-readable JSON file — no database setup needed
- Auto-generated, never-reused course `id`s
- Auto-generated `created_at` timestamps
- Field validation (required fields, `target_date` format, allowed `status` values)
- Clear error responses for missing fields, invalid input, and courses that don't exist
- Auto-creates `courses.json` if it doesn't already exist

## Installation

1. Make sure you have [Node.js](https://nodejs.org/) (v18+) installed.
2. Clone or download this project.
3. Install dependencies:

   ```bash
   npm install
   ```

## Running the Application

Start the server:

```bash
npm start
```

Or run it directly:

```bash
node app.js
```

You should see:

```
CodeCraftHub server running at http://localhost:5000
```

The server listens on **port 5000**: `http://localhost:5000`.

## API Endpoints

Each course has the following fields:

| Field | Type | Notes |
|---|---|---|
| `id` | number | Auto-generated, starts at 1 |
| `name` | string | Required |
| `description` | string | Required |
| `target_date` | string | Required, format `YYYY-MM-DD` |
| `status` | string | Required, one of: `Not Started`, `In Progress`, `Completed` |
| `created_at` | string | Auto-generated ISO timestamp |

### `GET /api/courses`

Returns all courses.

```bash
curl http://localhost:5000/api/courses
```

**Response `200`:**

```json
[
  {
    "id": 1,
    "name": "Docker Basics",
    "description": "Learn containers",
    "target_date": "2026-12-01",
    "status": "Not Started",
    "created_at": "2026-07-16T15:17:23.413Z"
  }
]
```

### `GET /api/courses/stats`

Returns statistics about all courses: the total count and a breakdown by status.

```bash
curl http://localhost:5000/api/courses/stats
```

**Response `200`:**

```json
{
  "total": 3,
  "byStatus": {
    "Not Started": 1,
    "In Progress": 1,
    "Completed": 1
  }
}
```

### `GET /api/courses/:id`

Returns a single course by id.

```bash
curl http://localhost:5000/api/courses/1
```

**Response `404`** (if not found):

```json
{ "error": "Course with id 99 not found" }
```

### `POST /api/courses`

Creates a new course.

```bash
curl -X POST http://localhost:5000/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name":"Docker Basics","description":"Learn containers","target_date":"2026-12-01","status":"Not Started"}'
```

**Response `201`:**

```json
{
  "id": 1,
  "name": "Docker Basics",
  "description": "Learn containers",
  "target_date": "2026-12-01",
  "status": "Not Started",
  "created_at": "2026-07-16T15:17:23.413Z"
}
```

**Response `400`** (missing/invalid fields):

```json
{
  "error": "Validation failed",
  "details": [
    "description is required and must be a non-empty string.",
    "target_date is required and must be a string in YYYY-MM-DD format.",
    "status is required."
  ]
}
```

### `PUT /api/courses/:id`

Updates one or more fields of an existing course. Only send the fields you want to change.

```bash
curl -X PUT http://localhost:5000/api/courses/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"In Progress"}'
```

**Response `200`:**

```json
{
  "id": 1,
  "name": "Docker Basics",
  "description": "Learn containers",
  "target_date": "2026-12-01",
  "status": "In Progress",
  "created_at": "2026-07-16T15:17:23.413Z"
}
```

### `DELETE /api/courses/:id`

Deletes a course.

```bash
curl -X DELETE http://localhost:5000/api/courses/1
```

**Response `200`:**

```json
{
  "message": "Course deleted successfully",
  "course": {
    "id": 1,
    "name": "Docker Basics",
    "description": "Learn containers",
    "target_date": "2026-12-01",
    "status": "In Progress",
    "created_at": "2026-07-16T15:17:23.413Z"
  }
}
```

## Troubleshooting

**Server won't start / "port already in use"**
Another process is already using port 5000. Stop it, or change the `PORT` constant in `app.js`.

**`courses.json not found - created a new empty one.`**
This is normal on first run — the app automatically creates an empty `courses.json` file. No action needed.

**`400 Validation failed` on POST/PUT**
Check that `name`, `description`, and `target_date` are non-empty strings, `target_date` is in `YYYY-MM-DD` format, and `status` is exactly one of `Not Started`, `In Progress`, or `Completed` (case-sensitive).

**`404 Course with id X not found`**
The course id doesn't exist in `courses.json`. Use `GET /api/courses` to see valid ids.

**Changes to courses.json aren't showing up**
Make sure you're editing the file while the server is stopped, or restart the server after manual edits — the API reads the file fresh on every request, but manual JSON edits with syntax errors will cause `500` errors until fixed.

**`500 Something went wrong on the server`**
Usually means `courses.json` contains invalid JSON (e.g. a trailing comma) or the file/folder isn't writable. Check the file's contents and permissions.
