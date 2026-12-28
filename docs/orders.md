# Orders API

Checkout from frontend cart, Razorpay payment links, order tracking, and staff order management.

[← Back to index](./README.md) · [Customers](./customers.md) · [Addresses](./addresses.md) · [Cart](./cart.md) · [Payments](./payments.md) · [Refunds](./refund.md) · [Invoices](./invoices.md) · [Order Support](./order-support.md)

---

## Overview

- **Backend cart** — see [cart.md](./cart.md); `GET/PATCH /cart` for logged-in customers
- **Checkout** — send `items` in the body (legacy) or `useCart: true` to charge the saved server cart
- **Server-side pricing** — totals use `Product.price` plus **product-level** wood / polish / fabric `priceAdjustment` values and selected free-form `customization` prices; frontend prices are never trusted (see [products.md](./products.md#product-level-customization-pricing))
- **Order types** — `CHECKOUT` (customer cart + Razorpay) or `MANUAL` (staff-created). Same `Order` table, tracking, and invoices. MANUAL orders get a **shareable Razorpay payment link** (6-month max expiry) by default, or skip the link with `withoutPaymentLink: true` (e.g. totals above Razorpay’s ~₹5L payment-link limit). They can also be completed with staff mark-paid.
- **MANUAL discount** — optional cart-level `discountType` (`FLAT` | `PERCENTAGE`) + `discountValue`, same rules as quotations. Server stores resolved `discountAmount` and subtracts it from the order total.
- **Order line snapshots** — checkout and admin create store `productName` (and optional image), optional `hsnCode`, plus unit price and wood/polish/fabric adjustments so historical totals and invoices stay fixed even if a catalog product is renamed or a custom line has no `productId`
- **Stock is decremented** atomically when the order is created (catalog lines only; custom/off-catalog lines skip stock)
- **Stock is restored** when a **CHECKOUT** payment fails/expires (webhook) or staff cancels an order (catalog lines only). MANUAL link expiry does **not** fail the order.
- Each order gets a human-readable `orderNumber` (e.g. `ORD-20260710-0001`)
- A `Payment` record is created at checkout (`RAZORPAY` + 30-minute payment link) or admin create (`MANUAL` + optional shareable 6-month payment link; still pending until paid or mark-paid)
- **Order tracking timeline** — each status change is stored in `order_status_events` and exposed via `GET /orders/:id/tracking`
- **Customer emails (Resend)** — transactional emails on confirm / ship / deliver (see below)

### Customer emails (Resend)

When `RESEND_API_KEY` is set (and `RESEND_ENABLED` is not `false`), the API sends HTML emails to the shipping address email (billing email as fallback; also parses email from the address snapshot if the live address field is empty). Missing email → skipped (logged). Failures never block the order API. Invoice PDF generation failures no longer block the order-received email.

| Event | When |
|-------|------|
| Order received / placed | Order becomes `CONFIRMED` (Razorpay webhook, staff mark-paid for MANUAL, or staff PATCH on checkout). Email includes Performa invoice PDF attachment when available. |
| Order shipped | Staff sets status `SHIPPED` |
| Order delivered | Staff sets status `DELIVERED` |
| Order cancelled | Staff sets a **CHECKOUT** order to `CANCELLED` (MANUAL cancels do not send email) |
| Payment failed | Order becomes `PAYMENT_FAILED` (failed/expired webhook or checkout link failure) |

Env: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_ENABLED`, optional `EMAIL_STORE_URL` for the “View order” CTA. Templates live in `src/modules/email/templates/`.

### Manual send (staff)

`POST /api/v1/orders/:id/emails` — requires `update-orders`.

```json
{ "type": "ORDER_PLACED" }
```

| `type` | Template |
|--------|----------|
| `ORDER_PLACED` | Order received / confirmed (attaches Performa PDF when available) |
| `ORDER_SHIPPED` | Shipped |
| `ORDER_DELIVERED` | Delivered |
| `ORDER_CANCELLED` | Cancelled |
| `REFUND_INITIATED` | Refund started (uses latest refund amount, or body `refundAmount`) |
| `REFUND_COMPLETED` | Refund completed |

Recipient must exist on the order shipping/billing address or the API returns `400`.

### Order lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /orders or POST /admin/orders
    PENDING --> CONFIRMED: Razorpay paid webhook or POST /admin/orders/:id/mark-paid
    PENDING --> PAYMENT_FAILED: Payment failed/expired (CHECKOUT only)
    PENDING --> CANCELLED: Staff cancel
    note right of CONFIRMED
      After payment, staff PATCH accepts any OrderStatus
      (no transition graph). Unpaid MANUAL orders
      can only stay PENDING or be CANCELLED.
    end note
    DELIVERED --> [*]
    CANCELLED --> [*]
    PAYMENT_FAILED --> [*]
```

Status events are recorded automatically when:
- Order is placed (`PENDING`, system)
- Payment succeeds (`CONFIRMED`, system)
- Payment fails (`PAYMENT_FAILED`, system)
- Staff updates status (`STAFF` actor)

### Checkout flow

```
Frontend localStorage cart
        ↓
POST /orders (items, shippingAddressId, billingAddressId?, couponCode?, referralCode?)
        ↓
Order (PENDING) + Payment (PENDING) + stock decremented + Razorpay link
(+ optional Referral PENDING when referralCode is valid)
        ↓
Customer pays via paymentLinkUrl
        ↓
Razorpay webhook → Order CONFIRMED + Performa invoice (or PAYMENT_FAILED + stock restored)
```

### Order statuses

| Status | Description |
|--------|-------------|
| `PENDING` | New order, awaiting Razorpay payment |
| `CONFIRMED` | Payment received; **Performa** invoice (`PF-…`) generated on payment webhook or staff confirm |
| `UNDER_PRODUCTION` | Product is under production / manufacturing |
| `PACKING` | Product packing in progress |
| `SHIPPED` | Order shipped |
| `DELIVERED` | Order delivered; **Tax** invoice (`{FY}-{serial}`, e.g. `2026-27-11`) generated |
| `REFUND_INITIATED` | Legacy enum value — refunds no longer set this; use `Refund.status` / `?refundStatus=` |
| `PARTIALLY_REFUNDED` | Legacy enum value — refunds no longer set this |
| `REFUNDED` | Legacy enum value — full refund sets `Payment.status = REFUNDED` only; order status stays operational |
| `CANCELLED` | Staff cancelled order; stock restored. Requires `cancellationReason` |
| `PAYMENT_FAILED` | Payment failed / link expired / checkout link failure; stock restored. System sets `cancellationReason` to `Payment failed or expired` |

Refund lifecycle is tracked on `Refund.status` (`INITIATED` → `PROCESSING` → `PROCESSED` / `FAILED` / `CANCELLED`), not on `Order.status`. See [refund.md](./refund.md).

### Payment method

All orders use `RAZORPAY`. Payment method is set server-side — not sent in the checkout request.

### Who can access?

| Endpoint | Customer | SUPER_ADMIN | ADMIN | ORDER_MANAGER |
|----------|:--------:|:-----------:|:-----:|:-------------:|
| `POST /orders` | Yes | No | No | No |
| `GET /orders` | Own orders | All (`view-orders`) | All | All |
| `GET /orders/:id` | Own order | All (`view-orders`) | All | All |
| `GET /orders/:id/tracking` | Own order | All (`view-orders`) | All | All |
| `PATCH /orders/:id` | No | Yes | Yes | Status only |
| `POST /orders/:id/refund` | No | Yes (`update-payments`) | Yes | No |
| `POST /orders/:id/refund/:refundId/complete` | No | Yes (`update-payments`) | Yes | No |
| `POST /orders/:id/refund/:refundId/cancel` | No | Yes (`update-payments`) | Yes | No |
| `GET /orders/:id/refund` | No | Yes | Yes | No |
| `POST /orders/:id/emails` | No | Yes (`update-orders`) | Yes | Yes |
| `POST /orders/:id/invoice/generate` | No | Yes (`update-orders`) | Yes | Yes |
| `POST /orders/:id/invoice/email` | No | Yes (`update-orders`) | Yes | Yes |

Staff `PATCH` requires `update-orders`. Refunds are two-phase: initiate → complete (see [refund.md](./refund.md)).

---

## Endpoints

| Method | Endpoint | Auth | Status |
|--------|----------|------|--------|
| `POST` | `/api/v1/orders` | Customer | `201` |
| `GET` | `/api/v1/orders` | Customer or staff | `200` |
| `GET` | `/api/v1/orders/:id` | Customer or staff | `200` |
| `GET` | `/api/v1/orders/:id/tracking` | Customer or staff | `200` |
| `PATCH` | `/api/v1/orders/:id` | Staff (`update-orders`) | `200` |
| `POST` | `/api/v1/orders/:id/refund` | Staff (`update-payments`) | `201` |
| `POST` | `/api/v1/orders/:id/refund/:refundId/complete` | Staff (`update-payments`) | `200` |
| `POST` | `/api/v1/orders/:id/refund/:refundId/cancel` | Staff (`update-payments`) | `200` |
| `GET` | `/api/v1/orders/:id/refund` | Staff (`view-payments` or `view-orders`) | `200` |
| `POST` | `/api/v1/orders/:id/emails` | Staff (`update-orders`) | `200` |
| `GET` | `/api/v1/orders/:id/audit-logs` | Staff (`view-orders`) | `200` |
| `GET` | `/api/v1/orders/:id/invoice` | Customer or staff | `200` |
| `POST` | `/api/v1/orders/:id/invoice/generate` | Staff (`update-orders`) | `200` |
| `POST` | `/api/v1/orders/:id/invoice/email` | Staff (`update-orders`) | `200` |
| `GET` | `/api/v1/orders/:id/invoice/pdf` | Customer or staff | `302` |
| `POST` | `/api/v1/orders/:id/support-tickets` | Customer | `201` |
| `GET` | `/api/v1/orders/:id/support-tickets` | Customer or staff | `200` |

See [order-support.md](./order-support.md) for the full support ticket API.

---

## POST /api/v1/orders

Create an order from frontend cart items. Creates a Razorpay Payment Link for the order total.

| | |
|---|---|
| **Auth** | Bearer (customer JWT) |
| **Status** | `201` |

### Request body

```json
{
  "items": [
    { "productId": 1, "quantity": 2, "woodId": 2, "polishId": 5, "fabricId": 3, "customization": [{ "groupName": "Finish", "value": "Matte" }] },
    { "productId": 3, "quantity": 1 }
  ],
  "shippingAddressId": 1,
  "billingAddressId": 2,
  "couponCode": "SAVE500",
  "referralCode": "CHAYAAB12CD",
  "walletAmount": 500,
  "deliveryFloor": 3,
  "liftAccessAvailable": false
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `items` | array | Yes | Min 1 item (omit when `useCart: true`) |
| `items[].productId` | integer | Yes | Must exist and be active |
| `items[].quantity` | integer | Yes | Min 1, max 9999 |
| `items[].woodId` | integer | No | Optional; must be an active wood **assigned to that product** ([woods.md](./woods.md)) |
| `items[].polishId` | integer | No | Optional; requires `woodId`; must be an active polish assigned to that product and belonging to that wood |
| `items[].fabricId` | integer | No | Optional; must be an active fabric **assigned to that product** ([fabrics.md](./fabrics.md)) |
| `items[].customization` | array | No | `{ groupName, value }[]`. At most one value per group; must match an **active** `Product.customization` option. Price is resolved server-side. |
| `shippingAddressId` | integer | Yes | Customer's own address |
| `billingAddressId` | integer | No | Defaults to `shippingAddressId` when omitted |
| `billingSameAsShipping` | boolean | No | When `true`, forces billing = shipping (identical snapshots; `billingAddressId` FK stored as `null`). Ignores a different `billingAddressId`. When billing differs, omit this flag and pass the other address id. |
| `couponCode` | string | No | Max 32 chars; validated server-side |
| `referralCode` | string | No | Another customer's code; tracking only (no discount). See [referrals.md](./referrals.md) |
| `walletAmount` | number | No | Wallet INR to redeem as **wallet discount**. Capped by available balance, site `walletRedemptionMaxAmount`, and merchandise after coupon. Requires cart after coupon ≥ `walletRedemptionMinOrderAmount`. See [wallet.md](./wallet.md). |
| `deliveryFloor` | integer | Yes | `0` = ground floor (no charge); `1`–`100` = floor number |
| `liftAccessAvailable` | boolean | Yes | `true` = lift can be used for the product → floor charge waived; `false` = charge `deliveryFloor × floorDeliveryChargePerFloor` |

### Validation rules

1. All addresses must belong to the authenticated customer
2. All products must exist and be `isActive: true`
3. If `woodId` / `polishId` / `fabricId` / `customization` is provided, it must be available for that product; omitting customizations is always allowed
4. `subtotalAmount` = sum of `(base price + wood adj + polish adj + fabric adj + selected customization prices) × quantity`
5. Optional coupon validated and discount applied (`discountAmount` = coupon only)
6. Optional `walletAmount` validated against available balance and site caps; persisted as `walletDiscountAmount` (hold while `PENDING`; ledger debit on payment success)
7. Shipping address pincode checked for serviceability ([shipping.md](./shipping.md)); `shippingAmount` computed from site settings on amount after coupon **and** wallet discount
8. `floorDeliveryAmount` = `0` when `liftAccessAvailable` is true or floor is 0; otherwise `deliveryFloor × floorDeliveryChargePerFloor` (independent of free shipping)
9. `totalAmount = subtotal - discountAmount - walletDiscountAmount + shippingAmount + floorDeliveryAmount`
10. Razorpay Payment Link created for reduced `totalAmount`

### Success response `201`

Same shape as `GET /orders/:id` (see [Order detail response](#order-detail-response)). Example immediately after checkout:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "orderNumber": "ORD-20260710-0001",
    "customerId": 1,
    "addressId": 1,
    "billingAddressId": 2,
    "status": "PENDING",
    "orderType": "CHECKOUT",
    "subtotalAmount": "5000.00",
    "discountAmount": "500.00",
    "shippingAmount": "0.00",
    "deliveryFloor": 3,
    "liftAccessAvailable": false,
    "floorDeliveryAmount": "900.00",
    "totalAmount": "5400.00",
    "coupon": {
      "id": 1,
      "code": "SAVE500",
      "type": "FLAT_CART"
    },
    "paymentMethod": "RAZORPAY",
    "shippingAddress": "123 Main Street, Apt 4B, Mumbai, Maharashtra, 400001, IN",
    "billingAddress": "456 Business Park, Mumbai, Maharashtra, 400002, IN",
    "createdAt": "2026-07-10T12:00:00.000Z",
    "updatedAt": "2026-07-10T12:00:00.000Z",
    "customer": {
      "id": 1,
      "phone": "9876543210",
      "isActive": true,
      "lastLogin": "2026-07-10T11:00:00.000Z"
    },
    "shippingAddressRef": {
      "id": 1,
      "type": "SHIPPING",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "9876543210",
      "line1": "123 Main Street",
      "line2": "Apt 4B",
      "city": "Mumbai",
      "state": "Maharashtra",
      "zipCode": "400001",
      "country": "IN",
      "gstin": "27AAAAA0000A1Z5",
      "isDefault": true
    },
    "billingAddressRef": {
      "id": 2,
      "type": "BILLING",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "9876543210",
      "line1": "456 Business Park",
      "line2": null,
      "city": "Mumbai",
      "state": "Maharashtra",
      "zipCode": "400002",
      "country": "IN",
      "gstin": "27AAAAA0000A1Z5",
      "isDefault": false
    },
    "items": [
      {
        "id": 1,
        "productId": 1,
        "productName": "Oak Dining Table",
        "productImageUrl": null,
        "quantity": 2,
        "price": "2500.00",
        "product": {
          "id": 1,
          "name": "Oak Dining Table",
          "slug": "oak-dining-table"
        }
      }
    ],
    "payment": {
      "id": 1,
      "amount": "4500.00",
      "status": "PENDING",
      "paymentMethod": "RAZORPAY",
      "transactionId": null,
      "notes": null,
      "paymentLinkUrl": "https://rzp.io/i/xxxx",
      "razorpayPaymentLinkId": "plink_xxxxxxxx",
      "razorpayPaymentId": null,
      "keyId": "rzp_test_xxxxxxxx",
      "razorpayOrderId": "order_xxxxxxxx",
      "amountPaise": 450000,
      "currency": "INR",
      "createdAt": "2026-07-10T12:00:00.000Z",
      "updatedAt": "2026-07-10T12:00:00.000Z"
    },
    "invoice": null
  }
}
```

> **Payment integration:** redirect the customer to `payment.paymentLinkUrl`. Poll `GET /orders/:id/tracking` or `GET /orders/:id` until `status` is no longer `PENDING`. See [payments.md](./payments.md) for webhooks and storefront notes.

### Payment object fields (on every order detail)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Internal payment ID |
| `amount` | string | Payable amount (matches order `totalAmount`) |
| `status` | string | `PENDING` \| `COMPLETED` \| `FAILED` \| `REFUNDED` |
| `paymentMethod` | string | Always `RAZORPAY` |
| `transactionId` | string \| null | Razorpay payment ID after success |
| `notes` | string \| null | Staff notes (set via `PATCH /orders/:id`) |
| `paymentLinkUrl` | string \| null | Razorpay hosted payment page — **use for redirect** |
| `razorpayPaymentLinkId` | string \| null | Razorpay payment link ID |
| `razorpayPaymentId` | string \| null | Set after successful payment |
| `keyId` | string | Razorpay public key (`RAZORPAY_KEY_ID`) |
| `razorpayOrderId` | string \| null | Razorpay order ID created at checkout |
| `amountPaise` | integer | Amount in paise (`amount × 100`, rounded) |
| `currency` | string | Always `INR` |
| `gatewayPayload` | object | **Staff only** — raw Razorpay webhook/link payload |
| `createdAt` | string | ISO timestamp |
| `updatedAt` | string | ISO timestamp |

### Errors

| Status | When |
|--------|------|
| `400` | Invalid payload or inactive product |
| `401` | Missing or invalid token |
| `403` | Staff token used (customer access required) |
| `404` | Address not found |
| `500` | Razorpay link creation failed (order cancelled, stock restored) |

### cURL

```bash
curl -X POST http://localhost:5000/api/v1/orders \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{ "productId": 1, "quantity": 1 }],
    "shippingAddressId": 1
  }'
```

---

## POST /api/v1/admin/orders

Staff-created **MANUAL** order. Can mix catalog products and off-catalog custom lines. By default creates a **shareable Razorpay payment link** with Razorpay’s maximum expiry (**6 months**) so it can be sent to anyone. Pass `withoutPaymentLink: true` to skip link creation (order + PENDING MANUAL payment still create). Payment stays `MANUAL` / `PENDING` until the customer pays via the link (webhook) or staff record offline payment with mark-paid. Requires `create-orders`.

Staff pass a **phone** (mandatory). If no customer exists for that number, one is created. Shipping and billing are **inline snapshots** on the order — they are **not** written to the customer address book (`addressId` / `billingAddressId` stay `null`). Invoices use those snapshots. MANUAL shipping skips the pincode allowlist and India Post city/state lookup (create and `PATCH` address edits).

| | |
|---|---|
| **Auth** | Staff Bearer (`create-orders`) |
| **Status** | `201` |

```json
{
  "phone": "9876543210",
  "billingSameAsShipping": true,
  "deliveryFloor": 0,
  "liftAccessAvailable": true,
  "withoutPaymentLink": false,
  "discountType": "PERCENTAGE",
  "discountValue": 10,
  "shipping": {
    "name": "Priya Sharma",
    "email": "priya@example.com",
    "phone": "9876543210",
    "line1": "H.No. 8-2-293, Banjara Hills",
    "city": "Hyderabad",
    "state": "Telangana",
    "zipCode": "500034"
  },
  "items": [
    { "type": "CATALOG", "productId": 12, "quantity": 1, "woodId": 2 },
    {
      "type": "CUSTOM",
      "productName": "Custom teak dining table",
      "quantity": 1,
      "price": 45999,
      "hsnCode": "9403",
      "image": { "url": "https://cdn.example.com/orders/custom/line.webp", "storageKey": "orders/custom/2026/08/abc.webp" }
    }
  ]
}
```

| Field | Notes |
|-------|--------|
| `phone` | Indian mobile. Existing customer is reused; otherwise created. Inactive customers are rejected |
| `shipping` / `billing` | Snapshot only. `billing` required unless `billingSameAsShipping` is true. Same fields as an address (`name`, `line1`, `city`, `state`, `zipCode`; optional `email`, `phone`, `line2`, `country`, `gstin`) |
| `items[].type` | `CATALOG` (live product, server-priced) or `CUSTOM` (admin name + unit price) |
| `items[].hsnCode` | Optional 4–8 digit HSN. For `CUSTOM`, stored on the order line and used on invoices. For `CATALOG`, product HSN is snapshotted (body value ignored). Omit on CUSTOM → invoice shows `-` |
| `shippingAmount` | Optional override; otherwise computed from site settings |
| `discountType` | Optional. `FLAT` (INR off subtotal) or `PERCENTAGE` (0–100 of line subtotal). Must be sent with `discountValue` |
| `discountValue` | Optional. **FLAT**: INR ≥ 0. **PERCENTAGE**: 0–100. Required when `discountType` is set. Server stores resolved `discountAmount` (capped at subtotal) |
| `withoutPaymentLink` | Optional. Default `false`. When `true`, skips Razorpay payment-link creation. Use for high-value orders (above Razorpay’s ~₹5,00,000 payment-link limit) or offline-only collection. `payment.paymentLinkUrl` is `null`. Mark-paid still works; staff can later call regenerate-payment-link if a link is needed and the amount is within Razorpay limits |
| Catalog stock | Decremented for `CATALOG` lines only |

Response is the same order detail shape as `GET /orders/:id`, with `orderType: "MANUAL"`, `payment.paymentMethod: "MANUAL"`, `payment.paymentLinkUrl` (share this when present; `null` when `withoutPaymentLink` was true), and `quotation` when created from a quote.

Share `payment.paymentLinkUrl` (`https://rzp.io/...`) with the customer when a link was created. The link is not bound to a login — anyone with the URL can pay. Checkout links still expire in `RAZORPAY_PAYMENT_LINK_EXPIRE_MINUTES` (default 30); MANUAL links omit `expire_by` so Razorpay uses its 6-month maximum.

If Razorpay link/order creation fails (and `withoutPaymentLink` was not set), the draft MANUAL order is **hard-deleted** and stock is restored in the same request — no `PAYMENT_FAILED` orphan and **no customer email**. The API returns a clear error (including Razorpay’s description). Amounts above Razorpay’s ~₹5,00,000 payment-link limit should use `withoutPaymentLink: true` instead.

Customer checkout still uses `PAYMENT_FAILED` compensation on link failure (see [payments.md](./payments.md)).

## POST /api/v1/admin/orders/:id/regenerate-payment-link

Creates a **new** shareable Razorpay payment link (6-month max expiry) for a **MANUAL** `PENDING` order. Use when the previous link expired or was lost, or when the order was created with `withoutPaymentLink: true` and a link is needed later. Cancels the previous Razorpay link when possible. Requires `update-orders` **or** `update-payments`.

| | |
|---|---|
| **Auth** | Staff Bearer (`update-orders` or `update-payments`) |
| **Status** | `200` |
| **Body** | none |

Response is the same order detail shape as `GET /orders/:id`, with the new `payment.paymentLinkUrl`.

| Status | When |
|--------|------|
| `400` | Not MANUAL, not PENDING, payment already completed/failed |
| `403` | Missing permission |
| `404` | Order not found |

## POST /api/v1/admin/orders/:id/mark-paid

Record an offline payment for a **MANUAL** `PENDING` order. Supports **partial installments**.

| Body field | Required | Description |
|------------|----------|-------------|
| `amount` | No | Installment amount (INR). Omit to pay the **remaining balance** in full (same as legacy one-shot mark-paid). |
| `paymentMode` | **Yes** | Offline collection mode: `CASH` \| `UPI` \| `BANK_TRANSFER` \| `RAZORPAY` \| `CHEQUE` \| `OTHER` |
| `transactionId` | No | Offline reference (UPI / cheque / cash receipt) |
| `notes` | No | Staff note |

Behavior:

- Each call creates a `manual_payment_installments` row.
- While any balance remains: payment status → `PARTIALLY_PAID`, order stays `PENDING`, Performa is created/refreshed with installment list + paid/due.
- When remaining due reaches `0`: payment → `COMPLETED`, order → `CONFIRMED`, Performa + order-placed email (same as before).
- Cancels any open Razorpay payment link on the first offline installment. Regenerating a payment link is blocked after installments exist.

```json
{ "amount": 5000, "paymentMode": "UPI", "transactionId": "UPI/123456789", "notes": "Advance at showroom" }
```

Order detail `payment` for MANUAL includes `paidAmount`, `dueAmount`, and `installments[]` (each with `paymentMode`).

Unpaid / partially paid MANUAL orders cannot be PATCHed to fulfillment statuses (`CONFIRMED`, `SHIPPED`, …). Cancel is still allowed.

Quotations can be turned into a MANUAL order with `POST /admin/quotations/:id/convert-to-order` — see [quotations.md](./quotations.md).

---

## GET /api/v1/orders

List orders with pagination.

| | |
|---|---|
| **Auth** | Bearer (customer or staff JWT) |
| **Status** | `200` |

### Query parameters

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | integer | `1` | Page number |
| `limit` | integer | `10` | Items per page (max 100) |
| `status` | string | — | Filter by **operational** order status |
| `orderType` | string | — | `CHECKOUT` or `MANUAL` |
| `refundStatus` | string | — | Filter orders with at least one refund in this status (`INITIATED` \| `PROCESSING` \| `PROCESSED` \| `FAILED` \| `CANCELLED`) |
| `customerId` | integer | — | Staff only — filter by customer |
| `orderNumber` | string | — | Partial match on order number (e.g. `ORD-20260714-0011`) |
| `customerPhone` | string | — | Partial match on customer phone |
| `createdFrom` | string | — | ISO date/datetime — orders on/after this date |
| `createdTo` | string | — | ISO date/datetime — orders on/before this date |

> Customers always see only their own orders. `customerId` is ignored for customer tokens.
>
> Example: open refunds → `GET /orders?refundStatus=INITIATED`

### Success response `200`

List items are slim (use `GET /orders/:id` for full detail).

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Internal order ID (for detail/tracking links) |
| `orderNumber` | string | Human-readable ID, e.g. `ORD-20260714-0021` |
| `totalAmount` | string | Order total |
| `customerPhone` | string | Customer phone number |
| `orderType` | string | `CHECKOUT` or `MANUAL` |
| `quotation` | object \| null | `{ id, quotationNumber, status }` when the order was converted from a quotation |
| `status` | string | Operational order status |
| `cancellationReason` | string \| null | Set when cancelled (staff reason or system message) |
| `paymentStatus` | string \| null | Payment status |
| `activeRefundStatus` | string \| null | `INITIATED` or `PROCESSING` if an open refund exists |
| `latestRefundStatus` | string \| null | Status of the most recent refund row |
| `refundCount` | integer | Number of refund records |
| `createdAt` | string | ISO timestamp |

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 21,
        "orderNumber": "ORD-20260714-0021",
        "totalAmount": "5000.00",
        "customerPhone": "9876543210",
        "status": "SHIPPED",
        "cancellationReason": null,
        "paymentStatus": "COMPLETED",
        "activeRefundStatus": "INITIATED",
        "latestRefundStatus": "INITIATED",
        "refundCount": 1,
        "createdAt": "2026-07-14T12:00:00.000Z"
      }
    ],
    "meta": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

