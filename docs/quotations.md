# Quotations API

Staff quotations for walk-in / outbound quotes. The PDF is generated on the frontend, uploaded to R2, then stored on the quotation. Product names and quoted prices are snapshotted so later catalogue edits do not change the quote.

[← Back to index](./README.md) · [Uploads](./uploads.md) · [Products](./products.md) · [Orders](./orders.md)

---

## Overview

```text
1. POST /uploads/quotation-pdfs     → PDF to R2 → { url, key }
2. POST /admin/quotations           → save customer + catalog/custom products + pdfUrl/key
3. GET  /admin/quotations           → list / filter
4. GET  /admin/quotations/:id       → detail (includes `order` after convert)
5. PATCH /admin/quotations/:id      → update fields / status / products
6. POST /admin/quotations/:id/remarks     → add follow-up remark
7. POST /admin/quotations/:id/send-email  → email customer with PDF attached
8. POST /admin/quotations/:id/convert-to-order → MANUAL order (+ optional shareable payment link) from quoted lines
```

- **Staff only** — no public customer endpoints
- Status: `SENT` | `FOLLOW_UP` | `CLOSED` | `CONVERTED` (new quotes default to `SENT`)
- Lines may mix **catalog** (`productId`) and **custom** (`productName` + optional image). Quoted `price` is snapshotted
- `totalPrice` and `gstAmount` are stored as sent by staff (not recalculated later)
- **Cart-level discount** — optional `discountType` (`FLAT` | `PERCENTAGE`) + `discountValue`. Server computes `discountAmount` from the sum of line totals (capped at subtotal). Applied on convert-to-order as `Order.discountAmount`
- Follow-up remarks are append-only
- Send-email attaches the PDF from `pdfStorageKey` (R2) when present, otherwise fetches `pdfUrl`
- Convert creates a **MANUAL** order linked 1:1 (`Order.quotationId` unique) with a shareable 6-month Razorpay payment link by default (`withoutPaymentLink: true` skips the link). Quotation becomes `CONVERTED`

---

## Who can access?

| Endpoint | Permission |
|----------|------------|
| `POST /uploads/quotation-pdfs` | `create-quotations` or `update-quotations` |
| `POST /admin/quotations` | `create-quotations` |
| `GET /admin/quotations` | `view-quotations` |
| `GET /admin/quotations/:id` | `view-quotations` |
| `PATCH /admin/quotations/:id` | `update-quotations` |
| `POST /admin/quotations/:id/remarks` | `update-quotations` |
| `POST /admin/quotations/:id/send-email` | `update-quotations` |
| `POST /admin/quotations/:id/convert-to-order` | `create-orders` **and** `update-quotations` |

`SUPER_ADMIN` has all permissions. Seeded `ADMIN` and `ORDER_MANAGER` include the quotation permissions (re-run `npm run prisma:seed` to refresh existing roles).

---

## Endpoints

