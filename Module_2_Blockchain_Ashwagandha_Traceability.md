# Module 2 --- Dynamic Blockchain-Based Ashwagandha Traceability & Ownership

I have already completed Module 1 of my project. **Do not rebuild,
replace, or break Module 1.** Extend the existing project and implement
Module 2 using the existing authentication, Firebase database, UI, and
project architecture wherever possible.

The purpose of Module 2 is to implement a **real blockchain-backed chain
of custody and ownership system** for Ashwagandha.

------------------------------------------------------------------------

# 1. VERY IMPORTANT --- USERS MUST BE DYNAMIC

The users **Keval, Ramesh, and Shruti are ONLY EXAMPLE/DEMO USERS** used
to explain the workflow.

DO NOT hard-code:

-   Keval
-   Ramesh
-   Shruti
-   Ramesh and Sons
-   Shruti Co
-   Their user IDs
-   Their wallet addresses
-   Their relationships

anywhere in the application or smart contract.

The system must work with **ANY number of registered users**.

For example, the system must work equally with:

-   Arjun → Farmer
-   Priya → Farmer
-   Mahesh → Collection Center
-   GreenLabs → Laboratory

without changing the source code.

If another farmer is registered tomorrow, that farmer must automatically
be able to use the system.

If another collection center is registered, farmers must automatically
be able to see and transfer batches to that collection center.

If another laboratory is registered, collection centers must
automatically be able to see and transfer batches to that laboratory.

------------------------------------------------------------------------

# 2. USER LOGIN --- FIREBASE ONLY

Users must log in through the existing **Firebase Authentication**
system.

Do NOT create a separate username/password login for blockchain.

Do NOT make MetaMask the primary application login.

Firebase Authentication determines:

-   Who is the user?
-   What is the user's role?
-   What organization does the user belong to?

Example Firebase user:

``` text
User: Keval
Role: farmer
Organization: Optional
Wallet Address: 0x....
```

Another user:

``` text
User: Ramesh
Role: collection_center
Organization: Ramesh and Sons
Wallet Address: 0x....
```

Another:

``` text
User: Shruti
Role: laboratory
Organization: Shruti Co
Wallet Address: 0x....
```

These are only examples.

The system must dynamically load all users from Firebase.

------------------------------------------------------------------------

# 3. ROLES

The system must support at minimum these roles:

``` text
farmer
collection_center
laboratory
```

The architecture must allow additional roles to be added later.

The dashboard shown to the user must depend on their Firebase role.

``` text
farmer
    ↓
Farmer Dashboard

collection_center
    ↓
Collection Center Dashboard

laboratory
    ↓
Laboratory Dashboard
```

------------------------------------------------------------------------

# 4. BLOCKCHAIN IDENTITY

Firebase identifies the user, while a blockchain wallet identifies the
user for blockchain transactions.

Each user who performs blockchain ownership operations must have a
linked wallet address.

``` text
Firebase User
      +
Wallet Address
      ↓
Blockchain Identity
```

Store the **public wallet address** in Firebase.

Never store:

-   Seed phrases
-   Private keys
-   Secret recovery phrases

in Firebase, frontend code, source code, or environment variables
accessible to the browser.

Use MetaMask to sign blockchain transactions.

------------------------------------------------------------------------

# 5. BLOCKCHAIN

Use:

**Ethereum Sepolia Testnet**

The project must use only testnet cryptocurrency.

No real money should be required.

Use:

-   Solidity
-   Hardhat
-   ethers.js
-   MetaMask
-   Ethereum Sepolia

The application must communicate with the deployed smart contract on
Sepolia.

Do NOT create a fake blockchain.

Do NOT simulate transactions using Firebase.

Ownership transfers must actually happen through the smart contract.

------------------------------------------------------------------------

# 6. FIREBASE VS BLOCKCHAIN

Use Firebase for detailed application data.

Use blockchain for ownership, transfer events, timestamps, and
cryptographic proofs.

## Firebase stores:

