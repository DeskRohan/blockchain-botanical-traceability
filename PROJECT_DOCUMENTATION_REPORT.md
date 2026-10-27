# Comprehensive Project Documentation & Technical Report

# FarmsGo (BotaniChain) — Blockchain-Based Botanical Traceability System for Ayurvedic Herbs

---

## Document Control & Executive Summary

| Attribute | Details |
| :--- | :--- |
| **Project Title** | FarmsGo / BotaniChain — Botanical Traceability & Custody System |
| **System Domain** | Ayurvedic & Botanical Supply Chain, Herb Provenance & Anti-Adulteration |
| **Architectural Model** | Hybrid Decentralized Application (dApp) — Multi-Tier Web3 + Cloud Reactive Engine |
| **Target Blockchain** | Ethereum Sepolia Testnet (EVM-Compatible) |
| **Primary Smart Contract** | `AshwagandhaTraceability.sol` |
| **Database & Identity** | Google Firebase Authentication & Cloud Firestore (NoSQL) |
| **Application Layer** | React 18, TypeScript, Tailwind CSS, Vite, Node.js Express API |
| **Cryptographic Schema** | Canonical Deterministic JSON Serialization + SHA-256 Ledger Anchoring |
| **Document Version** | 1.0.0 (Comprehensive Technical Report) |

### Executive Summary

The botanical and Ayurvedic medicine industry faces chronic supply chain challenges, including herbal adulteration, species substitution, unverified geographic origins, and lack of transparency across multi-tiered middlemen. **FarmsGo (BotaniChain)** is an enterprise-grade, end-to-end supply chain traceability platform specifically engineered to authenticate high-value botanicals—exemplified by Ashwagandha (*Withania somnifera*)—from rural harvest fields and wild collection reserves through collection hubs, accredited analytical testing laboratories, industrial extraction/manufacturing facilities, and ultimately to the consumer retail shelf.

By fusing decentralized smart contracts on Ethereum Sepolia with a real-time reactive cloud document store (Firebase Firestore), FarmsGo establishes an immutable, cryptographic chain of custody. Every significant milestone—geo-tagged harvest registration, dual-authorization custody handoffs, pharmacopoeial laboratory assays, raw material quality assurance (QA) inspections, manufacturing consumption, and finished-product packaging—is canonized and cryptographically anchored onto the blockchain. Consumers and regulatory auditors can instantly verify product provenance by scanning tamper-evident QR codes using any standard smartphone camera or web browser, without requiring Web3 wallets or cryptocurrency.

---

## System Architecture & High-Level Design

FarmsGo operates as a **hybrid multi-layer decentralized architecture**, bridging decentralized smart contracts with high-throughput cloud infrastructure to achieve sub-second user interface responsiveness alongside tamper-proof blockchain finality.

```mermaid
flowchart TD
    subgraph UI_Layer ["Presentation & Interaction Layer (React 18 + Vite)"]
        FARM["Farmer / Collector Portal"]
        COLL["Collection Center Hub"]
        LAB["Laboratory Dashboard"]
        MFG["Manufacturer Suite"]
        QA["Quality Assurance Desk"]
        ADM["System & KYC Admin"]
        PUB["Consumer QR Portal (/verify)"]
    end

    subgraph Service_Layer ["Middleware & Business Logic Layer"]
        AUTH["Firebase Auth (RBAC)"]
        FS_SVC["Firebase Service (CRUD & Caching)"]
        BC_SVC["Blockchain Service (ethers.js v6)"]
        CRYPTO["Crypto Utils (Canonical SHA-256)"]
        EXP_API["Express API Server (Port 5000)"]
    end

    subgraph Persistence_Layer ["Data & Ledger Anchoring Layer"]
        FIRESTORE[("Cloud Firestore\n(NoSQL Realtime DB)")]
        SEPOLIA[("Ethereum Sepolia Blockchain\nContract: AshwagandhaTraceability")]
        MAPS["Leaflet / OpenStreetMap"]
        CLOUDINARY["Evidence Storage (Cloudinary)"]
    end

    FARM & COLL & LAB & MFG & QA & ADM & PUB --> AUTH
    FARM & COLL & LAB & MFG & QA & ADM --> FS_SVC
    PUB --> FS_SVC
    FS_SVC --> FIRESTORE
    FS_SVC --> CRYPTO
    CRYPTO --> BC_SVC
    BC_SVC -->|EIP-1193 / MetaMask| SEPOLIA
    BC_SVC -->|JSON-RPC Fallback| SEPOLIA
    FARM --> MAPS
    FARM --> CLOUDINARY
    EXP_API --> FIRESTORE
```

