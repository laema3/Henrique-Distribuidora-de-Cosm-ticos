# Security Specification — HD Distribuidora Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`match /{document=**} { allow read, write: if false; }`).
2. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **RBAC Integrity**: Non-admin users cannot self-assign `role: "admin"`, cannot modify their own `role`, and cannot write to `/admins`.
4. **PII Isolation**:
   - `/users/{userId}` (CNPJ, email, phone, CEP) is readable/writable strictly by `userId == request.auth.uid` or `isAdmin()`.
   - `/sellers/{sellerId}/private/contact` (rep email/phone) is isolated via Split Collection and restricted strictly to `isAdmin()`.
5. **Order Ownership & Lifecycle**:
   - Resellers can create orders only with `resellerUid == request.auth.uid`, `status == "aguardando_aprovacao"`, `erpSynced == false`, and `createdAt == request.time`.
   - Resellers can only `list` orders where `resource.data.resellerUid == request.auth.uid`.
   - Terminal states (`entregue`, `cancelado`) lock orders from reseller updates; resellers can only cancel while `aguardando_aprovacao`.
6. **ERP Protection**: `/erp_configs` and `/erp_sync_logs` are strictly admin-only. Sync logs are append-only (no client updates).
7. **ID & Boundary Hardening**: Every single-document operation validates `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) and enforces explicit `.size()` checks on every string and array (`items.size() >= 1 && items.size() <= 50`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on User Create**: Reseller creates `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Role Mutation on User Update**: Reseller updates `/users/{uid}` changing `role` from `"reseller"` to `"admin"`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection (Ghost Field)**: Reseller creates `/orders/{id}` with extra field `isApprovedBypass: true`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated reseller B attempts `get` on `/users/{resellerA}`. Expected: `PERMISSION_DENIED`.
5. **Seller Private PII Leak**: Reseller attempts `get` on `/sellers/{id}/private/contact`. Expected: `PERMISSION_DENIED`.
6. **Unverified Admin Email Spoof**: User with `email: "camillasites@gmail.com"` and `email_verified: false` attempts admin read on `/erp_configs/default`. Expected: `PERMISSION_DENIED`.
7. **Identity Spoofing on Order Create**: Reseller A creates `/orders/{id}` with `resellerUid: "victim_uid"`. Expected: `PERMISSION_DENIED`.
8. **Order Status Shortcutting**: Reseller creates `/orders/{id}` with `status: "faturado"` or `erpSynced: true`. Expected: `PERMISSION_DENIED`.
9. **Terminal State Violation**: Reseller attempts to update an order already in `status: "entregue"` back to `"cancelado"`. Expected: `PERMISSION_DENIED`.
10. **Value Poisoning on Update**: Reseller attempts to update `status` to a 500-char string or boolean. Expected: `PERMISSION_DENIED`.
11. **ID Poisoning**: Attacker creates `/orders/invalid$id!with*badchars` or a 200-char ID. Expected: `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: Reseller creates `/orders/{id}` with `createdAt` set to a past date instead of `request.time`. Expected: `PERMISSION_DENIED`.
