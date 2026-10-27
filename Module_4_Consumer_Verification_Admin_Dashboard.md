# FarmsGo — Module 4: Consumer Verification & Admin Dashboard

## Implementation prompt for the existing project

You are extending **FarmsGo**, an existing Blockchain-Based Botanical Traceability System for Ayurvedic Herbs. Implement Module 4 without breaking Modules 1–3.

## 1. Inspect before editing
First inspect the current codebase, routes, UI system, Firebase Authentication/Firestore/Storage/security rules, backend or Cloud Functions, existing roles, and the real blockchain network, deployed contract, ABI, ethers.js services, events, transaction confirmation, and explorer links. Understand Modules 1–3: herb collection, ownership transfers, lab testing, quality approvals, manufacturing batches, material consumption, finished-product batches, and batch genealogy.

Reuse existing components, schema, naming, services, contract integration, and visual design. Do not rebuild the application, duplicate features, invent contract methods, or assume a field/collection exists before inspecting the project.

## 2. Module goals
Build two connected areas:
1. **Consumer Verification Portal:** a public, mobile-first page opened by scanning a QR code or entering a verification code.
2. **Admin Dashboard:** protected oversight for users, roles, traceability records, quality status, QR lifecycle, system activity, investigations, and blockchain reconciliation.

## Part A — Consumer Verification Portal

### 3. QR codes and public verification codes
- For each eligible finished-product batch from Module 3, generate a unique, unguessable public verification code and QR code linking to its public verification page.
- Provide a human-readable code as a fallback. Allow authorized users to preview/download/print the QR label if consistent with the existing UI.
- Make code generation idempotent; reopening a batch must not create duplicates.
- Do not expose Firebase document IDs, private user IDs, contact information, storage paths, tokens, or secrets in the public URL.
- The QR should link to the verification page, not encode the entire product record. Consumers must not need an account or MetaMask.
- Do not imply a batch is approved when mandatory quality review is pending, rejected, or on hold.

### 4. Public product page
Show real, approved, publicly displayable data where available:
- Product name/category, finished-product batch/lot number, public verification code, manufacturer/brand, packaging details and product description.
- Manufacturing and expiry/best-before dates only when recorded and validated.
- Current quality/verification status: Verified record, Quality approved, Pending approval, Rejected, On hold/Recalled, Verification unavailable, Mismatch detected, or Not anchored.
- Source herb(s), botanical names, origin at an appropriate privacy-safe level, and source batch references.
- Traceability timeline from collection through transfers, lab testing, quality approval, manufacturing, finished-product review, and packaging where those records exist.
- Laboratory summary, test dates/status, and report links only when explicitly approved for public access.
- Manufacturing lineage, parent/child batch relationships, and consumed quantities where useful and safe.
- Blockchain network, transaction hash, block number/timestamp, and explorer link only where supported by actual transaction data.
- Clearly distinguish database-backed information from records cryptographically anchored or verified on-chain.

Never invent missing values. Omit them or show “Not provided.” Do not expose private farmer details, personal addresses, internal notes, credentials, or unrestricted Firestore documents.

### 5. Timeline and genealogy
- Build the timeline from actual Module 1–3 records, in chronological order; no hard-coded demo steps.
- Support one-to-many and many-to-one lineage relationships supported by the existing manufacturing model.
- Display event date, responsible organization/role, status, and transaction evidence when available.
- Preserve corrections as new auditable events rather than silently rewriting history.
- Explain that blockchain alone does not prove physical quality, physical quantity, the truth of human-entered data, or that the package in hand is genuine. QR history is evidence of recorded traceability, not a guarantee of medical effectiveness or regulatory certification.

### 6. Verification and tamper detection
Implement a real verification service:
- Resolve public code to the correct finished-product batch.
- Check existence, consistency, lineage, and relevant status.
- Recompute canonical record hashes using the same deterministic serialization/hash scheme as Modules 1–3.
- Compare hashes with stored references and on-chain anchors where supported.
- Verify transaction receipts/events or contract state where possible.
- Return accurate statuses: **Verified**, **Partially verified**, **Mismatch detected**, **Unavailable**, or **Not anchored**.
- An RPC outage is not proof of tampering. Do not claim full on-chain verification if only some records are anchored. Do not show a blockchain verification badge just because a Firebase document exists.
- Inspect actual contract capabilities first. If a required query/event is missing, explain the smallest backward-compatible contract/backend change needed; do not invent methods or automatically deploy a replacement contract.
- Handle malformed, missing, revoked, replaced, or invalid codes safely. Keep public status fresh enough to reflect new holds/rejections.