```bash
# Example
curl "http://localhost:5000/api/v1/orders?page=1&limit=10" \
  -H "Authorization: Bearer <token>"
curl "http://localhost:5000/api/v1/orders?refundStatus=INITIATED" \
  -H "Authorization: Bearer <token>"
```

### cURL

```bash
# Customer — own orders
curl "http://localhost:5000/api/v1/orders?status=PENDING" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"

# Staff — filter examples
curl "http://localhost:5000/api/v1/orders?customerId=1" \
  -H "Authorization: Bearer $STAFF_TOKEN"

curl "http://localhost:5000/api/v1/orders?orderNumber=ORD-20260714-0011&customerPhone=98765&createdFrom=2026-07-01&createdTo=2026-07-14" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

---

## GET /api/v1/orders/:id

Get a single order with items, payment, address refs, invoice summary, and compact `refunds[]`.

| | |
|---|---|
| **Auth** | Bearer (customer or staff JWT) |
| **Status** | `200` |

Customers can only access their own orders. Detail also includes refund summary fields (`paymentStatus`, `activeRefundStatus`, `latestRefundStatus`, `refundCount`) and a compact `refunds` array for staff UI without a separate call.

### Success response `200`

Same structure as [POST /orders](#post-apiv1orders) success response. After payment, `status` is `CONFIRMED`, `payment.status` is `COMPLETED`, and `invoice` / `performa` show the Performa (`PF-…`) summary:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "orderNumber": "ORD-20260710-0001",
    "status": "CONFIRMED",
    "subtotalAmount": "5000.00",
    "discountAmount": "500.00",
    "totalAmount": "4500.00",
    "payment": {
      "id": 1,
      "amount": "4500.00",
      "status": "COMPLETED",
      "paymentMethod": "RAZORPAY",
      "transactionId": "pay_xxxxxxxx",
      "notes": null,
      "paymentLinkUrl": "https://rzp.io/i/xxxx",
      "razorpayPaymentLinkId": "plink_xxxxxxxx",
      "razorpayPaymentId": "pay_xxxxxxxx",
      "keyId": "rzp_test_xxxxxxxx",
      "razorpayOrderId": "order_xxxxxxxx",
      "amountPaise": 450000,
      "currency": "INR",
      "createdAt": "2026-07-10T12:00:00.000Z",
      "updatedAt": "2026-07-10T12:08:00.000Z"
    },
    "invoice": null
  }
}
```

