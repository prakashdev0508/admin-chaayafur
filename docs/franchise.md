# Franchise Enquiry API

Public franchise enquiry form for the website, plus a staff inbox with status and append-only remarks.

[← Back to index](./README.md) · [Careers](./careers.md)

---

## Overview

```text
1. POST /franchise                         → save FranchiseEnquiry (status NEW) → email SiteSettings.email (if set)
2. GET  /admin/franchise                   → staff list inbox
3. GET  /admin/franchise/:id               → staff detail, including remarks
4. PATCH /admin/franchise/:id              → update status
5. POST /admin/franchise/:id/remarks       → append a remark (does not change status)
```

- **Public submit** — no auth; applicant answers are not editable after submit
- Mobile must be a valid Indian mobile number (normalized to 10 digits)
- PIN code is a 6-digit Indian PIN (cannot start with `0`). It is **not** checked against the shipping allowlist
- `consentToContact` must be `true`
- New enquiries start as `NEW`
- Store notify uses Resend → `SiteSettings.email`; skipped if missing or Resend disabled (submit still succeeds)
- Remarks are append-only. Existing remarks are not edited or deleted

---

## Who can access?

| Endpoint | Auth / permission |
|----------|-------------------|
| `POST /franchise` | Public |
| `GET /admin/franchise` | Staff (`view-franchises`) |
| `GET /admin/franchise/:id` | Staff (`view-franchises`) |
| `PATCH /admin/franchise/:id` | Staff (`update-franchises`) |
| `POST /admin/franchise/:id/remarks` | Staff (`update-franchises`) |

`SUPER_ADMIN` has all permissions. `ADMIN` is seeded with `view-franchises` and `update-franchises` (re-run `npm run prisma:seed` to refresh existing roles). `ORDER_MANAGER` does not receive these permissions.

---

## Endpoints

| Method | Endpoint | Auth | Status |
|--------|----------|------|--------|
| `POST` | `/api/v1/franchise` | Public | `201` |
| `GET` | `/api/v1/admin/franchise` | Staff (`view-franchises`) | `200` |
| `GET` | `/api/v1/admin/franchise/:id` | Staff (`view-franchises`) | `200` |
| `PATCH` | `/api/v1/admin/franchise/:id` | Staff (`update-franchises`) | `200` |
| `POST` | `/api/v1/admin/franchise/:id/remarks` | Staff (`update-franchises`) | `200` |

---

## POST /api/v1/franchise

| | |
|---|---|
| **Auth** | None (`@Public`) |
| **Status** | `201` |
| **Rate limit** | Form limiter (`RATE_LIMIT_FORMS`) |

### Body

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `fullName` | string | Yes | Non-empty, max 120 |
| `mobileNumber` | string | Yes | Indian mobile (`PHONE_PATTERN`), max 20 |
| `email` | string | Yes | Valid email, stored lowercase, max 255 |
| `city` | string | Yes | Non-empty, max 100 |
| `pinCode` | string | Yes | 6 digits, cannot start with `0` |
| `propertyStatus` | enum | Yes | `OWNED`, `LEASED`, `LOOKING` |
| `carpetArea` | string | No | Non-empty if set, max 100 (e.g. `1500 sq. ft.`) |
| `hasBusinessExperience` | boolean | Yes | `true` = has experience, `false` = fresher |
| `businessDetails` | string | No | Non-empty if set, max 2000 |
| `investmentCapacity` | enum | Yes | `BELOW_25_LAKHS`, `LAKHS_25_TO_50`, `LAKHS_50_TO_1_CRORE`, `ABOVE_1_CRORE` |
| `startTimeline` | enum | Yes | `IMMEDIATELY`, `WITHIN_3_MONTHS`, `WITHIN_6_MONTHS`, `JUST_EXPLORING` |
| `consentToContact` | boolean | Yes | Must be `true` |

### Example