### Architectural Layer Breakdown

1. **Client Application Layer (React 18 + TypeScript)**:
   - Built with modern component-driven patterns, Vite build toolchain, and Tailwind CSS.
   - Interactive GIS mapping using Leaflet and React-Leaflet with OpenStreetMap tiles.
   - Direct camera video QR-code scanning powered by `jsQR` running in Web Workers.
   - Client-side cryptographic label rendering engine via HTML5 Canvas.

2. **Decentralized Web3 Interface Layer (`ethers.js` v6)**:
   - Connects to MetaMask or any EIP-1193 browser wallet for authorized on-chain transactions (batch creation, transfer handshakes, and cryptographic proof commitments).
   - Implements multi-endpoint JSON-RPC fallback providers (`publicnode.com`, `sepolia.org`, `1rpc.io`, `drpc.org`) ensuring uninterrupted read-only public verifications even if end-users do not have MetaMask installed.

3. **Cloud Reactive Data Store (Firebase Firestore & Firebase Auth)**:
   - Manages high-granularity operational data (user profiles, KYC credentials, field photos, dynamic inventories, step logs).
   - Provides optimistic UI updates and real-time document synchronization.

4. **Express Backend API Service (`server/index.ts`)**:
   - Provides standardized REST endpoints (`/api/auth`, `/api/batches`, `/api/health`) conforming to the project PRD.
   - Bridges legacy integrations, batch queries, and automated server-side verification pipelines.

---

## Core Domain Modules & Functional Scope

The system is partitioned into four decoupled yet interoperable architectural modules:

### Module 1: User Identity, KYC, & Geo-Tagged Herb Collection

Module 1 captures verifiable raw botanical collection data at the very edge of the supply chain—the agricultural plot or forest reserve.

#### Key Capabilities
- **Role-Based Authentication**: Seamless onboarding for *Farmers* and *Wild Collectors* via Firebase Auth.
- **KYC Verification Subsystem**: Enforces compliance through identity document verification (Kisan Credit Card, Government Farmer ID, Forest Harvest Permit ID, or Land Ownership papers) audited via the dedicated `/kyc` administration portal.
- **High-Precision Geo-Tagging**: Captures exact GPS latitude and longitude coordinates, collection altitude, harvest date, and batch imagery at the moment of harvesting.
- **Batch Identifier Generation**: Generates standardized, non-colliding batch identifiers (format: `BTC-YYYY-XXXX` or `ASH-XXXX`).
- **Interactive Geospatial Visualization**: Renders harvest locations on dynamic Leaflet satellite/terrain maps with precision markers.

```mermaid
sequenceDiagram
    autonumber
    actor Farmer as Farmer / Collector
    participant App as Mobile/Web Frontend
    participant GPS as Device Geolocation API
    participant Cloud as Cloudinary / Storage
    participant DB as Cloud Firestore
    participant Chain as Ethereum Sepolia Contract

    Farmer->>App: Initiate New Batch (Species, Quantity, Harvest Date)
    App->>GPS: Request Current Lat/Long/Altitude
    GPS-->>App: Coords (e.g., 24.5854° N, 73.7125° E)
    Farmer->>App: Upload Raw Herb Imagery
    App->>Cloud: Store Field Photo & Return Secure URL
    App->>DB: Save HerbBatch Document (Status: COLLECTED)
    App->>Chain: createBatch(batchId) via MetaMask
    Chain-->>App: Emit BatchCreated(batchId, creator, timestamp)
    App-->>Farmer: Batch Created Successfully
```

---

### Module 2: Blockchain-Backed Chain of Custody & Laboratory Verification

Module 2 introduces a tamper-proof chain of custody across independent stakeholders, preventing unrecorded intermediary swaps and adulteration.

#### Key Capabilities
- **Dynamic Multi-User Ecosystem**: Eliminates hard-coded participants. Any approved Farmer can transfer custody to any registered Collection Center, which in turn can transfer custody to any certified Testing Laboratory.
- **Dual-Authorization Transfer Protocol**:
  1. *Transfer Initiation*: Current batch owner invokes on-chain `initiateTransfer(batchId, recipientAddress)`. Batch status changes to `PENDING_TRANSFER`.
  2. *Physical Inspection & Acceptance*: Recipient inspects physical goods upon delivery and invokes `acceptTransfer(batchId)` to execute ownership transfer, or `rejectTransfer(batchId)` to return custody.
