# Module 3 --- Quality Assurance & Manufacturing

## FarmsGo: Blockchain-Based Botanical Traceability System for Ayurvedic Herbs

## 1. Project Context and Existing Implementation

I have completed: - **Module 1:** User and Herb Collection Management. -
**Module 2:** Supply Chain Tracking, Collection Centers, Laboratories,
Blockchain-Based Ownership Transfers, Collection Records, Laboratory
Testing, Ownership History, and Blockchain Verification.

Implement **Module 3: Quality Assurance & Manufacturing** by extending
the existing project.

### Mandatory instructions

1.  Inspect the existing architecture, folders, Firebase schema,
    authentication, dashboards, smart contracts, and blockchain
    integration before editing.
2.  Reuse existing Firebase Authentication, Firebase database, Ethereum
    Sepolia contract, and blockchain service wherever possible.
3.  Preserve all working functionality in Modules 1 and 2.
4.  Do not rebuild the project, replace existing pages, or redesign the
    whole application unnecessarily.
5.  Do not duplicate features that already work.
6.  Integrate Module 3 into the existing navigation and design system.
7.  Do not assume the frontend framework or database structure; inspect
    the actual codebase first.
8.  Present a concise implementation plan before making changes.

## 2. Objective

Implement a complete quality assurance and manufacturing workflow, from
laboratory-verified raw materials to traceable manufactured Ayurvedic
products.

Include: - Laboratory result verification. - Raw-material quality
approval or rejection. - Quality inspections. - Manufacturing batch
registration. - Raw-material consumption and quantity tracking. -
Processing/manufacturing records. - Finished-product batch creation. -
Parent-child batch traceability. - Quality certificates and reports. -
Blockchain-backed audit trails and record verification. - Batch status
management.

Use real Firebase data and real confirmed blockchain transactions. Never
fabricate transaction hashes, block numbers, verification results, or
status.

## 3. Dynamic Users and Roles

The application must support any number of registered users. Never
hard-code people, organizations, user IDs, wallet addresses, or
relationships.

Existing roles include Farmer, Collection Center, and Laboratory. Add or
support: - **Manufacturer** - **Quality Assurance Officer** (optional,
depending on the existing role system)

Extend existing role management instead of creating a duplicate.

### Manufacturer permissions

Manufacturers can: - View eligible raw-material batches. - Review
laboratory reports and quality status. - Receive raw materials using the
existing ownership-transfer workflow. - Accept ownership of eligible
batches. - Register manufacturing batches. - Record processing details
and raw-material quantities consumed. - Create finished-product
records. - Submit records for quality review. - View manufacturing
history and verify blockchain records.

### Quality Assurance Officer permissions

If implemented, this role can: - Review laboratory results and
raw-material inspections. - Approve/reject batches according to
configured criteria. - Review manufacturing records and record
findings. - Approve/reject finished-product batches. - Issue quality
approval records and view audit trails.

If a separate quality role is not needed, use an appropriately
authorized existing administrator or quality role. Never allow
manufacturers to approve their own records where independent approval is
required.

Firebase Authentication identifies users; Firebase roles and security
rules control application access. Blockchain ownership and wallet
authorization remain enforced by the smart contract.

## 4. Continue from Module 2

Existing flow: Farmer creates an Ashwagandha batch → Collection Center
accepts ownership and records collection information → Laboratory
accepts ownership, tests the batch, and records results.

Module 3 continues after laboratory testing. Once the raw material
passes the configured checks and required quality approval, an eligible
manufacturer can receive it and use it for manufacturing.

Keval, Ramesh and Shruti are illustrative names only. Load users,
organizations, batches, laboratories, manufacturers, and quality
officers dynamically.

## 5. Laboratory Result Verification

Create raw-material quality review sections in relevant dashboards.
Display: - Batch ID and herb name. - Original farmer/source and
collection center. - Current owner. - Laboratory name and test date. -
Collection and available quantities, where tracked. - Test parameters,
results, and laboratory notes. - Laboratory record hash and blockchain
transaction reference. - Current quality status.

