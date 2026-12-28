# Staff Task Tracker API

Internal staff task manager: create and assign work, attach images, comment, track history, change status, and reopen closed tasks.

[← Back to index](./README.md) · [Uploads](./uploads.md) · [Auth](./auth.md)

---

## Overview

```text
1. POST /uploads/task-images              → { url, key }  (optional, repeat)
2. POST /admin/tasks                      → create task (title, description, assignee, images)
3. GET  /admin/tasks                      → paginated list + filters
4. GET  /admin/tasks/:id                  → detail with comments and history
5. PATCH /admin/tasks/:id                 → update title, description, assignee, priority, due date, images
6. PATCH /admin/tasks/:id/status          → OPEN | IN_PROGRESS | DONE | CANCELLED
7. POST /admin/tasks/:id/comments         → append a comment
8. POST /admin/tasks/:id/reopen           → reopen DONE or CANCELLED as OPEN or IN_PROGRESS
```

- Staff-only. Customers cannot access these endpoints.
- Images are optional. Upload first, then attach `url` + `storageKey`.
- History is append-only. Each entry stores the action, staff, date, and time.
- Comments are append-only.
- Closed tasks (`DONE`, `CANCELLED`) must be reopened with `POST /admin/tasks/:id/reopen`.

### Statuses

| Status | Meaning |
|--------|---------|
| `OPEN` | Not started |
| `IN_PROGRESS` | Being worked on |
| `DONE` | Completed; records `completedAt` and `completedByStaff` |
| `CANCELLED` | Closed without completion |

### Priorities

`LOW`, `MEDIUM` (default), `HIGH`, `URGENT`

---

## Who can access?

| Endpoint | Auth / permission |
|----------|-------------------|
| `POST /uploads/task-images` | Staff (`create-tasks` **or** `update-tasks`) |
| `POST /admin/tasks` | Staff (`create-tasks`) |
| `GET /admin/tasks` | Staff (`view-tasks`) |
| `GET /admin/tasks/summary` | Staff (`view-tasks`) |
| `GET /admin/tasks/assignees` | Staff (`view-tasks`) |
| `GET /admin/tasks/:id` | Staff (`view-tasks`) |
| `PATCH /admin/tasks/:id` | Staff (`update-tasks`) |
| `PATCH /admin/tasks/:id/status` | Staff (`update-tasks`) |
| `POST /admin/tasks/:id/reopen` | Staff (`update-tasks`) |
| `POST /admin/tasks/:id/comments` | Staff (`update-tasks`) |
| `DELETE /admin/tasks/:id` | Staff (`delete-tasks`) |

`SUPER_ADMIN` has all permissions. `ADMIN` is seeded with all four task permissions. `ORDER_MANAGER` is seeded with `view-tasks` and `update-tasks`. Re-run `npm run prisma:seed` to refresh existing system roles.

---

## Endpoints

| Method | Endpoint | Auth | Status |
|--------|----------|------|--------|
| `POST` | `/api/v1/uploads/task-images` | Staff | `201` |
| `POST` | `/api/v1/admin/tasks` | Staff | `201` |
| `GET` | `/api/v1/admin/tasks` | Staff | `200` |
| `GET` | `/api/v1/admin/tasks/summary` | Staff | `200` |
| `GET` | `/api/v1/admin/tasks/assignees` | Staff | `200` |
| `GET` | `/api/v1/admin/tasks/:id` | Staff | `200` |
| `PATCH` | `/api/v1/admin/tasks/:id` | Staff | `200` |
| `PATCH` | `/api/v1/admin/tasks/:id/status` | Staff | `200` |
| `POST` | `/api/v1/admin/tasks/:id/reopen` | Staff | `200` |
| `POST` | `/api/v1/admin/tasks/:id/comments` | Staff | `200` |
| `DELETE` | `/api/v1/admin/tasks/:id` | Staff | `204` |

---

## POST /api/v1/admin/tasks

| | |
|---|---|
| **Auth** | Bearer (`create-tasks`) |
| **Status** | `201` |

