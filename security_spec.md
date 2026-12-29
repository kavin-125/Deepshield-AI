# DeepShield AI Firestore Security Specification

## 1. Data Invariants
- Every `/users/{userId}` document is strictly owned by `request.auth.uid == userId`. No cross-user read, list, create, update, or delete is permitted.
- Every `/analyses/{analysisId}` document belongs to an immutable `userId == request.auth.uid`. `createdAt` must equal `request.time`.
- Every `/analysis_results/{analysisId}` document must reference an existing `/analyses/{analysisId}` document owned by the same `request.auth.uid`.
- No base64 blobs, raw images, or videos may be stored in Firestore; strings and arrays have strict upper bounds (`frameScores.size() <= 32`).
- List queries on `/analyses` and `/analysis_results` must explicitly enforce `resource.data.userId == request.auth.uid`.
- All write operations require `request.auth.token.email_verified == true`.

## 2. Adversarial "Dirty Dozen" Payloads
1. Unauthenticated read on `/users/{uid}` -> `PERMISSION_DENIED`
2. Cross-user read on `/users/{otherUid}` (PII leak attempt) -> `PERMISSION_DENIED`
3. User profile create with unverified email token -> `PERMISSION_DENIED`
4. User profile create with shadow field `{ isAdmin: true }` -> `PERMISSION_DENIED`
5. User profile update attempting to mutate immutable `uid` or `createdAt` -> `PERMISSION_DENIED`
6. Analysis create with forged `userId` belonging to another user -> `PERMISSION_DENIED`
7. Analysis create with poisoned 1.5KB document ID containing spaces/symbols -> `PERMISSION_DENIED`
8. Analysis create with client-forged past `createdAt` timestamp -> `PERMISSION_DENIED`
9. Analysis create with invalid `prediction: "UNKNOWN"` enum -> `PERMISSION_DENIED`
10. Analysis update attempt (terminal immutable record) -> `PERMISSION_DENIED`
11. Unbounded `allow list` query without `where('userId', '==', uid)` -> `PERMISSION_DENIED`
12. `analysis_results` create with missing parent `/analyses/{id}` or oversized `frameScores` array (`> 32` items) -> `PERMISSION_DENIED`