Load actual Firebase data and verify associated blockchain hashes where
available.

Possible statuses: - Awaiting Laboratory Testing - Testing Completed -
Pending Quality Review - Approved - Rejected - On Hold

A report's existence alone does not mean a batch is approved. Do not
invent test results or declare an untested batch safe.

## 6. Quality Assurance Inspection

Create an inspection form with: - Batch ID and herb name. - Inspection
date and authenticated inspector. - Moisture, purity, active compound
measurements, and contamination results where applicable. - Foreign
matter, visual condition, and packaging observations. - Quantity
inspected. - Notes and supporting document references. - Decision and
rejection reason, if applicable.

Support configurable parameters because herbs/products differ. Do not
hard-code universal medicinal-herb pass/fail thresholds. Record the
criteria used.

Possible decisions: Approve, Reject, Request Retesting, Place on Hold.

Link every inspection to its batch and authenticated inspector. Store
full details in Firebase, calculate a deterministic cryptographic hash,
and anchor it to the blockchain through the existing integration. Show
transaction details only after confirmation. If the blockchain
transaction fails, do not label the record blockchain-verified.

## 7. Manufacturer Dashboard

Create a Manufacturer Dashboard using the existing UI components, theme,
typography, responsive layout, and navigation.

Overview cards (all values from real data): - Eligible Raw-Material
Batches - Pending Incoming Transfers - Approved Raw Materials -
Manufacturing Batches - Products Pending Quality Review - Approved
Finished Products

Sections: - Incoming Raw Materials - Approved Raw Materials -
Manufacturing Batches - Processing in Progress - Finished Products -
Quality Review - Blockchain Verification

Provide loading, empty, success, and error states. Do not use hard-coded
production counts.

## 8. Raw-Material Eligibility

Show raw-material batches dynamically. A batch is eligible for
manufacturing only when: - It exists on the blockchain. - Its ownership
matches the blockchain. - Required laboratory records are available. -
Required quality checks have passed. - It is not rejected or on hold. -
Sufficient quantity is available. - Any required ownership transfer has
been accepted.

Explain ineligible status, e.g. "Manufacturing unavailable: quality
approval is pending." Do not rely only on frontend checks. Enforce
permissions and critical restrictions using trusted backend logic and,
where appropriate, the smart contract.

## 9. Transfer Ownership to Manufacturer

Integrate manufacturers into the existing Module 2 transfer and
acceptance workflow.

1.  Sender selects an eligible registered manufacturer.
2.  Application checks sender role and actual ownership.
3.  Sender signs the transfer using MetaMask.
4.  Contract records the pending transfer.
5.  Manufacturer sees the incoming batch.
6.  Manufacturer accepts using MetaMask.
7.  Contract updates ownership.
8.  UI displays the confirmed transaction and updated history.

Do not create a separate fake ownership mechanism or change Firebase
ownership as a substitute for a blockchain transaction. If the contract
restricts recipient roles, inspect it and make the smallest safe
extension. Do not redeploy silently.

## 10. Manufacturing Batch Registration

Allow an authorized manufacturer to register a manufacturing batch using
eligible raw materials.

Fields: - Manufacturing Batch ID. - Finished Product Name, category, and
description. - Manufacturing organization, date, and location. -
Manufacturing process. - Batch size and unit. - Input raw-material batch
IDs and quantities consumed. - Expected yield, actual yield, waste/loss
quantity. - Operator/responsible person. - Notes and supporting document
references.

Generate unique IDs using the project's existing mechanism. One
manufacturing batch may consume multiple raw-material batches. Preserve
every input-to-output relationship.

## 11. Raw-Material Consumption and Quantity Tracking

Prevent duplicate consumption and consumption beyond available quantity.

Example: if 500 kg is available and 300 kg is used, the remaining
quantity is 200 kg. Reject another 250 kg consumption attempt.

Requirements: - Validate quantities and consistent units. - Prevent
negative quantities and overconsumption. - Maintain an append-only
history of quantity movements. - Record input batch IDs, quantities
consumed, losses, and yields. - Prevent race conditions and concurrent
overconsumption.