-   User profiles
-   Roles
-   Organizations
-   Batch details
-   Crop details
-   Quantities
-   Collection details
-   Laboratory details
-   Laboratory test results
-   Reports
-   UI metadata
-   Transfer metadata
-   Blockchain transaction hashes

## Blockchain stores:

-   Batch ID
-   Current owner wallet
-   Pending owner wallet
-   Ownership transfers
-   Ownership acceptance
-   Important timestamps
-   Blockchain events
-   Record hashes

Do not store large laboratory reports or unnecessary detailed data
directly on-chain.

------------------------------------------------------------------------

# 7. BLOCKCHAIN MUST BE THE SOURCE OF TRUTH FOR OWNERSHIP

This is extremely important.

Firebase must NOT independently decide ownership.

Do NOT rely on:

``` text
Firebase:
currentOwner = Ramesh
```

as the authoritative ownership state.

Instead:

``` text
Blockchain Smart Contract
        ↓
Actual Current Owner
```

Firebase can mirror the blockchain state for faster UI rendering, but
the smart contract must remain authoritative.

Whenever ownership is displayed, verify it against the blockchain where
appropriate.

------------------------------------------------------------------------

# 8. BATCH CREATION

Any registered farmer must be able to create an Ashwagandha batch.

Do NOT restrict batch creation to Keval.

Example:

``` text
Farmer Dashboard

[ Create New Batch ]
```

Fields:

-   Batch ID
-   Crop
-   Quantity
-   Harvest/Cultivation Date
-   Location
-   Notes

Example:

``` text
Batch ID: ASH-001
Crop: Ashwagandha
Quantity: 500 kg
Harvest Date: 03/09/2026
```

The example values must not be hard-coded.

The actual farmer's Firebase user ID and wallet must be used.

Store detailed batch information in Firebase.

Create/register the batch on the blockchain.

The blockchain should record:

-   batchId
-   creator/currentOwner wallet
-   timestamp

------------------------------------------------------------------------

# 9. AVAILABLE COLLECTION CENTERS

A farmer must be able to see all eligible registered collection centers
dynamically.

Example:

``` text
Available Collection Centers

Ramesh and Sons
Owner: Ramesh

Green Collection Center
Owner: Mahesh

ABC Collection Center
Owner: XYZ

[ Select ]
```

This list must come from Firebase.

Never hard-code collection center names.

Only users with:

``` text
role = collection_center
```

should appear as collection centers.

------------------------------------------------------------------------

# 10. FARMER → COLLECTION CENTER TRANSFER

Any farmer must be able to transfer a batch they own to any eligible
registered collection center.

Example:

``` text
Current Owner:
Current Farmer

Batch:
ASH-001

Transfer To:
Selected Collection Center

Receiver:
Selected Collection Center Owner

[ Transfer Batch ]
```

When the farmer clicks Transfer:

Show confirmation.

Then use MetaMask to sign a blockchain transaction.

Call the smart contract:

``` text
transferBatch(batchId, receiverWallet)
```

The receiver must NOT immediately become owner.

The smart contract must create:

``` text
Current Owner:
Farmer Wallet

Pending Owner:
Collection Center Wallet

Status:
PENDING_ACCEPTANCE
```

------------------------------------------------------------------------

# 11. COLLECTION CENTER INCOMING TRANSFER

When any collection-center user logs into Firebase, their dashboard must
automatically show batches currently pending acceptance for their
wallet.

Example:

``` text
📦 Incoming Batch

A farmer has sent you a batch.

Batch ID:
ASH-001

Crop:
Ashwagandha

Sender:
Farmer Name

Current Owner:
Farmer Wallet

Status:
Pending Acceptance

[ Accept Ownership ]
[ Reject ]
```

Do not hard-code:

> Keval has sent you a batch.

Instead dynamically display:

> \[Farmer Name\] has sent you a batch.

The sender name must come from Firebase.

The ownership status must come from the blockchain.

------------------------------------------------------------------------