- **Laboratory Assay & Quality Testing**:
  - Moisture percentage analysis (standard threshold < 8.0%).
  - Botanical purity analysis (> 98.0%).
  - Active phytochemical compound quantification (e.g., Withanolides, Withaferin A percentage).
  - Heavy metal toxicity testing (Lead, Cadmium, Arsenic, Mercury).
  - Microbial bioburden analysis (Salmonella, E. coli, Yeast & Molds).
- **Cryptographic Hash Anchoring**: All collection records and laboratory certificates are deterministically serialized into canonical JSON and hashed via SHA-256. The resulting 32-byte digest is permanently stored on-chain via `storeRecordProof(batchId, recordType, recordHash)`.

---

### Module 3: Quality Assurance & Manufacturing Execution

Module 3 governs the conversion of laboratory-cleared raw botanicals into commercial, packaged Ayurvedic products, maintaining parent-to-child batch genealogy.

#### Key Capabilities
- **Raw Material QA Gatekeeper**: Before raw herbs can enter extraction or processing lines, a Quality Assurance Officer must perform an inspection adhering to pharmacopoeial monographs (e.g., Ayurvedic Pharmacopoeia of India - API / IP 2026). Batches are stamped `APPROVED_FOR_MANUFACTURING` or `REJECTED_BY_QA`.
- **Dynamic Inventory Consumption**:
  - Supports partial or full batch consumption.
  - When raw material is fed into production, the system generates a `MaterialConsumptionRecord`, calculates prior remaining stock vs. depleted stock, and preserves consumption receipts.
- **Multi-Stage Manufacturing Workflow**:
  Tracks sequential pharmaceutical stages with equipment logs, operational parameters, and temperature/pressure records:
  1. *Receipt & Cleaning*
  2. *Drying & Sorting*
  3. *Pulverization (Mesh size 60-80)*
  4. *Hydroalcoholic / Aqueous Extraction*
  5. *Standardization (Withanolide content balancing)*
  6. *Encapsulation / Blending / Bottling*
  7. *Tamper-Evident Packaging*
- **Finished-Product Batch Formulation (`FP-YYYY-XXXX`)**:
  - Generates finished goods records linking parent raw material batch IDs to the child product batch.
  - Generates commercial packaging metadata: SKU, packaging date, manufacturing date, expiry date, bottle count, and net weight.
- **Finished-Product Certificate of Analysis (COA)**:
  - QA Officers execute final release assays, confirming label claims (e.g., standardized 5.0% Withanolides).
  - On approval, the finished product record is cryptographically anchored on-chain.

```mermaid
graph LR
    subgraph Raw_Materials ["Module 1 & 2: Raw Material Batches"]
        R1["Raw Batch ASH-101\n(Farmer Arjun - 50 kg)"]
        R2["Raw Batch ASH-102\n(Collector Meera - 30 kg)"]
    end

    subgraph QA_Gate ["Module 3: QA Inspection"]
        QA1["Pharmacopoeial QA Pass\nWithanolides: 2.85%"]
    end

    subgraph MFG_Process ["Module 3: Manufacturing Batch (MFG-2026-4819)"]
        STEP1["Receipt & Mesh Milling"]
        STEP2["Aqueous Extraction (45°C)"]
        STEP3["Standardization & Blending"]
        STEP4["Encapsulation"]
    end

    subgraph Finished_Product ["Module 3: Finished Goods (FP-2026-9214)"]
        FP["Ashwagandha KSM-66 Full Spectrum\nSKU: ASH-KSM-60C\nQuantity: 1,500 Bottles"]
        COA["Finished Product QA COA\nAssay: 5.12% Withanolides\nDecision: APPROVED"]
    end

    R1 & R2 --> QA1
    QA1 --> STEP1 --> STEP2 --> STEP3 --> STEP4
    STEP4 --> FP
    FP --> COA
```

---

### Module 4: Consumer Verification Portal & Administrative Governance

Module 4 closes the loop between supply chain actors, governing authorities, and retail consumers.