Do not rely only on client-side validation. Use secure backend
transactions or trusted server-side logic to keep Firebase quantities
consistent. Anchor relevant movement proofs on-chain where appropriate.
Blockchain ownership alone does not prove physical quantity.

## 12. Manufacturing Process Records

Support configurable stages, such as: - Raw-Material Receipt -
Cleaning - Sorting - Drying - Grinding/Powdering - Extraction -
Blending - Formulation - Packaging - Final Inspection

These are examples, not mandatory steps for every product.

Each stage supports: - Step name and sequence. - Start and completion
date/time. - Responsible user. - Input/output quantity. -
Equipment/process details where relevant. - Observations and
deviations. - Supporting document references. - Completion status.

Never automatically claim that a step occurred. Mark it completed only
after an authorized user submits the record. Store details in Firebase
and anchor deterministic hashes using the existing blockchain service.

## 13. Finished-Product Batch Creation

After manufacturing, create a finished-product batch linked to
manufacturing records and source raw-material batches.

Include: - Finished-Product Batch ID. - Product name and category. -
Manufacturing Batch ID. - Source raw-material batch IDs and input
quantities. - Actual production quantity. - Manufacturing date. -
Optional packaging and expiry dates. - Manufacturer and current owner. -
Quality status. - Manufacturing record hash. - Blockchain transaction
references.

Do not break traceability to the original agricultural batch. Support
backward tracing from a finished product to source material and forward
tracing from raw material to all manufacturing batches that consumed it.

## 14. Parent-Child Batch Traceability

Support one-to-many and many-to-one relationships.

Example:

``` text
Original Raw-Material Batch
        ↓
Manufacturing Batch A
        ↓
Finished Product Batch A1
```

A raw-material batch may be split across multiple manufacturing batches;
multiple raw-material batches may be combined into one manufacturing
batch. Preserve all relationships.

Never overwrite the original raw-material record. Create new linked
manufacturing and finished-product records.

Display: - Original farmer. - Collection center history. - Laboratory
history. - Quality inspections. - Raw-material transfers. -
Manufacturing organization. - Raw materials consumed. - Manufacturing
steps. - Finished-product batches. - Quality approval history.

Build the timeline from actual Firebase records and blockchain events,
not static examples.

## 15. Finished-Product Quality Assurance

After manufacturing, send the finished-product batch into quality
review. Authorized quality personnel should review: - Product
identity. - Manufacturing record completeness. - Input raw-material
quality. - Ingredient and quantity records. - Manufacturing process
records. - Finished-product test results. - Packaging information. -
Supporting documents. - Deviations and corrective actions.

Use configurable product-specific quality parameters.

Possible outcomes: Pending Review, Approved, Rejected, On Hold,
Retesting Required.

Manufacturing completion must not automatically mean quality approval.
If approval is mandatory, prevent release/distribution until approval.
Do not implement all of Module 4 prematurely; prepare compatible
statuses and data structures only.

## 16. Blockchain Integration

Continue using the existing Ethereum Sepolia smart contract and
blockchain service from Module 2. Reuse: - MetaMask - ethers.js -
Existing ABI and contract address - Transaction handling - Explorer
links - Event handling - Firebase-to-blockchain verification

Store detailed records in Firebase. Calculate deterministic hashes of
canonical records for important quality and manufacturing events.

Where supported by the existing contract, record: - Batch ID and
manufacturing batch ID. - Record type and record hash. - Responsible
wallet. - Timestamp and transaction reference.

Suggested record types: - `RAW_MATERIAL_QUALITY` -
`QUALITY_INSPECTION` - `MANUFACTURING_CREATED` - `MANUFACTURING_STEP` -
`RAW_MATERIAL_CONSUMPTION` - `FINISHED_PRODUCT_CREATED` -
`FINISHED_PRODUCT_QUALITY`

Inspect the actual contract before assuming functions/events exist.
Reuse existing hash functions if compatible.