```json
{
  "fullName": "Priya Sharma",
  "mobileNumber": "9876543210",
  "email": "priya@example.com",
  "city": "Hyderabad",
  "pinCode": "500034",
  "propertyStatus": "OWNED",
  "carpetArea": "1500 sq. ft.",
  "hasBusinessExperience": true,
  "businessDetails": "Ran a home decor store for 4 years",
  "investmentCapacity": "LAKHS_25_TO_50",
  "startTimeline": "WITHIN_3_MONTHS",
  "consentToContact": true
}
```

### cURL

```bash
curl -X POST http://localhost:5000/api/v1/franchise \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Priya Sharma",
    "mobileNumber": "9876543210",
    "email": "priya@example.com",
    "city": "Hyderabad",
    "pinCode": "500034",
    "propertyStatus": "OWNED",
    "carpetArea": "1500 sq. ft.",
    "hasBusinessExperience": true,
    "businessDetails": "Ran a home decor store for 4 years",
    "investmentCapacity": "LAKHS_25_TO_50",
    "startTimeline": "WITHIN_3_MONTHS",
    "consentToContact": true
  }'
```

### Errors

| Status | When |
|--------|------|
| `400` | Validation failed (invalid email/phone/PIN, missing required fields, consent not accepted) |

---

## GET /api/v1/admin/franchise

Paginated staff inbox (newest first). List items include applicant fields and status. They do not include the remark thread.

| Param | Type | Description |
|-------|------|-------------|
| `page` / `limit` | integer | Pagination (default page `1`, limit `10`, max `100`) |
| `status` | enum | `NEW`, `CONTACTED`, `IN_DISCUSSION`, `APPROVED`, `REJECTED`, `ON_HOLD` |
| `q` | string | Matches full name, email, mobile number, or city (max 100) |

```bash
curl "http://localhost:5000/api/v1/admin/franchise?page=1&limit=10&status=NEW&q=Hyderabad" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### Errors

| Status | When |
|--------|------|
| `403` | Missing `view-franchises` |

---

## GET /api/v1/admin/franchise/:id

Returns the enquiry plus `remarks` (oldest first):

```json
{
  "id": 4,
  "remark": "Called the applicant; site visit next week",
  "createdAt": "2026-12-09T12:00:00.000Z",
  "createdByStaff": {
    "id": 2,
    "firstName": "Admin",
    "lastName": "User",
    "email": "admin@chaaya.com"
  }
}
```

### Errors

| Status | When |
|--------|------|
| `403` | Missing `view-franchises` |
| `404` | Enquiry not found |

---

## PATCH /api/v1/admin/franchise/:id

Updates status only. Does not change applicant answers or remarks.

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `status` | enum | Yes | `NEW`, `CONTACTED`, `IN_DISCUSSION`, `APPROVED`, `REJECTED`, `ON_HOLD` |

```bash
curl -X PATCH http://localhost:5000/api/v1/admin/franchise/1 \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"CONTACTED"}'
```

### Errors

| Status | When |
|--------|------|
| `400` | Validation failed |
| `403` | Missing `update-franchises` |
| `404` | Enquiry not found |

---

## POST /api/v1/admin/franchise/:id/remarks

Appends one remark and returns the enquiry with the full remark list. Status is unchanged.

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `remark` | string | Yes | Non-empty, max 2000 |

```bash
curl -X POST http://localhost:5000/api/v1/admin/franchise/1/remarks \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"remark":"Called the applicant; site visit next week"}'
```

### Errors

| Status | When |
|--------|------|
| `400` | Validation failed |
| `403` | Missing `update-franchises` |
| `404` | Enquiry not found |

---

## Admin UI mapping

| Button / screen | API |
|-----------------|-----|
| Franchise inbox | `GET /admin/franchise` |
| Enquiry detail | `GET /admin/franchise/:id` |
| Change status | `PATCH /admin/franchise/:id` |
| Add remark | `POST /admin/franchise/:id/remarks` |