# 12. COLLECTION CENTER ACCEPTS OWNERSHIP

The collection-center user clicks:

``` text
Accept Ownership
```

Use MetaMask.

Call:

``` text
acceptTransfer(batchId)
```

The smart contract must verify:

``` text
msg.sender == pendingOwner
```

If the wallet is not the pending owner:

``` text
Transaction rejected
```

If valid:

``` text
Current Owner:
Collection Center Wallet

Pending Owner:
None

Status:
ACTIVE
```

The ownership transfer must be recorded permanently on the blockchain.

Save the acceptance transaction in Firebase.

Display:

``` text
✓ Ownership Accepted

You are now the owner of this batch.

Transaction Hash:
0x....

[ View on Sepolia Explorer ]
```

------------------------------------------------------------------------

# 13. COLLECTION CENTER ENTERS COLLECTION DATA

After ownership is accepted, the collection center must be able to enter
collection details.

Fields:

-   Collection Quantity
-   Collection Date
-   Collection Location
-   Batch Condition
-   Packaging Condition
-   Collector Name
-   Notes

The form must automatically associate the record with:

-   Batch ID
-   Current Firebase User
-   Current Organization
-   Current Blockchain Wallet

Store detailed information in Firebase.

------------------------------------------------------------------------

# 14. COLLECTION DATA BLOCKCHAIN PROOF

After saving collection information:

Generate a cryptographic hash of the important collection record.

``` text
Collection Data
      ↓
Canonical JSON
      ↓
SHA-256
      ↓
Record Hash
```

Store the hash on the blockchain.

Smart contract function:

``` text
storeRecordHash(batchId, recordType, recordHash)
```

Example:

``` text
recordType:
COLLECTION
```

Store as appropriate:

-   Batch ID
-   Record Type
-   Record Hash
-   Timestamp
-   Wallet

on-chain.

Store the complete collection data in Firebase.

Show:

``` text
✓ Collection record saved

Firebase Record: Saved ✓
Blockchain Proof: Saved ✓

Transaction:
0x....

Record Hash:
0x....
```

------------------------------------------------------------------------

# 15. COLLECTION CENTER → LABORATORY

After collecting the batch, the current collection-center owner must be
able to see registered laboratories.

Load them dynamically from Firebase.

Only users with:

``` text
role = laboratory
```

should appear.

Example:

``` text
Available Laboratories

Shruti Co
Owner: Shruti

GreenLabs
Owner: Priya

ABC Testing Laboratory
Owner: XYZ

[ Select Laboratory ]
```

Do not hard-code laboratory names.

------------------------------------------------------------------------

# 16. COLLECTION CENTER TRANSFERS TO LABORATORY

The current collection-center owner selects a laboratory and transfers
the batch.

Call:

``` text
transferBatch(batchId, selectedLaboratoryWallet)
```

The blockchain state becomes:

``` text
Current Owner:
Collection Center Wallet

Pending Owner:
Laboratory Wallet

Status:
PENDING_ACCEPTANCE
```

The laboratory does NOT become owner until it accepts.

------------------------------------------------------------------------

# 17. LABORATORY INCOMING TRANSFER

Any laboratory user must automatically see incoming batches intended for
their wallet.

Example:

``` text
📦 New Laboratory Batch

A Collection Center has sent you a batch.

Batch ID:
ASH-001

Product:
Ashwagandha

Sender:
Collection Center Name

Status:
Pending Acceptance

[ Accept Ownership ]
[ Reject ]
```

Use dynamic Firebase data.

Do not write:

``` text
Ramesh has sent you...
```

unless Ramesh actually happens to be the current sender.

------------------------------------------------------------------------

# 18. LABORATORY ACCEPTS OWNERSHIP

The laboratory clicks:

``` text
Accept Ownership
```

MetaMask opens.

Call:

``` text
acceptTransfer(batchId)
```

The smart contract must verify:

``` text
msg.sender == pendingOwner
```

After successful confirmation:

``` text
Current Owner:
Laboratory Wallet

Pending Owner:
None
```