### 7. Public security
- Use a public-data allowlist/projection, not public reads of complete Firestore documents.
- Use a narrowly scoped public read model or secure backend endpoint where feasible.
- Do not expose private profiles, emails, phone numbers, auth claims, private notes, internal review comments, or private storage links.
- Do not make all Firestore collections public. Validate and rate-limit requests where supported.
- Avoid exposing precise farm coordinates or personal addresses unless explicitly authorized and safe.
- If a QR code is revoked/replaced, show the explicit status and preserve the audit trail.

## Part B — Admin Dashboard

### 8. Admin authorization
- Only authorized administrators can access admin routes and data.
- Enforce authorization through trusted Firebase rules and/or server-side checks; hiding a frontend button is not security.
- Do not let users assign themselves admin by editing a client-controlled profile field.
- Reuse existing roles. If an admin role is absent, introduce it with a documented secure bootstrap process.
- Do not hard-code a personal email as the only admin.
- Keep farmer, collector, lab, manufacturer, QA reviewer, and admin permissions distinct.
- Preserve existing dashboards and workflows. Never store or expose passwords or seed phrases.

### 9. Admin overview
Create data-driven summary cards/charts for metrics that can actually be computed:
- Registered users and users by role/status.
- Source herb batches and transfers.
- Lab tests and quality approvals by status.
- Manufacturing and finished-product batches.
- QR/verification codes active, revoked, or invalid.
- Records anchored/not anchored, failed verification checks, and blockchain operations pending/failed/retried.
- Recent critical activity and exceptions.

Use real queries/aggregations. No fake counts, placeholder percentages, or static charts presented as real. Include loading, empty, permission-denied, and error states.

### 10. User and role management
Allow authorized admins to:
- Search/filter users by role, organization, status, and registration date when those fields exist.
- View relevant profile/organization data without credentials or unnecessary private information.
- Assign/change roles through a trusted, auditable process.
- Suspend/reactivate accounts where supported by the current architecture.
- View role-change history, actor, timestamp, and reason.
- Confirm privileged actions and prevent accidental removal of the last active administrator.
- Do not claim that changing a Firestore profile automatically disables Firebase Authentication. Implement a real supported backend action or document the manual step.

### 11. Traceability oversight
Allow admins to search/filter by public code, product, finished/source batch ID, organization, quality status, or transaction hash. Show lineage, timeline, record hashes, blockchain status, and failed checks.

Flag missing approvals, incomplete lineage, duplicate public codes, quantity inconsistencies, and failed anchoring. Support a reason-required, permission-checked workflow to place a record on hold or under investigation, and authorized release with a recorded reason.

Do not silently alter quality results, quantities, ownership history, or original events. Corrections must append a correction/reversal record linked to the original, preserve old values/timestamps, record actor/reason, and safely update the current projection. Admins must not bypass QA or automatically mark a product approved.

### 12. Audit log
Create/extend an append-only or tamper-evident audit history for:
- Role/account status changes.
- Quality approval, rejection, hold/release.
- QR creation, replacement, revocation, and public-visibility changes.
- Corrections, investigations, and admin actions.
- Blockchain submission, confirmation, failure, retry, and reconciliation.

Capture action type, actor/role, target entity, trusted timestamp where possible, reason/metadata, safe before/after summary, and related transaction/request ID. Never log secrets or unnecessary personal data. Ordinary admins must not silently erase logs. If infrastructure cannot guarantee immutability, document that limitation and restrict writes to trusted backend code.

### 13. Blockchain monitoring and reconciliation
Reuse the existing configured network and contract:
- Show pending, confirmed, failed, and not-submitted states with correct explorer links.
- Identify records whose expected transaction is missing or failed.
- Support safe retry/reconciliation where possible and prevent duplicate submissions after timeout/retry.
- Only mark a transaction confirmed after the configured receipt/confirmation criteria are met.
- Never store private keys/seed phrases in frontend code, Firestore, browser-exposed environment variables, logs, or source control.
- Do not automatically deploy a replacement contract. Inspect real contract methods/events first. If enumeration is unavailable, use a supported event-indexing/backend approach or document the minimum change required.

## Part C — Data, UI, and engineering

### 14. Data model
Inspect and reuse the current schema; do not create duplicate collections unnecessarily. Potential entities, only if missing, include `publicProductVerifications`, `adminAuditLogs`, `adminInvestigations`, and a blockchain reconciliation status/job record.