#### Key Capabilities
- **Consumer Verification Portal (`/verify`)**:
  - Accessible without login, authentication, or Web3 wallet.
  - Accepts verification input via camera video QR scan, uploaded QR image, or direct alphanumeric verification code entry (`VRF-YYYY-XXXX`).
  - Fetches privacy-sanitized provenance details (geographic district, species name, lab purity, manufacturing milestones).
- **Live On-Chain Cryptographic Reconciliation**:
  - In real-time, the consumer's browser fetches on-chain `RecordProof` digests directly from the Ethereum Sepolia smart contract.
  - The client independently serializes the off-chain Firestore payload, calculates its SHA-256 hash, and compares it to the on-chain hash.
  - Dynamically calculates trust verification status:
    - **`VERIFIED`**: Exact match between local records and on-chain proofs.
    - **`PARTIALLY_VERIFIED`**: Key milestones verified on-chain, auxiliary steps pending confirmation.
    - **`MISMATCH_DETECTED`**: Hash mismatch detected (tamper warning).
    - **`NOT_ANCHORED`**: Record exists in database but has not yet been committed to the blockchain.
- **Product QR Label Generator**:
  - High-resolution client-side QR generation conforming to GS1 / botanical standards.
  - Formats ready-to-print industrial labels incorporating Batch ID, SKU, verification URL, manufacturing date, and expiry date.
- **System Admin Dashboard (`/admin`)**:
  - System-wide metric aggregations (total batches, active users, on-chain commitments).
  - Emergency Recall & Quality Hold Management: Immediate global revocation of batches or products across retail verification portals in the event of contamination or safety alerts.
  - Append-Only Audit Trail: Every administrative modification, role escalation, hold event, or QR replacement is stored in an immutable audit ledger (`AdminAuditLog`).

---

## Smart Contract Specification (`AshwagandhaTraceability.sol`)

The Ethereum smart contract serves as the ultimate source of truth for batch existence, ownership custody, and record immutability.

### Contract Identity & Deployment Parameters