Display:

``` text
✓ Ownership Accepted

Your laboratory is now the owner of this batch.

Transaction:
0x....

[ View on Sepolia Explorer ]
```

------------------------------------------------------------------------

# 19. LABORATORY TESTING FORM

After accepting ownership, the laboratory must be able to enter testing
information.

Fields:

-   Batch ID
-   Received Quantity
-   Received Date
-   Testing Date
-   Test Name
-   Moisture
-   Purity
-   Active Compound
-   Contamination
-   Other Parameters
-   Test Result: PASS / FAIL
-   Technician
-   Laboratory Notes

The exact test fields should be easy to extend later.

Store complete test details in Firebase.

------------------------------------------------------------------------

# 20. LABORATORY RECORD BLOCKCHAIN PROOF

Generate a cryptographic hash of the laboratory record.

``` text
Laboratory Record
       ↓
Canonical JSON
       ↓
SHA-256
       ↓
Record Hash
```

Store the hash on the blockchain:

``` text
storeRecordHash(
    batchId,
    "LABORATORY",
    recordHash
)
```

Store detailed laboratory information in Firebase.

Show:

``` text
✓ Laboratory Record Saved

Firebase Record:
✓ Saved

Blockchain Proof:
✓ Recorded

Record Hash:
0x....

Transaction:
0x....

[ View on Sepolia Explorer ]
```

------------------------------------------------------------------------

# 21. OWNERSHIP HISTORY

Every batch must have a permanent ownership history.

For example:

``` text
Farmer Wallet
      ↓
Collection Center Wallet
      ↓
Laboratory Wallet
```

But this must be dynamic.

If another batch follows:

``` text
Farmer A
      ↓
Collection Center B
      ↓
Laboratory C
```

the same system must work.

Do not hard-code the names.

------------------------------------------------------------------------

# 22. COMPLETE TIMELINE

Create a visual timeline for every batch.

Example:

``` text
🌱 BATCH CREATED

Farmer Name
Farmer

Batch:
ASH-001

Quantity:
500 kg

Blockchain ✓
Transaction:
0x....


        ↓


🔄 OWNERSHIP TRANSFER INITIATED

Farmer Name
        ↓
Collection Center Name

Status:
Pending Acceptance

Blockchain ✓
Transaction:
0x....


        ↓


✓ OWNERSHIP ACCEPTED

Previous Owner:
Farmer Name

New Owner:
Collection Center Name

Blockchain ✓
Transaction:
0x....


        ↓


📦 COLLECTION RECORDED

Collection Center Name

Quantity:
500 kg

Collection Date:
...

Blockchain Proof ✓


        ↓


🔄 OWNERSHIP TRANSFER INITIATED

Collection Center Name
        ↓
Laboratory Name

Status:
Pending Acceptance

Blockchain ✓


        ↓


✓ OWNERSHIP ACCEPTED

Previous Owner:
Collection Center Name

New Owner:
Laboratory Name

Blockchain ✓


        ↓


🧪 LABORATORY TESTING

Laboratory Name

Result:
PASS

Blockchain Proof ✓
```

All names, dates, quantities and values must be dynamically loaded.

------------------------------------------------------------------------

# 23. CURRENT OWNER

Every batch detail page must prominently show the current owner.

Example:

``` text
CURRENT OWNER

🏢 Ramesh and Sons
Collection Center

Wallet:
0x....
```

If another user owns it, automatically display that user.

The UI must NOT assume that the current owner is Ramesh or Shruti.

The current owner must come from the blockchain smart contract.

------------------------------------------------------------------------

# 24. PENDING TRANSFER

When a transfer is initiated, clearly display:

``` text
Current Owner:
Farmer

Pending Owner:
Collection Center

Status:
Waiting for Acceptance
```

After acceptance:

``` text
Current Owner:
Collection Center

Pending Owner:
None

Status:
Active
```

The same must work for every user and every batch.

------------------------------------------------------------------------