> Full field list: [Order detail response](#order-detail-response). Staff responses additionally include `payment.gatewayPayload`.

### Errors

| Status | When |
|--------|------|
| `404` | Order not found (or not owned by customer) |

### cURL

```bash
curl http://localhost:5000/api/v1/orders/1 \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"
```

---

## GET /api/v1/orders/:id/tracking

Customer-facing order tracking timeline with step-by-step progress from order placed through delivery.

| | |
|---|---|
| **Auth** | Bearer (customer or staff JWT) |
| **Status** | `200` |

Customers can only access their own orders. Staff require `view-orders`.

### Success response

```json
{
  "success": true,
  "data": {
    "orderId": 1,
    "orderNumber": "ORD-20260711-0001",
    "currentStatus": "SHIPPED",
    "paymentStatus": "COMPLETED",
    "timeline": [
      {
        "status": "PENDING",
        "label": "Order placed",
        "description": "Waiting for payment",
        "isCompleted": true,
        "isCurrent": false,
        "occurredAt": "2026-07-11T12:05:00.000Z"
      },
      {
        "status": "CONFIRMED",
        "label": "Payment confirmed",
        "description": "Order is being prepared",
        "isCompleted": true,
        "isCurrent": false,
        "occurredAt": "2026-07-11T12:08:00.000Z"
      },
      {
        "status": "SHIPPED",
        "label": "Shipped",
        "description": "Order is on the way",
        "isCompleted": true,
        "isCurrent": true,
        "occurredAt": "2026-07-11T14:00:00.000Z"
      },
      {
        "status": "DELIVERED",
        "label": "Delivered",
        "description": "Order completed",
        "isCompleted": false,
        "isCurrent": false,
        "occurredAt": null
      }
    ]
  }
}
```

### Timeline step fields

| Field | Description |
|-------|-------------|
| `status` | `PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, or `CANCELLED` |
| `label` | Customer-friendly step title |
| `description` | Short explanation for the storefront UI |
| `isCompleted` | Step has been reached |
| `isCurrent` | Active step right now |
| `occurredAt` | ISO timestamp when this status was recorded, or `null` |

### Storefront integration

- Poll `GET /orders/:id/tracking` every 3–5 seconds while `currentStatus === 'PENDING'` after Razorpay redirect
- Render a vertical stepper: completed steps, highlighted current step, grey future steps
- Use `paymentStatus` to show payment state alongside the timeline

### cURL

```bash
curl http://localhost:5000/api/v1/orders/1/tracking \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"
```

---

## PATCH /api/v1/orders/:id

Staff order update with audit logging. **ADMIN** and **SUPER_ADMIN** can perform full corrections; **ORDER_MANAGER** can update **status only**.

| | |
|---|---|
| **Auth** | Bearer (staff JWT) |
| **Permission** | `update-orders` |
| **Status** | `200` |

### Role matrix

| Field | ADMIN / SUPER_ADMIN | ORDER_MANAGER |
|-------|---------------------|---------------|
| `status` | Yes | Yes |
| `shippingAddressId`, `billingAddressId` | CHECKOUT only | No (`403`) |
| `shipping`, `billing` (inline snapshots) | MANUAL only | No (`403`) |
| `items[]` | Yes | No |
| `deliveryFloor` | Yes | No |
| `liftAccessAvailable` | Yes | No |
| `discountType`, `discountValue` | MANUAL only | No (`403`) |
| `payment.notes` | Yes | No |

### Request body

All fields optional; at least one required.

```json
{
  "status": "CANCELLED",
  "cancellationReason": "Customer requested cancellation"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `status` | string | Any `OrderStatus` value from the client (no transition rules). Examples: `PENDING` \| `CONFIRMED` \| `UNDER_PRODUCTION` \| `PACKING` \| `SHIPPED` \| `DELIVERED` \| `REFUND_INITIATED` \| `PARTIALLY_REFUNDED` \| `REFUNDED` \| `CANCELLED` |
| `cancellationReason` | string | **Required** when `status` is `CANCELLED` (min 3 chars). Stored on the order and returned in detail/list responses |
| `shippingAddressId` | integer | **CHECKOUT only** — must belong to order customer; refreshes address snapshot |
| `billingAddressId` | integer | **CHECKOUT only** — must belong to order customer |
| `shipping` / `billing` | object | **MANUAL only** — replaces the order snapshot; not saved to the address book. No pincode allowlist or India Post city/state check (same as create) |
| `items` | array | Min 1 item. Same `CATALOG` / `CUSTOM` shape as admin create. Catalog prices from DB; custom prices from body; stock adjusted by delta on catalog lines only |
| `payment.notes` | string | Staff notes on payment record |
| `deliveryFloor` | integer | Recalculates floor charge |
| `liftAccessAvailable` | boolean | Recalculates floor charge |
| `discountType` | string \| null | **MANUAL only**. `FLAT` or `PERCENTAGE`. Send `null` with `discountValue: null` to clear. Recalculates `discountAmount` and `totalAmount` |
| `discountValue` | number \| null | **MANUAL only**. FLAT INR or PERCENTAGE 0–100. Recalculates totals. Changing items also recomputes a percentage discount from the new subtotal |

### Restrictions

- Cannot edit `customerId`, `orderNumber`, `paymentMethod`, `orderType`, or Razorpay IDs
- Cannot edit items/addresses on `CANCELLED` or `DELIVERED` orders
- Cannot change items and cancel in the same request
- Cancelling without `cancellationReason` returns `400`
- Unpaid **MANUAL** orders can only be cancelled or left `PENDING` until `POST /admin/orders/:id/mark-paid`

### Side effects

| Change | Effect |
|--------|--------|
| → `CONFIRMED` | Order-received email sent; **Performa** invoice generated |
| → `DELIVERED` | Delivered email sent; **Tax** invoice generated |
| → `CANCELLED` | Requires `cancellationReason`; stock restored for all line items; cancelled email sent for **CHECKOUT** only (not MANUAL) |
| `items` / floor changed on confirmed order (before delivery) with invoice | **Performa** invoice regenerated |
| `items` changed | `totalAmount` and `payment.amount` recalculated; stock delta applied |

### Audit

All field changes are written to the audit log. See [admin-audit-logs.md](./admin-audit-logs.md) and `GET /orders/:id/audit-logs`.

### cURL

```bash
curl -X PATCH http://localhost:5000/api/v1/orders/1 \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"CANCELLED","cancellationReason":"Customer requested cancellation"}'
```

---

## GET /api/v1/orders/:id/audit-logs

Paginated audit history for the order, line items, and payment notes.

| | |
|---|---|
| **Auth** | Bearer (staff JWT) |
| **Permission** | `view-orders` |
| **Status** | `200` |

### Query parameters

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | integer | `1` | Page number |
| `limit` | integer | `20` | Items per page (max 100) |

### Success response `200`

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "entityType": "ORDER",
        "entityId": 1,
        "parentEntityId": null,
        "fieldName": "status",
        "oldValue": "PENDING",
        "newValue": "CONFIRMED",
        "changedBy": { "id": 1, "email": "admin@chaaya.com", "firstName": "Super", "lastName": "Admin" },
        "createdAt": "2026-07-10T12:08:00.000Z"
      }
    ],
    "meta": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

