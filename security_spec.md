# Security Specification & Payload-First Verification

## Data Invariants
1. **Default Deny**: Any unmatched path is denied read and write.
2. **Admin Verification**: Administrative operations require `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped owner email (`pinkeshahirwal099@gmail.com`) or existence in `/admins/{uid}`.
3. **Catalog Visibility**: Unauthenticated customers can list/get only `products` with `active == true`. Hidden products are visible only to the verified admin.
4. **PII Isolation**: `/orders/{orderId}` contains customer name, phone, address, and UTR. Only the verified admin can `get`, `list`, `update`, or `delete` orders. Public customers can only `create` a valid order with `status == 'new'`.
5. **Order Tracking Separation**: `/order_tracking/{trackingId}` mirrors ONLY non-PII status fields keyed by `ORD-YYMMDD-XXXX_<phone>`. `allow list` is `false`. Exact `get` requires knowing both order number and 10-digit mobile number.
6. **Atomic Tracking Mirror**: Creating `/order_tracking/{trackingId}` verifies `existsAfter(/databases/$(database)/documents/orders/$(incoming().orderId))`.
7. **Constrained Checkout Stock Deduction**: Guest checkout transactions can only decrement `products.stock` (`0 <= newStock < oldStock`) and set `updatedAt == request.time`. They cannot edit price, images, title, category, active flag, or raise stock.
8. **Temporal Integrity**: `createdAt` on orders/tracking/products and `updatedAt` on mutations must equal `request.time`.
9. **Path Variable Hardening**: All single-document operations validate `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **List All Orders as Guest**: `GET /orders` without auth -> DENIED.
2. **Read Single Order as Non-Admin**: `GET /orders/ORD-261219-1001` as random signed-in user -> DENIED.
3. **Email Spoof Admin**: Token with `email: "pinkeshahirwal099@gmail.com"` and `email_verified: false` updating `/settings/main` -> DENIED.
4. **Shadow Field Injection on Order Create**: Valid order plus `"isVerified": true` -> DENIED (`hasOnly`).
5. **Pre-Confirmed Order Status**: Order create with `"status": "delivered"` -> DENIED.
6. **Fake Verified Online Payment**: Order create with `"paymentMethod": "online", "paymentStatus": "verified"` -> DENIED.
7. **Invalid Mobile Number**: Order create with `"phone": "12345"` -> DENIED (regex `^[6-9][0-9]{9}$`).
8. **Negative Order Total**: Order create with `"total": -500` -> DENIED.
9. **Client Timestamp Forgery**: Order create with `"createdAt": "2020-01-01T00:00:00Z"` -> DENIED (`request.time`).
10. **Price Tampering by Customer**: Product update changing `price` without admin -> DENIED.
11. **Stock Inflation by Customer**: Product update raising `stock` from `5` to `999` without admin -> DENIED.
12. **List Order Tracking Collection**: `GET /order_tracking` (collection query) -> DENIED (`allow list: if false`).