# 25. TRANSFER RULES

Implement these rules in the smart contract.

### Rule 1

Only the current owner can initiate a transfer.

``` text
msg.sender == currentOwner
```

### Rule 2

The receiver must explicitly accept.

### Rule 3

Only the pending owner can accept.

``` text
msg.sender == pendingOwner
```

### Rule 4

A user cannot transfer a batch they do not own.

### Rule 5

A pending transfer cannot be overwritten incorrectly.

### Rule 6

Ownership history cannot be deleted or modified.

### Rule 7

The frontend must not be able to directly modify blockchain ownership.

------------------------------------------------------------------------

# 26. ROLE VALIDATION

The application should use Firebase roles to control what users can do.

## Farmer

Can:

-   Create batch
-   View own batches
-   Transfer owned batches to eligible collection centers
-   View timeline

Cannot:

-   Enter collection data
-   Enter laboratory data
-   Accept someone else's transfer
-   Transfer a batch they don't own

## Collection Center

Can:

-   View incoming transfers
-   Accept ownership
-   Enter collection information
-   Transfer owned batches to eligible laboratories
-   View timeline

Cannot:

-   Accept another person's transfer
-   Transfer batches they don't own
-   Enter laboratory results

## Laboratory

Can:

-   View incoming transfers
-   Accept ownership
-   Enter laboratory testing data
-   View complete timeline

Cannot:

-   Accept transfers intended for another wallet
-   Transfer batches unless explicitly supported by the future workflow
-   Modify previous records

------------------------------------------------------------------------

# 27. DYNAMIC USER SELECTION

Do not create code such as:

``` javascript
if (receiver === "Ramesh") {
   ...
}
```

or:

``` javascript
if (user === "Keval") {
   ...
}
```

Instead:

``` text
Firebase
   ↓
Query users
   ↓
Filter by role
   ↓
Display eligible users
   ↓
Select user
   ↓
Read selected user's walletAddress
   ↓
Send blockchain transaction
```

For example:

``` text
Farmer selects:
Collection Center = Any registered collection center

Application gets:
selectedUser.walletAddress

Smart Contract:
transferBatch(batchId, selectedUser.walletAddress)
```

------------------------------------------------------------------------

# 28. SMART CONTRACT

Create a clean Solidity smart contract for the batch ownership system.

At minimum support:

``` text
createBatch()
transferBatch()
acceptTransfer()
cancelTransfer()
getBatch()
getCurrentOwner()
getPendingOwner()
storeRecordHash()
```

The contract should maintain:

``` text
batchId
currentOwner
pendingOwner
createdAt
exists
```

Add appropriate events.

------------------------------------------------------------------------

# 29. SMART CONTRACT EVENTS

Emit events for:

-   BatchCreated
-   OwnershipTransferInitiated
-   OwnershipTransferAccepted
-   OwnershipTransferCancelled
-   RecordHashStored

Events should include relevant information such as:

-   batchId
-   from
-   to
-   timestamp
-   recordType
-   recordHash

The frontend should use these events to build the timeline.

------------------------------------------------------------------------

# 30. BLOCKCHAIN TRANSACTION UI

Whenever a transaction is initiated:

Show:

``` text
Waiting for MetaMask confirmation...
```

After submission:

``` text
Transaction submitted.

Waiting for blockchain confirmation...
```

After confirmation:

``` text
✓ Blockchain transaction confirmed
```

Show:

-   Transaction Hash
-   Block Number
-   Timestamp

and:

``` text
[ View on Sepolia Explorer ]
```

------------------------------------------------------------------------

# 31. BLOCKCHAIN VERIFICATION PAGE

Create:

``` text
Blockchain Verification
```

Allow the user to enter a Batch ID.

Example:

``` text
Batch ID:
ASH-001

[ Verify Batch ]
```

Show:

``` text
Blockchain:
Ethereum Sepolia

Smart Contract:
0x....

Batch:
ASH-001

Current Owner:
0x....

Ownership History:

0xFarmer...
      ↓
0xCollection...
      ↓
0xLaboratory...
```