| Method | Endpoint | Status | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/v1/uploads/quotation-pdfs` | `201` | Upload PDF |
| `POST` | `/api/v1/admin/quotations` | `201` | Create quotation |
| `GET` | `/api/v1/admin/quotations` | `200` | List (`page`, `limit`, `status`, `search`) |
| `GET` | `/api/v1/admin/quotations/:id` | `200` | Detail |
| `PATCH` | `/api/v1/admin/quotations/:id` | `200` | Partial update. Sending `products` replaces the line list |
| `POST` | `/api/v1/admin/quotations/:id/remarks` | `200` | Append a follow-up remark |
| `POST` | `/api/v1/admin/quotations/:id/send-email` | `200` | Email PDF to `email` |
| `POST` | `/api/v1/admin/quotations/:id/convert-to-order` | `201` | Create a MANUAL order from quoted lines |

---

## POST /api/v1/admin/quotations

### Request body

```json
{
  "customerName": "Priya Sharma",
  "mobileNumber": "9876543210",
  "email": "priya@example.com",
  "validUntil": "2026-09-15T18:30:00.000Z",
  "address": "H.No. 8-2-293, Banjara Hills, Hyderabad, 500034",
  "notes": "Includes teak finish upgrade",
  "pdfUrl": "https://cdn.example.com/quotations/2026/08/quote.pdf",
  "pdfStorageKey": "quotations/2026/08/8f3c2a1b.pdf",
  "products": [
    { "type": "CATALOG", "productId": 1, "quantity": 2, "price": 24999.99 },
    {
      "type": "CUSTOM",
      "productName": "Custom teak dining table",
      "quantity": 1,
      "price": 45999,
      "image": { "url": "https://cdn.example.com/orders/custom/line.webp", "storageKey": "orders/custom/2026/08/abc.webp" }
    }
  ],
  "totalPrice": 49999.98,
  "gstAmount": 7627.11,
  "discountType": "PERCENTAGE",
  "discountValue": 10
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `customerName` | string | Yes | |
| `mobileNumber` | string | Yes | Indian mobile; stored as 10 digits |
| `email` | string | Yes | Stored lowercase |
| `validUntil` | ISO datetime | Yes | |
| `address` | string | Yes | Max 500 |
| `notes` | string | No | Max 2000 |
| `pdfUrl` | URL | Yes | From upload |
| `pdfStorageKey` | string | No | From upload `key`; recommended so email can attach from R2 |
| `products` | array | Yes | Min 1, max 50. Mix `CATALOG` (`productId`) and `CUSTOM` (`productName`). Quoted `price` is snapshotted |
| `products[].type` | string | No | `CATALOG` or `CUSTOM`. Defaults to CATALOG when `productId` is set |
| `products[].quantity` | integer | Yes | Min 1 |
| `products[].price` | number | Yes | Quoted unit price |
| `products[].image` | object | No | Optional `{ url, storageKey }` from `POST /uploads/order-line-images` |
| `totalPrice` | number | Yes | Quoted total (staff/PDF snapshot; not recalculated from lines/discount) |
| `gstAmount` | number | Yes | GST amount on the quote |
| `discountType` | string | No | `FLAT` (INR off subtotal) or `PERCENTAGE` (0–100 of line subtotal). Must be sent with `discountValue` |
| `discountValue` | number | No | **FLAT**: INR ≥ 0. **PERCENTAGE**: 0–100. Required when `discountType` is set |

Server stores resolved `discountAmount` (INR). Example: lines total ₹49,999 + `PERCENTAGE` 10 → `discountAmount` = `4999.90`.

`quotationNumber` is assigned as `QT-YYYYMMDD-0001`.

### Success `201`

Same shape as `GET /admin/quotations/:id` (includes `discountType`, `discountValue`, `discountAmount`).

---

## GET /api/v1/admin/quotations

Query: `page` (default 1), `limit` (default 10, max 100), `status`, `search` (name, mobile, email, quotation number).

---

## PATCH /api/v1/admin/quotations/:id

All create fields optional, plus `status`. Omit `products` to leave lines unchanged; send a new array to replace them. Changing `products` and/or discount fields recomputes `discountAmount`. Clear discount with `"discountType": null, "discountValue": null`. Converted quotations cannot be updated (remarks and send-email still work).

---

## POST /api/v1/admin/quotations/:id/convert-to-order

Creates a **MANUAL** unpaid order from the quotation. Line prices are the **quoted** amounts (not live catalog prices). Catalog `productId` is kept when the product still exists and is active; otherwise the line is stored as custom using the quoted name/image.

Order totals: `subtotal` (quoted lines) − **`discountAmount`** (from quotation) + shipping + floor delivery. `Order.discountAmount` is set from the quotation.

Requires `create-orders` and `update-quotations`. Allowed from `SENT` or `FOLLOW_UP`. Rejected if `CLOSED`, already `CONVERTED`, or already linked to an order (one quotation ↔ one order).

Customer is find-or-created by `phone` (same as `POST /admin/orders`). Shipping/billing are order snapshots only — not saved to the address book. Frontend can prefill `phone` from `quotation.mobileNumber`.

```json
{
  "phone": "9876543210",
  "billingSameAsShipping": true,
  "deliveryFloor": 0,
  "liftAccessAvailable": true,
  "withoutPaymentLink": false,
  "shipping": {
    "name": "Priya Sharma",
    "email": "priya@example.com",
    "phone": "9876543210",
    "line1": "H.No. 8-2-293, Banjara Hills",
    "city": "Hyderabad",
    "state": "Telangana",
    "zipCode": "500034",
    "gstin": "36AABCF1234K1Z5"
  }
}
```

| Field | Notes |
|-------|--------|
| `withoutPaymentLink` | Optional. Default `false`. When `true`, skips Razorpay payment-link creation (same as `POST /admin/orders`). Use for high-value quotes above Razorpay’s ~₹5L payment-link limit or offline-only collection |

Response is the order detail from `POST /admin/orders` (`orderType: "MANUAL"`, `payment.paymentLinkUrl` shareable 6-month Razorpay link when created, or `null` when `withoutPaymentLink` was true, `quotation: { id, quotationNumber, status: "CONVERTED" }`). After convert, quotation list/detail include `order: { id, orderNumber, status, orderType, totalAmount }`.

---

## POST /api/v1/admin/quotations/:id/remarks

```json
{ "remark": "Called customer; will decide after Diwali" }
```

Returns the full quotation including `followUpRemarks`.

---

## POST /api/v1/admin/quotations/:id/send-email

Sends HTML email to the quotation `email` with the PDF attached. Requires Resend (`RESEND_ENABLED` / `RESEND_API_KEY`). If email is disabled, the call still succeeds and the send is skipped (same as other transactional mail).

### Success `200`

```json
{
  "success": true,
  "data": {
    "sent": true,
    "quotationId": 1,
    "quotationNumber": "QT-20260815-0001",
    "to": "priya@example.com",
    "pdfUrl": "https://cdn.example.com/quotations/2026/08/quote.pdf"
  }
}
```

---

## Detail fields

| Field | Description |
|-------|-------------|
| `quotationNumber` | `QT-YYYYMMDD-####` |
| `status` | `SENT` \| `FOLLOW_UP` \| `CLOSED` \| `CONVERTED` |
| `products[]` | `{ id, productId, productName, productImageUrl, productImageKey, quantity, price, lineTotal }` — prices as strings |
| `order` | `{ id, orderNumber, status, orderType, totalAmount }` after convert, otherwise `null` |
| `followUpRemarks[]` | `{ id, remark, createdAt }` oldest first |
| `totalPrice` / `gstAmount` | Strings, snapshotted |
| `pdfUrl` / `pdfStorageKey` | PDF location |

`productId` on a line may become `null` if the catalogue product is deleted; `productName` and quoted prices remain.

---

## Errors

| Status | When |
|--------|------|
| `400` | Invalid body, unknown catalog `productId`, closed/already-converted quote, or PDF cannot be loaded for email |
| `401` | Missing or invalid token |
| `403` | Missing permission |
| `404` | Quotation not found |