### Body

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `title` | string | Yes | Non-empty, max 200 |
| `description` | string | No | Max 2000 |
| `assignedToStaffId` | integer | No | Must be an active staff user |
| `priority` | enum | No | `LOW`, `MEDIUM`, `HIGH`, `URGENT`. Default `MEDIUM` |
| `dueAt` | ISO date | No | Optional due date/time |
| `images` | array | No | Max 10. `{ url, storageKey?, sortOrder? }` from upload |

### Example

```json
{
  "title": "Confirm fabric delivery for sofa order",
  "description": "Call the vendor and confirm ETA before Friday.",
  "assignedToStaffId": 3,
  "priority": "HIGH",
  "dueAt": "2026-12-31T18:00:00.000Z",
  "images": [
    {
      "url": "https://cdn.example.com/tasks/photo.webp",
      "storageKey": "tasks/2026/12/uuid.webp"
    }
  ]
}
```

New tasks start as `OPEN`. History records `CREATED`, plus `ASSIGNED` / `IMAGE_UPDATED` when those fields are set.

---

## GET /api/v1/admin/tasks

| Query | Type | Description |
|-------|------|-------------|
| `page` | integer | Default `1` |
| `limit` | integer | Default `10`, max `100` |
| `status` | enum | `OPEN`, `IN_PROGRESS`, `DONE`, `CANCELLED` |
| `priority` | enum | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `assignedToStaffId` | integer | Filter by assignee |
| `assignedToMe` | boolean | When `true`, only tasks assigned to the current staff user |
| `overdue` | boolean | When `true`, open tasks whose `dueAt` is in the past |
| `q` | string | Matches title or description |

List items include assignee, creator, image/comment counts, and `isOverdue`.

---

## GET /api/v1/admin/tasks/summary

Returns counts for list cards:

```json
{
  "open": 4,
  "inProgress": 2,
  "done": 10,
  "cancelled": 1,
  "overdue": 1,
  "assignedToMe": 3
}
```

---

## GET /api/v1/admin/tasks/assignees

Active staff users for the assignee dropdown:

```json
[
  {
    "id": 3,
    "firstName": "Riya",
    "lastName": "Shah",
    "email": "riya@chaaya.com"
  }
]
```

This exists because `GET /auth/staff` is Super Admin only.

---

## GET /api/v1/admin/tasks/:id

Detail includes images, comments, and `history` (newest first).

Each history row:

| Field | Description |
|-------|-------------|
| `type` | `CREATED`, `UPDATED`, `ASSIGNED`, `UNASSIGNED`, `STATUS_CHANGED`, `IMAGE_UPDATED`, `COMMENT_ADDED`, `COMPLETED`, `REOPENED` |
| `message` | Human-readable action |
| `fromValue` / `toValue` | Previous / next value when relevant |
| `createdAt` | Date and time of the action |
| `createdByStaff` | `{ id, firstName, lastName, email }` |

---

## PATCH /api/v1/admin/tasks/:id

Partial update. Send `assignedToStaffId: null` to unassign. Send `dueAt: null` or `description: null` to clear those fields. Sending `images` replaces the full image list and deletes removed R2 objects.

---

## PATCH /api/v1/admin/tasks/:id/status

```json
{ "status": "IN_PROGRESS" }
```

- Setting `DONE` records who completed the task and when, and writes a `COMPLETED` history row.
- Closed tasks cannot be moved back to `OPEN` or `IN_PROGRESS` here. Use reopen.

---

## POST /api/v1/admin/tasks/:id/reopen

Only `DONE` or `CANCELLED` tasks.

```json
{ "status": "OPEN" }
```

`status` is optional and defaults to `OPEN`. Allowed values: `OPEN`, `IN_PROGRESS`. Completion fields are cleared and a `REOPENED` history row is written.

---

## POST /api/v1/admin/tasks/:id/comments

```json
{ "comment": "Vendor confirmed delivery for Thursday." }
```

Comment max 2000 characters. Existing comments are not edited or deleted.

---

## DELETE /api/v1/admin/tasks/:id

Permanently deletes the task, comments, history, and stored images.

---

## Errors

| Status | When |
|--------|------|
| `400` | Validation failed, inactive assignee, empty update, same status, reopen of an open task, or status change that requires reopen |
| `401` | Missing or invalid JWT |
| `403` | Missing permission |
| `404` | Task not found |