See [admin-audit-logs.md](./admin-audit-logs.md) for full audit log documentation.

---

## GET /api/v1/orders/:id/invoice

Returns **both** invoice types (`performa` and `tax`) for a confirmed order. Either may be `null` until generated. Returns `404` when neither exists.

| | |
|---|---|
| **Auth** | Bearer (customer or staff JWT) |
| **Permission** | Staff: `view-orders`; customer: own order only |
| **Status** | `200` or `404` |

See [invoices.md](./invoices.md) for full request/response examples, `POST /orders/:id/invoice/generate` (`invoiceType`: `pf` \| `txi`), `POST /orders/:id/invoice/email`, and `GET /orders/:id/invoice/pdf?invoiceType=pf|txi`.

---

## Order detail response

All of `POST /orders` and `GET /orders/:id` return this shape (wrapped in `{ success, data }`). `GET /orders` returns the slim list shape above.

### Top-level fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Order ID |
| `orderNumber` | string | Human-readable ID, e.g. `ORD-20260710-0001` |
| `customerId` | integer | Customer who placed the order |
| `addressId` | integer \| null | Soft link to address book (may be `null` if address was deleted). Prefer `shippingAddress` snapshot. |
| `billingAddressId` | integer \| null | Soft link (`null` if same as shipping or address deleted). Prefer `billingAddress` snapshot. |
| `status` | string | `PENDING` \| `CONFIRMED` \| `SHIPPED` \| `DELIVERED` \| `REFUND_INITIATED` \| `PARTIALLY_REFUNDED` \| `REFUNDED` \| `CANCELLED` |
| `subtotalAmount` | string | Sum of line items before discount |
| `discountType` | string \| null | MANUAL staff/quotation discount: `FLAT` or `PERCENTAGE`. `null` when unused (checkout coupons use `coupon`) |
| `discountValue` | string \| null | MANUAL discount input: INR for `FLAT`, 0–100 for `PERCENTAGE` |
| `discountAmount` | string | Resolved discount in INR (coupon, quotation, or MANUAL staff discount; `0.00` if none) |
| `walletDiscountAmount` | string | Wallet redemption discount (`0.00` if none) |
| `shippingAmount` | string | Shipping fee applied at checkout |
| `deliveryFloor` | integer | Floor for delivery (`0` = ground) |
| `liftAccessAvailable` | boolean | `true` when lift can be used (floor charge waived) |
| `floorDeliveryAmount` | string | Carry-up charge (`0` if lift available; else `deliveryFloor ×` site rate) |
| `totalAmount` | string | `subtotalAmount - discountAmount - walletDiscountAmount + shippingAmount + floorDeliveryAmount` |
| `coupon` | object \| null | `{ id, code, type }` or `{ code }` only, or `null` |
| `paymentMethod` | string | Always `RAZORPAY` |
| `shippingAddress` | string | Formatted address snapshot at checkout |
| `billingAddress` | string | Formatted billing snapshot |
| `quotation` | object \| null | `{ id, quotationNumber, status }` when linked from a quotation |
| `createdAt` | string | ISO timestamp |
| `updatedAt` | string | ISO timestamp |
| `customer` | object | `{ id, phone, isActive, lastLogin }` |
| `shippingAddressRef` | object | Full address record (see below) |
| `billingAddressRef` | object | Full billing address record |
| `items` | array | Line items (see below) |
| `customizationRequest` | object \| null | Present when the order came from convert-to-order; includes wood / polish / fabric and reference image |
| `payment` | object \| null | Payment + Razorpay checkout fields (see [Payment object](#payment-object-fields-on-every-order-detail)) |
| `invoice` | object \| null | Best available summary: Performa after payment, else Tax |
| `performa` | object \| null | Performa (`PF-…`) summary; set when payment is confirmed |
| `tax` | object \| null | Tax invoice summary; set when order is delivered |
| `orderReview` | object \| null | Overall order review if submitted (see below) |
| `productReviews` | array | Product reviews linked to this order |

### `items[]` fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Order line item ID |
| `productId` | integer | Product ID |
| `quantity` | integer | Quantity ordered |
| `price` | string | Captured unit price at checkout (`base + wood + polish + fabric + customization` adjustments) |
| `woodId` | integer \| null | Selected wood (cart / customization) |
| `woodName` | string \| null | Snapshot at checkout |
| `woodColor` | string \| null | Snapshot at checkout |
| `woodPriceAdjustment` | string | Product-level wood adjustment snapped at checkout (`"0.00"` if none) |
| `polishId` | integer \| null | Selected polish |
| `polishName` | string \| null | Snapshot at checkout |
| `polishColor` | string \| null | Snapshot at checkout |
| `polishPriceAdjustment` | string | Product-level polish adjustment snapped at checkout |
| `fabricId` | integer \| null | Selected fabric |
| `fabricName` | string \| null | Snapshot at checkout |
| `fabricColor` | string \| null | Snapshot at checkout |
| `fabricPriceAdjustment` | string | Product-level fabric adjustment snapped at checkout |
| `customization` | array | Snapshot of selected free-form options `{ groupName, value, price, image, isActive }[]` |
| `wood` | object \| null | Live catalog join when `woodId` is set |
| `polish` | object \| null | Live catalog join when `polishId` is set |
| `fabric` | object \| null | Live catalog join when `fabricId` is set |
| `product` | object | `{ id, name, slug }` |
| `review` | object \| null | Product review for this line item if submitted for this order |

### `customizationRequest` (when present)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Customization request ID |
| `productName` | string | Requested product name |
| `description` | string | Customer customization notes |
| `quantity` | integer | Requested quantity |
| `status` | string | Usually `CONVERTED` |
| `referenceImageUrl` | string \| null | Reference image URL |
| `referenceImageKey` | string \| null | R2 storage key |
| `woodId` / `polishId` / `fabricId` | integer \| null | Catalog IDs |
| `wood` / `polish` / `fabric` | object \| null | Nested catalog details (`id`, `name`, `slug`, `color`; polish also `woodId`) |

For orders converted before polish/fabric snapshots were stored on line items, use this block when `items[].polish*` / `items[].fabric*` are null.

### Reviews on order detail

`orderReview` (overall order experience):

| Field | Type |
|-------|------|
| `id` | integer |
| `rating` | integer (`1`–`5`) |
| `comment` | string \| null |
| `isVisible` | boolean |
| `createdAt` | string |
| `updatedAt` | string |

`productReviews[]` / `items[].review`:

| Field | Type |
|-------|------|
| `id` | integer |
| `productId` | integer |
| `rating` | integer (`1`–`5`) |
| `comment` | string \| null |
| `isVisible` | boolean |
| `product` | `{ id, name, slug }` |
| `createdAt` | string |
| `updatedAt` | string |

See [reviews.md](./reviews.md) for create/update APIs. Reviews appear only after the customer submits them (typically once the order is `DELIVERED`).

### Address ref fields (`shippingAddressRef` / `billingAddressRef`)

| Field | Type |
|-------|------|
| `id` | integer |
| `type` | `SHIPPING` \| `BILLING` |
| `name` | string |
| `email` | string \| null |
| `phone` | string |
| `line1` | string |
| `line2` | string \| null |
| `city` | string |
| `state` | string |
| `zipCode` | string |
| `country` | string |
| `gstin` | string \| null |
| `isDefault` | boolean |

### Invoice summaries (embedded on order detail)

| Field | Description |
|-------|-------------|
| `performa` | Performa invoice summary (`PF-…`) after payment confirm |
| `tax` | Tax invoice summary after delivery |
| `invoice` | Convenience field: `performa` if present, otherwise `tax` |

Each summary includes:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Invoice ID |
| `invoiceType` | string \| null | `PERFORMA` or `TAX` |
| `invoiceNumber` | string | e.g. `PF-20260710-0001` or `2026-27-11` |
| `issuedAt` | string | ISO timestamp |
| `totalAmount` | string | Invoice total |
| `pdfUrl` | string \| null | Public PDF URL when uploaded |

For full JSON (line items, billing name), use `GET /orders/:id/invoice`.

### Staff-only fields

Staff `GET /orders/:id` includes everything above plus:

| Field | Description |
|-------|-------------|
| `payment.gatewayPayload` | Raw Razorpay link/webhook payload (JSON) |

---

## Frontend integration notes

### localStorage cart shape (guest / legacy checkout)

```json
[
  { "productId": 1, "quantity": 2, "name": "Oak Table", "price": "24999.99" }
]
```

Only `productId` and `quantity` are sent to the API. Name and price in localStorage are for display only.

### Backend cart API (logged-in customers)

Full reference: [cart.md](./cart.md).

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/cart` | Cart lines + `subtotalAmount` (live product prices) |
| `POST` | `/api/v1/cart/items` | Body `{ productId, quantity }` — upsert line |
| `PATCH` | `/api/v1/cart/items/:productId` | Body `{ quantity }` |
| `DELETE` | `/api/v1/cart/items/:productId` | Remove line |

Checkout with saved cart:

```json
{
  "useCart": true,
  "shippingAddressId": 1,
  "billingAddressId": 2,
  "couponCode": "SAVE500"
}
```

When `useCart` is `true`, `items` in the body are ignored. The cart is cleared only after payment succeeds (order moves to `CONFIRMED`). Coupon codes are applied only at checkout (not stored on the cart).

### Minimal checkout sequence

```javascript
// 1. Send OTP then verify
await sendOtp(phone);
const { accessToken } = await verifyOtp(phone, otp);

// 2. Read cart from localStorage
const cart = JSON.parse(localStorage.getItem('cart') || '[]');

// 3. Checkout
const response = await fetch('/api/v1/orders', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    items: cart.map(({ productId, quantity }) => ({ productId, quantity })),
    shippingAddressId: selectedShippingId,
    billingAddressId: selectedBillingId, // optional
  }),
});
const { data: order } = await response.json();

// 4. Redirect customer to Razorpay payment link
window.location.href = order.payment.paymentLinkUrl;

// 5. Poll until payment completes (optional return page)
const poll = setInterval(async () => {
  const res = await fetch(`/api/v1/orders/${order.id}/tracking`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const { data } = await res.json();
  if (data.currentStatus !== 'PENDING') {
    clearInterval(poll);
    // CONFIRMED → success page; PAYMENT_FAILED → failure page
  }
}, 3000);

// 6. Clear cart after successful checkout response (before redirect)
localStorage.removeItem('cart');
```

See [payments.md](./payments.md) for webhook behaviour, `amountPaise` / `keyId` fields, and iframe limitations.