- **Contract Name**: `AshwagandhaTraceability`
- **Compiler Version**: Solidity `^0.8.20`
- **License**: MIT
- **Target Network**: Ethereum Sepolia Testnet (Chain ID: `11155111`)
- **Deployed Address**: `0x712b26955d9b4e38a184ff5f04a37a9d6e42b234`
- **Block Explorer**: [Sepolia Etherscan](https://sepolia.etherscan.io/address/0x712b26955d9b4e38a184ff5f04a37a9d6e42b234)

### Data Structures & State Machine

```solidity
enum TransferStatus {
    NONE,                // 0: Initial state or transfer concluded
    PENDING_ACCEPTANCE,  // 1: Transfer proposed by sender, awaiting receiver
    ACCEPTED,            // 2: Transfer finalized
    REJECTED             // 3: Transfer declined by receiver
}

struct RecordProof {
    string recordType;   // e.g., "CREATION", "COLLECTION", "LABORATORY", "QA_INSPECTION"
    bytes32 recordHash;  // Canonical SHA-256 digest of record contents
    address storedBy;    // Ethereum address of submitting entity
    uint256 timestamp;   // Block timestamp
    uint256 blockNumber; // Block number of confirmation
}

struct Batch {
    string batchId;
    address creator;
    address currentOwner;
    address pendingOwner;
    TransferStatus transferStatus;
    uint256 createdAt;
    uint256 lastUpdatedAt;
    bool exists;
}
```

### Core Method Interfaces

| Function Name | Access Control | Purpose |
| :--- | :--- | :--- |
| `createBatch(string _batchId)` | Public | Registers a new batch ID on-chain. Sets `creator` and `currentOwner` to `msg.sender`. |
| `initiateTransfer(string _batchId, address _to)` | `onlyCurrentOwner` | Proposes custody transfer to `_to`. Sets `transferStatus` to `PENDING_ACCEPTANCE`. |
| `acceptTransfer(string _batchId)` | `onlyPendingOwner` | Finalizes custody transfer. Sets `currentOwner` to `msg.sender`, resets `pendingOwner`, records ownership history. |
| `rejectTransfer(string _batchId)` | `onlyPendingOwner` | Rejects custody offer. Resets `pendingOwner` and restores active ownership to previous owner. |
| `storeRecordProof(string _batchId, string _recordType, bytes32 _recordHash)` | `onlyCurrentOwner` | Commits an immutable 32-byte cryptographic SHA-256 digest linked to the batch. |
| `verifyRecordHash(...)` | View (Read-Only) | Validates whether a given `bytes32` digest exists within the batch's immutable proofs. |
| `getBatch(string _batchId)` | View (Read-Only) | Returns full batch state, current owner, pending owner, and transfer status. |
| `getRecordProofs(string _batchId)` | View (Read-Only) | Returns the complete array of on-chain cryptographic proofs for verification. |
| `getOwnershipHistory(string _batchId)` | View (Read-Only) | Returns array of all past Ethereum addresses that held custody of the batch. |

---

## Cryptographic Architecture & Data Integrity Model

To achieve data integrity without paying prohibitive Ethereum gas fees for storing large files on-chain, FarmsGo implements a **Canonical Deterministic Serialization & Off-Chain/On-Chain Anchoring Architecture**.

### Deterministic Hashing Pipeline

```mermaid
flowchart LR
    A["Raw Data Payload\n(Collection / Lab / QA / MFG)"] --> B["Key Normalization &\nAlphabetical Sort"]
    B --> C["Canonical JSON Stringify\n(Strip Volatile / Undefined Fields)"]
    C --> D["UTF-8 Byte Encoding"]
    D --> E["SHA-256 Hash Function"]
    E --> F["32-Byte Record Digest\n(0x...)"]
    F --> G[("Store on Ethereum Sepolia\nvia storeRecordProof")]
    F --> H[("Store in Cloud Firestore\nrecordHash Field")]
```

### Mathematical Canonicalization Algorithm

Given an arbitrary nested document $D$, the canonical representation $C(D)$ is formulated by:
1. Stripping all transient or client-specific metadata keys (such as `txHash`, `blockNumber`, `recordHash`, `id`, `completedAt`).
2. Recursively sorting all JSON object keys lexicographically in ascending order.
3. Formatting numbers into deterministic decimal strings without locale formatting.
4. Serializing to raw UTF-8 bytes and calculating the SHA-256 digest:

$$\text{RecordHash} = \text{SHA-256}(\text{CanonicalStringify}(D))$$

During consumer verification, the client browser re-executes this deterministic hashing on the Firestore record and checks if the digest matches any `recordHash` stored in the smart contract's `RecordProof[]` array.

---

## Database Schema & Data Models (Cloud Firestore)

The application utilizes high-performance, structured Firestore collections:

### 1. `users` Collection
```typescript
interface User {
  userId: string;
  name: string;
  email: string;
  role: 'Farmer' | 'Wild Collector' | 'Collection Center' | 'Laboratory' | 'Manufacturer' | 'Quality Assurance Officer' | 'KYC Admin' | 'System Admin' | 'Consumer';
  phone: string;
  organization?: string;
  walletAddress?: string;
  verificationStatus?: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  kisanId?: string; // Identity credential (Aadhaar / Kisan ID / Permit)
  idDocumentUrl?: string;
  landDocumentUrl?: string;
  isSuspended?: boolean;
}
```

### 2. `herbBatches` Collection
```typescript
interface HerbBatch {
  batchId: string;
  herbName: string;
  species: string;
  quantityKg: number;
  remainingQuantityKg: number;
  collectorId: string;
  collectorName: string;
  collectorWallet: string;
  collectionDate: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  status: BatchStatus;
  currentOwnerId: string;
  currentOwnerWallet: string;
  pendingOwnerId?: string;
  pendingOwnerWallet?: string;
  transferStatus: 'NONE' | 'PENDING_ACCEPTANCE' | 'ACCEPTED' | 'REJECTED';
  collectionRecord?: CollectionRecord;
  labRecord?: LabTestRecord;
  qaInspection?: RawMaterialQAInspection;
  consumedByMfgBatches?: string[];
  recordHashes?: BlockchainRecordHash[];
  creationTxHash?: string;
}
```

### 3. `manufacturingBatches` Collection
```typescript
interface ManufacturingBatch {
  manufacturingBatchId: string; // e.g., MFG-2026-4819
  productName: string;
  productCategory: string;
  manufacturerId: string;
  manufacturerName: string;
  manufacturerWallet: string;
  facilityLocation: string;
  targetBatchSize: number;
  unit: string;
  rawMaterialInputs: {
    rawBatchId: string;
    herbName: string;
    quantityConsumedKg: number;
  }[];
  steps: ManufacturingStep[];
  status: 'PLANNED' | 'IN_PROCESSING' | 'COMPLETED' | 'CANCELLED';
  creationTxHash?: string;
}
```

### 4. `finishedProducts` Collection
```typescript
interface FinishedProductBatch {
  finishedProductBatchId: string; // e.g., FP-2026-9214
  productName: string;
  sku: string;
  manufacturingBatchId: string;
  sourceRawMaterialBatchIds: string[];
  totalRawMaterialKg: number;
  productionQuantity: number;
  unit: string;
  manufacturingDate: string;
  expiryDate: string;
  qualityStatus: 'PENDING_QA_REVIEW' | 'APPROVED' | 'REJECTED' | 'ON_HOLD' | 'RECALLED';
  verificationCode: string; // e.g., VRF-8924-1038
  qrStatus: 'ACTIVE' | 'REVOKED' | 'REPLACED';
  qaRecord?: FinishedProductQARecord;
  txHash?: string;
}
```

### 5. `adminAuditLogs` Collection
```typescript
interface AdminAuditLog {
  logId: string;
  actionType: 'ROLE_CHANGE' | 'ACCOUNT_SUSPENSION' | 'HOLD_PLACED' | 'HOLD_RELEASED' | 'RECALL_ISSUED' | 'QR_REVOKED' | 'QR_REPLACED' | 'BLOCKCHAIN_RECONCILIATION';
  actorId: string;
  actorName: string;
  actorEmail: string;
  targetEntityId: string;
  targetEntityType: 'USER' | 'BATCH' | 'FINISHED_PRODUCT' | 'QR_CODE' | 'BLOCKCHAIN';
  details: Record<string, any>;
  timestamp: string;
}
```

---

## User Roles, Dashboards, & Operational Workflows

FarmsGo features customized, dedicated user interfaces configured for each participant across the supply chain:

```mermaid
stateDiagram-v2
    [*] --> FarmerDashboard: Registered as Farmer
    FarmerDashboard --> NewBatch: Harvest & Geo-tag
    NewBatch --> TransferInitiation: Transfer to Collection Hub
    TransferInitiation --> CollectionHubDashboard: Dual Handshake Transfer
    CollectionHubDashboard --> LabTesting: Dispatch to Certified Lab
    LabTesting --> LaboratoryDashboard: Chemical & Microbial Assay
    LaboratoryDashboard --> QARawApproval: Deliver to Manufacturing Site
    QARawApproval --> QualityAssuranceDashboard: Pharmacopoeial Inspection
    QualityAssuranceDashboard --> ManufacturingDashboard: Release to Production
    ManufacturingDashboard --> ProcessingStages: Milling, Extraction, Blending
    ProcessingStages --> FinishedGoodsPackaging: Generate Finished Product Batch
    FinishedGoodsPackaging --> FinishedQAInspection: COA Assay Verification
    FinishedQAInspection --> QRCodeGeneration: Activate Public Verification QR
    QRCodeGeneration --> ConsumerVerificationPortal: Scan & Verify Authenticity
```

| Dashboard Screen | Intended Role | Core Functions & Views |
| :--- | :--- | :--- |
| **Farmer Dashboard** | Farmer / Wild Collector | Batch generation, GPS coordinate viewer, field image capture, local inventory overview, custody transfer dispatch. |
| **Collection Center Dashboard** | Aggregator / Hub Manager | Handshake transfer acceptance, packaging condition assessment, batch aggregation, lab dispatch. |
| **Laboratory Dashboard** | Analytical Chemist | Lab sample receipt, moisture/purity entry, Withanolide percentage assay, heavy metal screening, on-chain COA anchoring. |
| **QA Inspection Dashboard** | Quality Assurance Officer | Raw material release checks (API/IP standards), finished goods release testing, certificate issuance, lot disposition. |
| **Manufacturer Dashboard** | Production Manager | Recipe planning, raw material consumption tracking, step execution logging, yield calculation, finished product formulation. |
| **Consumer Verification Portal** | General Public / Retail Buyer | QR camera scanner, code lookup, full supply-chain timeline, origin map, on-chain hash validation badge. |
| **System Admin Dashboard** | Platform Administrator | Global batch metrics, emergency product recall controls, account suspension, audit log viewer, on-chain reconciler. |
| **KYC Admin Portal** | Compliance Officer | Farmer identity audit, government ID document review, land record verification, KYC approvals. |

---

## Security, Privacy, & Resilience Engineering

1. **Role-Based Access Control (RBAC)**:
   - Enforced client-side via React Context route guards and server-side via Firebase Security Rules.
   - Smart contract functions strictly protected by modifier checks (`onlyCurrentOwner`, `onlyPendingOwner`, `batchExists`).

2. **Privacy-Preserving Geolocation Obfuscation**:
   - High-precision GPS coordinates (6 decimal places, ~0.1m precision) are strictly restricted to authenticated stakeholders and administrative compliance officers to protect wild harvesting habitats and private farm landholdings.
   - The Public Consumer Portal projects sanitized regional location data (District and State level, e.g., *"Neemuch District, Madhya Pradesh, India"*) to safeguard agricultural locations while offering authentic origin proof.

3. **Graceful Web3 Degradation & Public Accessibility**:
   - The public verification portal requires **zero Web3 onboarding**. Consumers do not need browser extensions, wallets, or testnet tokens.
   - The application automatically routes queries through resilient JSON-RPC fallback nodes, parsing raw contract bytearrays into user-friendly verification indicators.

4. **Tamper-Evident Hold & Recall Propagation**:
   - In the event of agricultural pesticide detection or microbiological failure, an authorized QA Officer or Admin can place an immediate **Quality Hold** or **Product Recall**.
   - The public verification portal updates instantly: the verification badge displays a prominent warning alert, preventing consumers from consuming contaminated lots.

---

## Installation, Configuration, & Development Setup

### System Prerequisites
- **Node.js**: `v18.x` or higher
- **Package Manager**: `npm` (v9.x or higher)
- **Web3 Wallet**: [MetaMask](https://metamask.io/) browser extension (for writing on-chain transactions)
- **Testnet Tokens**: Free Sepolia ETH (available via [Google Cloud Web3 Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia))

### Repository Setup

1. **Clone Repository & Install Dependencies**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/blockchain-botanical-traceability.git
   cd blockchain-botanical-traceability
   npm install
   ```

2. **Environment Configuration (`.env`)**:
   Create a `.env` file in the root directory:
   ```env
   # Smart Contract Configuration (Sepolia Testnet)
   VITE_CONTRACT_ADDRESS=0x712b26955d9b4e38a184ff5f04a37a9d6e42b234

   # Backend API Configuration
   PORT=5000
   VITE_API_URL=http://localhost:5000

   # Firebase Configuration
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

3. **Running the Application**:
   Execute the concurrent start script to launch both the Express backend API and the Vite frontend:
   ```bash
   npm run start
   ```
   - **Frontend Application**: `http://localhost:5173`
   - **Backend Express API**: `http://localhost:5000`
   - **Public Verification Route**: `http://localhost:5173/verify`
   - **KYC Admin Portal**: `http://localhost:5173/kyc`
   - **System Admin Dashboard**: `http://localhost:5173/admin`

4. **Production Build & Compilation**:
   ```bash
   npm run build
   ```

---

## Future Roadmap & Enterprise Extensions

1. **IoT Sensor & Cold-Chain Telemetry Integration**:
   - Integration of BLE / Cellular IoT data loggers tracking temperature, relative humidity, and transit shock in real-time during inter-hub transport, triggering automated smart contract flags if temperature thresholds are breached.

2. **Digital Product Passport (DPP) / ERC-721 Tokenization**:
   - Minting unique ERC-721 or ERC-1155 Non-Fungible Tokens for finished product lots to comply with emerging European Union Digital Product Passport (EU DPP) standards.

3. **Zero-Knowledge Proofs (zk-SNARKs) for Proprietary Formulations**:
   - Enabling manufacturers to mathematically prove active botanical potency and solvent purity without revealing proprietary extraction ratios or patented processing parameters on a public ledger.

4. **Cross-Chain Interoperability (Polygon / Arbitrum / Base)**:
   - Migration or bridging of proof anchoring to Ethereum Layer-2 rollups to reduce mainnet anchoring costs to fractions of a cent per batch.

---

## Conclusion

The **FarmsGo (BotaniChain)** platform represents a comprehensive, production-ready solution to botanical authenticity and herbal supply chain transparency. By combining decentralized smart contracts, cryptographic data serialization, intuitive role-specific dashboards, and a frictionless public QR verification system, FarmsGo bridges ancient botanical heritage with state-of-the-art Web3 engineering.