A public projection may contain public code, finished-batch reference, approved display fields, quality/hold/recall status, public lineage references, verification status/last-check time, QR status, and schema version. Keep protected source records private. Define a synchronization strategy so new holds/rejections are reflected promptly. Use validated schemas and server timestamps where possible.

### 15. Holds, recalls, and product-safety wording
- Support on-hold/recalled status where existing lifecycle supports it or where a small extension is needed.
- Update public status promptly and preserve an audit trail.
- Do not invent AYUSH/FSSAI/other approvals or use certification logos without real authorized data.
- Do not call a product “safe,” “authentic,” or “certified” just because a blockchain transaction succeeded.
- Distinguish traceability verification from medical efficacy and regulatory certification.

### 16. UI/UX
- Follow existing FarmsGo colors, typography, components, navigation, and layout.
- Keep consumer verification mobile-first, fast, accessible, and clear.
- Use status text and icons, not color alone.
- Include loading/empty/invalid-code/network-unavailable/permission-error states and retry actions.
- Use accessible forms, semantic headings, keyboard navigation, responsive tables/cards, pagination, and confirmation dialogs.
- Avoid unnecessary redesigns, decorative clutter, placeholder buttons, fake charts, static timelines, or dummy transactions.

### 17. Testing
Add/update tests for:
- Valid, invalid, malformed, revoked, and missing verification codes.
- Pending, approved, rejected, on-hold, and recalled batches.
- Timeline ordering and parent-child genealogy.
- Hash match/mismatch, partial anchoring, and RPC unavailability.
- Public data leakage prevention.
- Unauthorized admin access and protected actions.
- Role changes, audit records, last-admin safeguard.
- Hold/release and correction workflows with required reasons.
- Idempotent QR creation.
- Blockchain timeout/retry/reconciliation without duplicate transactions.
- Firestore rules/backend authorization.
- Regression of Modules 1–3: authentication, collection, transfers, lab testing, QA, manufacturing, quantity tracking, and genealogy.

Run available tests, lint, type checks, and build. Fix new failures and report pre-existing failures separately.

## 18. Implementation sequence
1. Audit codebase, routes, schemas, services, roles, and contract capabilities.
2. Identify existing partial Module 4 functionality.
3. Plan the smallest compatible implementation.
4. Implement public verification data flow and page.
5. Add QR/code creation and lifecycle.
6. Add accurate verification and blockchain status checks.
7. Add protected admin dashboard, metrics, and role/user management.
8. Add traceability oversight, audit history, holds/recalls, and reconciliation where supported.
9. Update security rules, backend authorization, indexes, and configuration.
10. Run tests and regression checks for Modules 1–3.
11. Provide setup/deployment instructions and a completion report.

## 19. Constraints
- Do not rebuild the app or break Modules 1–3.
- Do not replace Firebase/blockchain integration without a clear technical reason.
- Do not hard-code users, organizations, batches, transaction hashes, metrics, or verification results.
- Never fake transactions or treat Firebase records as on-chain proof.
- Never expose sensitive data or rely on client-only admin checks.
- Never silently overwrite traceability, lab, manufacturing, or audit history.
- Do not claim blockchain proves physical contents or medical effectiveness.
- Do not assume contract methods/events exist before inspecting the deployed contract and ABI.
- Keep blockchain usage compatible with the existing testnet/free-development setup unless explicitly approved.
- If a feature requires new contract code/deployment, paid infrastructure, backend services, or manual console configuration, explain why, preserve compatibility, and give exact steps.

## 20. Completion report
When finished, report:
1. Features implemented.
2. Routes/pages/components added or changed.
3. Existing Firebase collections reused and any new schema.
4. Security rules, backend functions, indexes, and config changes.
5. How QR generation and public verification work.
6. Exactly which records are checked on-chain and which remain database-backed.
7. Contract changes and whether redeployment is required.
8. Environment variables/deployment steps, without exposing secrets.
9. Test/build/lint and Modules 1–3 regression results.
10. Remaining manual steps, limitations, or features needing approval.

**Definition of done:** Consumers can scan or enter a real product verification code and view an accurate, privacy-safe traceability record based on Modules 1–3. Authorized administrators can oversee users, batches, quality status, QR lifecycle, blockchain reconciliation, and audit history through protected, tested workflows. No permission, transaction, record, or verification result is faked.