Show blockchain events:

``` text
✓ Batch Created
✓ Transfer Initiated
✓ Transfer Accepted
✓ Collection Hash Recorded
✓ Transfer Initiated
✓ Transfer Accepted
✓ Laboratory Hash Recorded
```

Each transaction should show:

-   Transaction Hash
-   Block Number
-   Timestamp
-   From
-   To

Provide a link to view each transaction on the Sepolia block explorer.

------------------------------------------------------------------------

# 32. HASH VERIFICATION

The system should be able to verify whether Firebase data has been
modified.

For example:

``` text
Firebase Collection Record
        ↓
Calculate SHA-256
        ↓
Compare with blockchain hash
```

If equal:

``` text
✓ Record Verified
✓ Hash Matches Blockchain
```

If different:

``` text
⚠ Record Verification Failed
The Firebase record does not match
the blockchain proof.
```

This demonstrates the actual benefit of blockchain.

------------------------------------------------------------------------

# 33. SECURITY

Never store private keys in:

-   Firebase
-   Frontend
-   GitHub
-   Environment variables exposed to browser

Use MetaMask for signing.

Validate:

-   Correct Firebase user
-   Correct Firebase role
-   Correct wallet
-   Correct blockchain owner
-   Correct pending owner
-   Correct batch
-   Correct network

before performing actions.

------------------------------------------------------------------------

# 34. ERROR HANDLING

Handle at minimum:

-   MetaMask not installed
-   Wallet not connected
-   Wrong network
-   Wrong wallet connected
-   User rejects transaction
-   Insufficient Sepolia ETH
-   Transaction rejected
-   Transaction failed
-   Batch doesn't exist
-   Unauthorized transfer
-   Unauthorized acceptance
-   Pending transfer already exists
-   Invalid receiver
-   Firebase error
-   Blockchain RPC error

Show user-friendly error messages.

Example:

``` text
⚠ Please switch MetaMask to Ethereum Sepolia.
```

``` text
❌ Only the current owner can transfer this batch.
```

``` text
❌ Only the pending owner can accept this transfer.
```

------------------------------------------------------------------------

# 35. TEST USERS

Use Keval, Ramesh and Shruti ONLY as sample/demo data.

Create seed/demo data if useful:

``` text
Keval
role = farmer

Ramesh
role = collection_center
organization = Ramesh and Sons

Shruti
role = laboratory
organization = Shruti Co
```

But the code must work identically for any future users.

The smart contract must NEVER contain:

``` text
Keval
Ramesh
Shruti
```

as special cases.

The smart contract only works with wallet addresses and batch IDs.

------------------------------------------------------------------------

# 36. EXACT DEMONSTRATION FLOW

The application must support this example:

``` text
Keval
Farmer
        ↓
Creates Ashwagandha Batch
        ↓
Selects Ramesh and Sons
        ↓
Transfer
        ↓
Blockchain:
Pending Owner = Ramesh
        ↓
Ramesh logs in
        ↓
Sees:
"Keval has sent you a batch"
        ↓
Accept Ownership
        ↓
Blockchain:
Current Owner = Ramesh
        ↓
Ramesh enters collection data
        ↓
Firebase stores detailed data
        ↓
Blockchain stores collection hash
        ↓
Ramesh selects Shruti Co
        ↓
Transfer
        ↓
Blockchain:
Pending Owner = Shruti
        ↓
Shruti logs in
        ↓
Sees:
"Ramesh has sent you a batch"
        ↓
Accept Ownership
        ↓
Blockchain:
Current Owner = Shruti
        ↓
Shruti enters laboratory testing data
        ↓
Firebase stores detailed data
        ↓
Blockchain stores laboratory hash
        ↓
Complete timeline
        ↓
Blockchain Verification
        ↓
Sepolia Explorer
```

This is only the demonstration example.

The actual system must support:

``` text
ANY Farmer
     ↓
ANY registered Collection Center
     ↓
ANY registered Laboratory
```