If the contract cannot represent required information, determine whether
a backward-compatible extension or new deployment is necessary.
Explain: - Why it is needed. - Which existing functions remain
compatible. - How the ABI and contract address will be configured. - How
Module 2 will be preserved. - Required tests before switching the
frontend.

Never silently replace the deployed contract.

## 17. Blockchain Events and Audit Trail

Where supported, record events for: - Quality Inspection Recorded. -
Quality Status Updated. - Manufacturing Batch Created. - Manufacturing
Step Recorded. - Raw-Material Consumption Recorded. - Finished-Product
Batch Created. - Finished-Product Quality Updated.

Use actual IDs, wallet addresses, hashes, and transaction data. Never
fabricate confirmations, timestamps, block numbers, or transaction
hashes.

Display statuses: - Awaiting Wallet Confirmation - Transaction
Submitted - Awaiting Blockchain Confirmation - Confirmed - Failed

After confirmation, show the actual transaction hash and working Sepolia
Explorer link.

## 18. Data Integrity and Verification

For each important record: 1. Save details in Firebase. 2. Normalize to
deterministic canonical data. 3. Calculate a cryptographic hash. 4.
Submit the hash to the smart contract. 5. Wait for confirmation. 6. Save
transaction and verification metadata in Firebase. 7. Display
verification status.

If blockchain submission fails, state that the Firebase record was saved
but its blockchain proof is unconfirmed. Provide safe
retry/reconciliation so users do not create duplicate manufacturing or
consumption records.

Recalculate stored-record hashes during verification and compare them
with the on-chain hash.

If equal, show: **"Record Verified --- Hash Matches Blockchain."**

If different, show: **"Verification Failed --- Stored Data Does Not
Match the Blockchain Proof."**

Use consistent canonical serialization. Do not hash arbitrary JSON
strings whose key ordering or serialization may vary.

## 19. Firebase Data Structure

Inspect the existing database first. Reuse existing collections and
naming conventions. The following is only a suggested logical structure:

``` text
users/{userId}
herbBatches/{batchId}
qualityInspections/{inspectionId}
manufacturingBatches/{manufacturingBatchId}
manufacturingSteps/{stepId}
materialConsumption/{consumptionId}
finishedProductBatches/{finishedProductBatchId}
qualityApprovals/{approvalId}
blockchainRecords/{recordId}
```

New records should include relevant metadata: - Created by and
timestamp. - Updated timestamp, where applicable. - Related batch IDs. -
Organization ID, if supported. - Record status. - Blockchain
verification status. - Blockchain transaction hash, when applicable.

Never store private keys, seed phrases, or recovery phrases.

## 20. Security and Authorization

Use Firebase Authentication, existing roles, appropriate Firebase
Security Rules, and trusted backend validation where needed.

Never trust role, wallet address, quantity, ownership, or approval
status supplied only by the browser.

Prevent users from: - Modifying other organizations' records without
permission. - Approving their own records where independent approval is
required. - Consuming more material than available. - Modifying
previously confirmed blockchain records. - Changing a finished product's
source batch. - Faking blockchain verification. - Bypassing mandatory
quality checks. - Submitting transactions using another user's identity.

Use immutable history or append-only audit records. Corrections should
create a correction/superseding entry instead of silently erasing
history. Never store private keys in frontend code or Firebase.

## 21. User Interface

Follow the existing FarmsGo UI; do not redesign Modules 1 and 2.

Suggested manufacturer navigation: - Dashboard - Raw Materials -
Manufacturing Batches - Processing Records - Finished Products - Quality
Assurance - Traceability - Blockchain Verification

Suggested quality officer navigation: - Dashboard - Raw-Material
Inspections - Quality Reviews - Manufacturing Reviews - Finished-Product
Approvals - Audit Trail - Blockchain Verification

Use dynamic data, loading indicators, validation, confirmations, and
error handling. Add search/filtering by batch ID, product, manufacturer,
quality status, manufacturing date, and verification status. Ensure
desktop and mobile support. Reuse existing components.

## 22. End-to-End Demonstration

The application must support this flow dynamically:

1.  Farmer creates an Ashwagandha batch.
2.  Collection center accepts ownership and records collection.
3.  Laboratory accepts ownership and records test results.
4.  Authorized reviewer checks quality where required.
5.  Eligible manufacturer is selected.
6.  Manufacturer receives and accepts ownership using the existing
    blockchain workflow.
7.  Manufacturer reviews laboratory and quality records.
8.  Manufacturer creates a manufacturing batch.
9.  Manufacturer selects one or more raw-material batches.
10. Manufacturer records quantities consumed.
11. Manufacturer records applicable manufacturing stages.
12. System calculates remaining raw-material quantities.
13. Manufacturer creates the finished-product batch.
14. Finished product enters quality review.
15. Authorized quality officer records the decision.
16. Important manufacturing and quality records are hashed and anchored
    on-chain.
17. Application displays raw-material-to-finished-product traceability.
18. Users can verify hashes and open confirmed transactions in Sepolia
    Explorer.

All names are examples. The workflow must work for any eligible
registered users and organizations.

## 23. Acceptance Criteria

-   [ ] Modules 1 and 2 continue working.
-   [ ] Manufacturer role and dashboard are integrated.
-   [ ] Independent quality approval is implemented where required.
-   [ ] Users and organizations are dynamically loaded.
-   [ ] Laboratory records can be reviewed.
-   [ ] Quality inspections can be created and reviewed.
-   [ ] Ineligible raw materials cannot be used.
-   [ ] Manufacturers receive material through the existing ownership
    workflow.
-   [ ] Manufacturing batches can be registered.
-   [ ] Multiple raw-material batches can be linked to a manufacturing
    batch.
-   [ ] Consumption is validated and quantities remain consistent.
-   [ ] Manufacturing stages can be recorded.
-   [ ] Finished-product batches can be created.
-   [ ] Parent-child relationships are preserved.
-   [ ] Finished-product quality review is supported.
-   [ ] Detailed records are stored in Firebase.
-   [ ] Important records have deterministic hashes.
-   [ ] Blockchain proofs use actual confirmed transactions.
-   [ ] Verification detects modified data.
-   [ ] Ownership remains controlled by the smart contract.
-   [ ] Roles and permissions are enforced.
-   [ ] No names or organizations are hard-coded.
-   [ ] No fake blockchain records are displayed.
-   [ ] Transaction and partial failures are handled safely.
-   [ ] Important actions have an audit trail.
-   [ ] Arbitrary eligible users and batch IDs work.
-   [ ] Existing Module 2 integration is preserved or safely extended.

## 24. Implementation Instructions

Work directly on the existing codebase.

### Before implementation

1.  Inspect the project.
2.  Identify Firebase schema and role system.
3.  Inspect the deployed contract and deployment configuration.
4.  Identify how Module 2 saves and verifies laboratory records.
5.  Identify the ownership-transfer mechanism.
6.  Present a concise implementation plan.

### Implement in stages

1.  Database and role integration.
2.  Manufacturer dashboard.
3.  Raw-material eligibility and quality review.
4.  Manufacturing batch creation.
5.  Quantity tracking and consumption.
6.  Manufacturing process records.
7.  Finished-product batch creation.
8.  Quality approval.
9.  Blockchain hashing and verification.
10. Traceability timeline.
11. Security rules and authorization.
12. Tests and regression checks.

Run available tests and build checks, and fix errors introduced by the
implementation. Do not claim that a transaction, deployment, or test
succeeded unless it actually did.

### At completion, provide

-   Summary of implemented features.
-   Files created or modified.
-   Firebase schema changes.
-   Smart contract changes, if any.
-   Deployment steps, if required.
-   Environment variables required.
-   Testing results.
-   Remaining manual configuration steps.

## Final Principle

Module 3 must connect verified agricultural raw material from Module 2
to a traceable manufacturing process, preserving its source, quality
history, ownership, material consumption, finished-product genealogy,
and verifiable blockchain audit trail.

**Important:** Do not deploy a new smart contract automatically. First
inspect the Module 2 contract. If it supports the required record hashes
and events, reuse it. Otherwise, explain the smallest safe extension
needed before changing it.