------------------------------------------------------------------------

# 37. PROJECT ARCHITECTURE

Use a clean architecture similar to:

``` text
Frontend
│
├── Authentication
│   └── Firebase Auth
│
├── Dashboards
│   ├── Farmer
│   ├── Collection Center
│   └── Laboratory
│
├── Batch Management
│
├── Ownership Transfer
│
├── Collection
│
├── Laboratory Testing
│
├── Timeline
│
└── Blockchain Verification
│
├── Firebase Service
│
└── Blockchain Service
    ├── MetaMask
    ├── ethers.js
    └── Smart Contract
```

Smart contract:

``` text
contracts/
    AshwagandhaTraceability.sol
```

Deployment:

``` text
scripts/
    deploy.js
```

Blockchain integration:

``` text
services/
    blockchain.js
```

Use the existing project's structure if it already has an equivalent
architecture.

------------------------------------------------------------------------

# 38. ENVIRONMENT VARIABLES

Keep configuration separate.

Use environment variables for:

-   Firebase configuration
-   Sepolia RPC configuration
-   Smart contract address
-   Public configuration

Never expose private keys.

------------------------------------------------------------------------

# 39. NO FAKE BLOCKCHAIN

This is mandatory.

Do NOT use:

-   fake transaction hashes
-   fake blockchain status
-   fake ownership changes
-   fake explorer links
-   fake wallet addresses

The application must use real:

-   MetaMask
-   Ethereum Sepolia
-   Smart Contract
-   Transactions
-   Transaction hashes
-   Blockchain events

For development/testing, local blockchain tests are allowed, but the
final Module 2 demonstration must use Sepolia.

------------------------------------------------------------------------

# 40. FINAL ACCEPTANCE CRITERIA

Module 2 is complete only when:

-   [ ] Firebase Authentication handles all user logins.
-   [ ] Firebase roles determine the user's dashboard.
-   [ ] Users are dynamically loaded.
-   [ ] Keval/Ramesh/Shruti are not hard-coded.
-   [ ] Any farmer can create a batch.
-   [ ] Any farmer can select any eligible registered collection center.
-   [ ] Any collection center can receive a transfer.
-   [ ] Any collection center can accept ownership.
-   [ ] Any collection center can enter collection information.
-   [ ] Any collection center can select any eligible registered
    laboratory.
-   [ ] Any laboratory can receive a transfer.
-   [ ] Any laboratory can accept ownership.
-   [ ] Any laboratory can enter testing information.
-   [ ] Ownership is controlled by the smart contract.
-   [ ] Transfer requires sender authorization.
-   [ ] Acceptance requires receiver authorization.
-   [ ] Firebase does not independently control ownership.
-   [ ] Collection information is stored in Firebase.
-   [ ] Laboratory information is stored in Firebase.
-   [ ] Collection record hashes are stored on-chain.
-   [ ] Laboratory record hashes are stored on-chain.
-   [ ] Ownership events are recorded on-chain.
-   [ ] Complete ownership history is displayed.
-   [ ] Complete timeline is displayed.
-   [ ] Blockchain transaction hashes are displayed.
-   [ ] Transactions can be opened in the Sepolia explorer.
-   [ ] Blockchain data can be independently verified.
-   [ ] Unauthorized users cannot transfer or accept ownership.
-   [ ] No private keys are stored.
-   [ ] No real cryptocurrency is required.
-   [ ] The application works with an arbitrary number of farmers,
    collection centers and laboratories.

# FINAL PRINCIPLE

The system must behave like a real supply-chain network:

**Any registered Farmer → Any registered Collection Center → Any
registered Laboratory**

Firebase answers:

> **"Who is this user and what detailed information do they have?"**

The blockchain answers:

> **"Who currently owns this batch, who transferred it, who accepted it,
> when did it happen, and can the recorded data be verified?"**

Keval → Ramesh → Shruti is only one example of the system in action, not
a limitation of the system.
