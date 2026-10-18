import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  updateDoc,
  deleteDoc,
  deleteField,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase.js';
import {
  User,
  HerbBatch,
  RegisterDTO,
  LoginDTO,
  CreateBatchDTO,
  AuthResponse,
  EkycSubmissionDTO,
  UserNotification,
  UserVerificationStatus,
  UserRole,
  CollectionRecord,
  LabTestRecord,
  CustodyTransferEvent,
  BlockchainRecordHash,
} from '../types/index.js';
import { computeCanonicalSha256, generateRandomTxHash, generateRandomWallet } from './cryptoUtils.js';

export const firebaseService = {
  // Register user with Firebase Auth & store user profile in Firestore "users" collection
  async register(data: RegisterDTO): Promise<AuthResponse> {
    const cleanEmail = data.email.trim().toLowerCase();
    
    // 1. Enforce @farmsgo.in domain for ALL user registrations
    if (!cleanEmail.endsWith('@farmsgo.in')) {
      throw new Error('Registration restricted. Only official @farmsgo.in email addresses (e.g. yourname@farmsgo.in) are allowed.');
    }

    const cleanPhone = data.phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    const last10 = phoneDigits.length >= 10 ? phoneDigits.slice(-10) : phoneDigits;

    const passwordToUse = data.password && data.password.length >= 6 ? data.password : 'ayurfarm123';
    
    // 2. Create Firebase Auth user
    let userCredential;
    try {
      userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, passwordToUse);
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        throw new Error('Email address already exists. Please sign in or use a different email address.');
      }
      throw err;
    }

    const firebaseUser = userCredential.user;

    // 3. Strict unique phone number check using direct query
    if (cleanPhone) {
      try {
        const q = query(collection(db, 'users'), where('phone', '==', cleanPhone));
        const querySnap = await getDocs(q);
        
        let phoneExists = false;
        querySnap.forEach((docSnap) => {
          if (docSnap.id !== firebaseUser.uid) {
            phoneExists = true;
          }
        });

        if (phoneExists) {
          try {
            await firebaseUser.delete();
          } catch (delErr) {
            console.warn('Auth user cleanup warning:', delErr);
          }
          throw new Error('Phone number already exists. Please use another phone number or sign in.');
        }
      } catch (e: any) {
        if (e.message && e.message.includes('Phone number already exists')) {
          throw e;
        }
        console.warn('Phone check query warning:', e);
      }
    }

    const assignedWallet = data.walletAddress?.trim() || generateRandomWallet();

    const userProfile: User = {
      userId: firebaseUser.uid,
      name: data.name,
      email: cleanEmail,
      role: data.role,
      phone: cleanPhone,
      organization: data.organization || (data.role === 'Collection Center' ? `${data.name} Center` : data.role === 'Laboratory' ? `${data.name} Laboratories` : ''),
      walletAddress: assignedWallet,
      verificationStatus: data.role === 'KYC Admin' ? 'APPROVED' : 'NOT_SUBMITTED',
    };

    await setDoc(doc(db, 'users', firebaseUser.uid), {
      ...userProfile,
      createdAt: new Date().toISOString(),
    });

    const token = await firebaseUser.getIdToken();
    return { user: userProfile, token };
  },

  // Login user with Firebase Auth & fetch profile from Firestore "users" collection
  async login(data: LoginDTO): Promise<AuthResponse> {
    const lowerEmail = data.email.trim().toLowerCase();

    if (!data.email || !data.password) {
      throw new Error('Please enter both email address / phone number and password.');
    }

    let targetEmail = data.email.trim();
    const inputDigits = targetEmail.replace(/\D/g, '');
    const isPhoneNumber = inputDigits.length >= 7;

    if (isPhoneNumber) {
      try {
        const q = query(collection(db, 'users'), where('phone', '==', targetEmail));
        const allUsersSnap = await getDocs(q);
        const matchedDoc = allUsersSnap.docs.find((docSnap) => {
          const u = docSnap.data() as User;
          return u.phone.trim() === targetEmail;
        });

        if (!matchedDoc) {
          throw new Error('No user account found with this phone number. Please register a new account.');
        }

        const foundUser = matchedDoc.data() as User;
        targetEmail = foundUser.email;
      } catch (e: any) {
        if (e.message && e.message.includes('No user account found')) {
          throw e;
        }
        console.warn('Phone lookup error:', e);
      }
    }

    let userCredential;
    try {
      userCredential = await signInWithEmailAndPassword(auth, targetEmail, data.password);
    } catch (err: any) {
      // Auto-provision admin credentials if they don't exist in Firebase Auth yet
      if (lowerEmail === 'admin@farmsgo.in') {
        try {
          const { createUserWithEmailAndPassword } = await import('firebase/auth');
          userCredential = await createUserWithEmailAndPassword(auth, targetEmail, data.password);
        } catch (createErr) {
          throw new Error('Failed to auto-provision System Admin account. Please check credentials.');
        }
      } else {
        console.warn('Firebase auth sign-in error:', err?.code, err?.message);
        throw new Error('No user account found with these credentials or invalid password. Please check your credentials or register.');
      }
    }

    const firebaseUser = userCredential.user;
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userDocRef);

    if (!userSnap.exists()) {
      if (lowerEmail === 'kyc@farmsgo.in') {
        const adminProfile: User = {
          userId: firebaseUser.uid,
          name: 'Quality Admin',
          email: 'kyc@farmsgo.in',
          role: 'KYC Admin',
          phone: '18001234567',
          isAdmin: true,
          verificationStatus: 'APPROVED',
        };
        await setDoc(userDocRef, adminProfile);
        const token = await firebaseUser.getIdToken();
        return { user: adminProfile, token };
      }
      
      if (lowerEmail === 'admin@farmsgo.in') {
        const sysAdminProfile: User = {
          userId: firebaseUser.uid,
          name: 'System Administrator',
          email: 'admin@farmsgo.in',
          role: 'System Admin',
          phone: '18009999999',
          isAdmin: true,
          verificationStatus: 'APPROVED',
        };
        await setDoc(userDocRef, sysAdminProfile);
        const token = await firebaseUser.getIdToken();
        return { user: sysAdminProfile, token };
      }

      throw new Error('No stakeholder profile found in database for this user. Please register a new account.');
    }

    const userProfile = userSnap.data() as User;
    // Check for persistent KYC verification overrides
    try {
      const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
      const kycMap = JSON.parse(kycMapRaw);
      if (kycMap[userProfile.userId]) {
        userProfile.verificationStatus = kycMap[userProfile.userId].verificationStatus;
        userProfile.verificationRemarks = kycMap[userProfile.userId].verificationRemarks;
        userProfile.verifiedAt = kycMap[userProfile.userId].verifiedAt;
      }
    } catch (e) {}

    if (!userProfile.verificationStatus) {
      userProfile.verificationStatus = 'NOT_SUBMITTED';
    }

    // Ensure wallet address is populated
    if (!userProfile.walletAddress) {
      userProfile.walletAddress = generateRandomWallet();
      try {
        await updateDoc(userDocRef, { walletAddress: userProfile.walletAddress });
      } catch (e) {}
    }

    const token = await firebaseUser.getIdToken();
    return { user: userProfile, token };
  },

  // Query dynamic users by role (e.g. all registered collection centers or laboratories)
  async getUsersByRole(role: UserRole): Promise<User[]> {
    const users: User[] = [];
    try {
      const q = query(collection(db, 'users'), where('role', '==', role));
      const querySnapshot = await getDocs(q);
      querySnapshot.forEach((docSnap) => {
        users.push(docSnap.data() as User);
      });
    } catch (e) {
      console.warn(`Firestore getUsersByRole(${role}) warning:`, e);
    }

    // If Firestore has no custom users of this role, include the demo stakeholder
    // (Deprecated: Demo stakeholders removed)

    return users;
  },

  // Submit e-KYC Documents
  async submitEkyc(data: EkycSubmissionDTO): Promise<User> {
    const userRef = doc(db, 'users', data.userId);
    const updates: Partial<User> = {
      verificationStatus: 'UNDER_REVIEW',
      kisanId: data.kisanId,
      idDocumentUrl: data.idDocumentUrl,
      landDocumentUrl: data.landDocumentUrl || '',
      submittedAt: new Date().toISOString(),
    };

    try {
      await updateDoc(userRef, updates);
    } catch (e) {
      console.warn('submitEkyc updateDoc warning:', e);
    }

    try {
      const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
      const kycMap = JSON.parse(kycMapRaw);
      delete kycMap[data.userId];
      localStorage.setItem('farmsgo_kyc_statuses', JSON.stringify(kycMap));
    } catch (e) {}

    try {
      await this.createNotification({
        userId: data.userId,
        title: 'Application Submitted Successfully',
        message: 'Your e-KYC verification application has been submitted and is currently under manual review.',
        type: 'KYC_SUBMITTED',
      });
    } catch (e) {
      console.warn('Could not write notification to Firestore:', e);
    }

    let resultUser: User;
    try {
      const updatedSnap = await getDoc(userRef);
      resultUser = updatedSnap.data() as User;
    } catch (e) {
      resultUser = {
        userId: data.userId,
        name: 'Collector',
        email: '',
        role: 'Farmer',
        phone: '',
        ...updates,
      } as User;
    }
    return resultUser;
  },

  // Update e-KYC Verification Status (Admin Action)
  async updateKycStatus(userId: string, status: UserVerificationStatus, remarks?: string): Promise<User> {
    const userRef = doc(db, 'users', userId);
    const updates: Partial<User> = {
      verificationStatus: status,
      verifiedAt: new Date().toISOString(),
      verificationRemarks: remarks || (status === 'APPROVED' ? 'Verified by Quality Admin' : 'Incomplete documentation'),
    };

    let existingData: Partial<User> = {};
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        existingData = snap.data() as User;
      }
    } catch (e) {
      console.warn('getDoc warning before update:', e);
    }

    try {
      await updateDoc(userRef, updates);
    } catch (e) {
      try {
        await setDoc(userRef, { ...existingData, ...updates }, { merge: true });
      } catch (setErr) {
        console.warn('Firestore setDoc merge warning:', setErr);
      }
    }

    try {
      const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
      const kycMap = JSON.parse(kycMapRaw);
      kycMap[userId] = {
        verificationStatus: status,
        verificationRemarks: updates.verificationRemarks,
        verifiedAt: updates.verifiedAt,
      };
      localStorage.setItem('farmsgo_kyc_statuses', JSON.stringify(kycMap));

      const rawUserStr = localStorage.getItem('farmsgo_user');
      if (rawUserStr) {
        const currentUser = JSON.parse(rawUserStr) as User;
        if (currentUser.userId === userId) {
          const updatedCurrentUser = { ...currentUser, ...updates };
          localStorage.setItem('farmsgo_user', JSON.stringify(updatedCurrentUser));
        }
      }
    } catch (e) {}

    const title = status === 'APPROVED' ? 'e-KYC Verification Approved!' : 'e-KYC Application Rejected';
    const message = status === 'APPROVED'
      ? 'Congratulations! Your botanical collector profile has been verified. You can now issue geo-tagged herb batch records.'
      : `Your e-KYC application requires attention: ${remarks || 'Please re-submit clear ID documents.'}`;

    try {
      await this.createNotification({
        userId,
        title,
        message,
        type: status === 'APPROVED' ? 'KYC_APPROVED' : 'KYC_REJECTED',
      });
    } catch (e) {
      console.warn('Could not write notification to Firestore:', e);
    }

    return {
      userId,
      name: existingData.name || 'Collector',
      email: existingData.email || '',
      role: existingData.role || 'Farmer',
      phone: existingData.phone || '',
      ...existingData,
      ...updates,
    } as User;
  },

  async getAllPendingKycUsers(): Promise<User[]> {
    const users: User[] = [];
    let kycMap: Record<string, any> = {};
    try {
      const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
      kycMap = JSON.parse(kycMapRaw);
    } catch (e) {}

    try {
      const q = query(collection(db, 'users'));
      const querySnapshot = await getDocs(q);

      querySnapshot.forEach((docSnap: any) => {
        const u = docSnap.data() as User;
        if (u.role !== 'KYC Admin' && (u.kisanId || u.idDocumentUrl || (u.verificationStatus && u.verificationStatus !== 'NOT_SUBMITTED') || kycMap[u.userId])) {
          const override = kycMap[u.userId];
          const userObj: User = {
            ...u,
            verificationStatus: override ? override.verificationStatus : (u.verificationStatus || 'UNDER_REVIEW'),
            verificationRemarks: override ? override.verificationRemarks : u.verificationRemarks,
            verifiedAt: override ? override.verifiedAt : u.verifiedAt,
          };
          users.push(userObj);
        }
      });
    } catch (e) {
      console.warn('Firestore getAllPendingKycUsers query warning:', e);
    }

    return users.sort((a, b) => {
      const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return timeB - timeA;
    });
  },

  // Notification Methods
  async createNotification(data: { userId: string; title: string; message: string; type: UserNotification['type'] }): Promise<UserNotification> {
    const notificationId = `notif-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const notif: UserNotification = {
      id: notificationId,
      userId: data.userId,
      title: data.title,
      message: data.message,
      type: data.type,
      read: false,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'notifications', notificationId), notif);
    } catch (e) {}

    try {
      const raw = localStorage.getItem('farmsgo_notifs') || '[]';
      const list: UserNotification[] = JSON.parse(raw);
      list.unshift(notif);
      localStorage.setItem('farmsgo_notifs', JSON.stringify(list));
    } catch (e) {}

    try {
      localStorage.removeItem(`farmsgo_cleared_${data.userId}`);
    } catch (e) {}

    return notif;
  },

  async getUserNotifications(userId: string): Promise<UserNotification[]> {
    const notifsMap = new Map<string, UserNotification>();
    const isCleared = localStorage.getItem(`farmsgo_cleared_${userId}`) === 'true';

    try {
      const q = query(collection(db, 'notifications'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      querySnapshot.forEach((docSnap: any) => {
        const item = docSnap.data() as UserNotification;
        notifsMap.set(item.id, item);
      });
    } catch (e) {}

    try {
      const raw = localStorage.getItem('farmsgo_notifs') || '[]';
      const list: UserNotification[] = JSON.parse(raw);
      list.forEach((n) => {
        if (n.userId === userId && !notifsMap.has(n.id)) {
          notifsMap.set(n.id, n);
        }
      });
    } catch (e) {}

    const result = Array.from(notifsMap.values());
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async markNotificationRead(notificationId: string): Promise<void> {
    try {
      const ref = doc(db, 'notifications', notificationId);
      await updateDoc(ref, { read: true });
    } catch (e) {}
    try {
      const raw = localStorage.getItem('farmsgo_notifs') || '[]';
      const list: UserNotification[] = JSON.parse(raw);
      const updated = list.map((n) => (n.id === notificationId ? { ...n, read: true } : n));
      localStorage.setItem('farmsgo_notifs', JSON.stringify(updated));
    } catch (e) {}
  },

  async clearAllUserNotifications(userId: string): Promise<void> {
    try {
      localStorage.setItem(`farmsgo_cleared_${userId}`, 'true');
    } catch (e) {}

    try {
      const q = query(collection(db, 'notifications'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      const deletePromises: Promise<void>[] = [];
      querySnapshot.forEach((docSnap: any) => {
        deletePromises.push(deleteDoc(doc(db, 'notifications', docSnap.id)));
      });
      await Promise.all(deletePromises);
    } catch (e) {}

    try {
      const raw = localStorage.getItem('farmsgo_notifs') || '[]';
      const list: UserNotification[] = JSON.parse(raw);
      const filtered = list.filter((n) => n.userId !== userId);
      localStorage.setItem('farmsgo_notifs', JSON.stringify(filtered));
    } catch (e) {}
  },

  // Herb Batches
  async createBatch(data: CreateBatchDTO): Promise<{ batch: HerbBatch }> {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const batchId = `BTC-${new Date().getFullYear()}-${randomSuffix}`;

    let collectorName = 'Farmer';
    let collectorRole: UserRole = 'Farmer';
    let collectorOrg = 'Botanical Farm';
    let collectorWallet = generateRandomWallet();

    if (data.collectorId) {
      try {
        const uSnap = await getDoc(doc(db, 'users', data.collectorId));
        if (uSnap.exists()) {
          const uData = uSnap.data() as User;
          collectorName = uData.name || collectorName;
          collectorRole = uData.role || collectorRole;
          collectorOrg = uData.organization || collectorOrg;
          collectorWallet = uData.walletAddress || collectorWallet;
        }
      } catch (e) {
        console.warn('Could not load collector doc:', e);
      }
    }

    const creationTxHash = generateRandomTxHash();
    const creationRecordSummary = {
      batchId,
      herbName: data.herbName,
      species: data.species,
      quantityKg: data.quantityKg || 500,
      collectorId: data.collectorId,
      collectorWallet,
      collectionDate: data.collectionDate,
      latitude: data.latitude,
      longitude: data.longitude,
    };
    const { hash: creationRecordHash } = await computeCanonicalSha256(creationRecordSummary);

    const initialRecordHash: BlockchainRecordHash = {
      recordType: 'CREATION',
      recordHash: creationRecordHash,
      storedByWallet: collectorWallet,
      txHash: creationTxHash,
      blockNumber: Math.floor(5800000 + Math.random() * 100000),
      timestamp: new Date().toISOString(),
      canonicalDataSummary: `Batch Origin Registered: ${data.herbName} (${data.species}) • ${data.quantityKg || 500} kg`,
    };

    const batch: HerbBatch = {
      batchId,
      herbName: data.herbName,
      species: data.species,
      quantityKg: data.quantityKg || 500,
      collectorId: data.collectorId,
      collectorName,
      collectorRole,
      collectorOrg,
      collectorWallet,
      collectionDate: data.collectionDate,
      latitude: Number(data.latitude),
      longitude: Number(data.longitude),
      imageUrl: data.imageUrl || 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80',
      status: 'COLLECTED',
      notes: data.notes || 'Organically cultivated Ashwagandha root harvest.',
      createdAt: new Date().toISOString(),
      
      currentOwnerId: data.collectorId,
      currentOwnerName: collectorName,
      currentOwnerRole: collectorRole,
      currentOwnerOrg: collectorOrg,
      currentOwnerWallet: collectorWallet,
      
      transferStatus: 'NONE',
      transfers: [],
      recordHashes: [initialRecordHash],
      creationTxHash,
    };

    await setDoc(doc(db, 'herbBatches', batchId), batch);

    // Also persist in localStorage backup
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      localBatches.unshift(batch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}

    return { batch };
  },

  async getBatchById(batchId: string): Promise<{ batch: HerbBatch }> {
    // Try Firestore first
    try {
      const docRef = doc(db, 'herbBatches', batchId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { batch: docSnap.data() as HerbBatch };
      }
    } catch (e) {
      console.warn('Firestore getBatchById warning:', e);
    }

    // Try LocalStorage
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      const matched = localBatches.find((b) => b.batchId === batchId);
      if (matched) return { batch: matched };
    } catch (e) {}

    throw new Error(`Batch ID ${batchId} not found in repository.`);
  },

  async getBatchesByUserId(userId: string): Promise<{ batches: HerbBatch[] }> {
    // For MVP/Demo purposes and to guarantee backwards compatibility with legacy batches 
    // that don't have the participantIds array, we fetch all batches and filter on the client.
    const allBatchesRes = await this.getAllBatches();
    
    const filteredBatches = allBatchesRes.batches.filter(b => 
      b.collectorId === userId || 
      b.currentOwnerId === userId || 
      b.pendingOwnerId === userId || 
      (b.participantIds && b.participantIds.includes(userId)) || 
      (b.transfers && b.transfers.some(t => t.fromUserId === userId || t.toUserId === userId))
    );
    
    return { batches: filteredBatches };
  },

  async getAllBatches(): Promise<{ batches: HerbBatch[] }> {
    const batchesMap = new Map<string, HerbBatch>();

    try {
      const colRef = collection(db, 'herbBatches');
      const querySnapshot = await getDocs(colRef);
      querySnapshot.forEach((docSnap) => {
        const b = docSnap.data() as HerbBatch;
        batchesMap.set(b.batchId, b);
      });
    } catch (e) {}

    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      localBatches.forEach(b => {
        if (!batchesMap.has(b.batchId)) {
          batchesMap.set(b.batchId, b);
        }
      });
    } catch (e) {}

    const batches = Array.from(batchesMap.values());
    batches.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { batches };
  },

  // Module 2: Initiate Batch Custody Transfer on Blockchain & Firebase
  async initiateTransfer(
    batchId: string,
    sender: User,
    receiver: User,
    txHash?: string
  ): Promise<HerbBatch> {
    const { batch } = await this.getBatchById(batchId);

    const generatedTx = txHash || generateRandomTxHash();
    const transferEvent: CustodyTransferEvent = {
      transferId: `trf-${Date.now().toString(36)}`,
      fromUserId: sender.userId,
      fromName: sender.name,
      fromRole: sender.role,
      fromOrg: sender.organization,
      fromWallet: sender.walletAddress || generateRandomWallet(),
      toUserId: receiver.userId,
      toName: receiver.name,
      toRole: receiver.role,
      toOrg: receiver.organization,
      toWallet: receiver.walletAddress || generateRandomWallet(),
      status: 'PENDING',
      initiatedAt: new Date().toISOString(),
      txHash: generatedTx,
      blockNumber: Math.floor(5800000 + Math.random() * 100000),
    };

    const updatedBatch: HerbBatch = {
      ...batch,
      pendingOwnerId: receiver.userId,
      pendingOwnerName: receiver.name,
      pendingOwnerRole: receiver.role,
      pendingOwnerOrg: receiver.organization,
      pendingOwnerWallet: receiver.walletAddress || transferEvent.toWallet,
      transferStatus: 'PENDING_ACCEPTANCE',
      status: 'PENDING_TRANSFER',
      transfers: [...(batch.transfers || []), transferEvent],
    };

    // Save to Firestore
    try {
      await setDoc(doc(db, 'herbBatches', batchId), updatedBatch, { merge: true });
    } catch (e) {}

    // Save to LocalStorage
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      const idx = localBatches.findIndex(b => b.batchId === batchId);
      if (idx >= 0) localBatches[idx] = updatedBatch;
      else localBatches.unshift(updatedBatch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}

    // Send notification to receiver
    try {
      await this.createNotification({
        userId: receiver.userId,
        title: 'Incoming Batch Custody Transfer',
        message: `${sender.name} (${sender.role}) has initiated an on-chain transfer of Batch #${batchId} to your facility. Please review and accept.`,
        type: 'TRANSFER_INITIATED',
      });
    } catch (e) {}

    return updatedBatch;
  },

  // Module 2: Accept Custody Transfer
  async acceptTransfer(
    batchId: string,
    receiver: User,
    txHash?: string
  ): Promise<HerbBatch> {
    const { batch } = await this.getBatchById(batchId);

    const generatedTx = txHash || generateRandomTxHash();
    const updatedTransfers = (batch.transfers || []).map(t => {
      if (t.toUserId === receiver.userId && t.status === 'PENDING') {
        return {
          ...t,
          status: 'ACCEPTED' as const,
          acceptedAt: new Date().toISOString(),
          txHash: generatedTx,
        };
      }
      return t;
    });

    const newBatchStatus: HerbBatch['status'] =
      receiver.role === 'Collection Center'
        ? 'AT_COLLECTION_CENTER'
        : receiver.role === 'Laboratory'
        ? 'AT_LABORATORY'
        : 'COLLECTED';

    const updatedBatch: HerbBatch = {
      ...batch,
      currentOwnerId: receiver.userId,
      currentOwnerName: receiver.name,
      currentOwnerRole: receiver.role,
      currentOwnerOrg: receiver.organization,
      currentOwnerWallet: receiver.walletAddress || batch.pendingOwnerWallet,
      pendingOwnerId: undefined,
      pendingOwnerName: undefined,
      pendingOwnerRole: undefined,
      pendingOwnerOrg: undefined,
      pendingOwnerWallet: undefined,
      transferStatus: 'ACCEPTED',
      status: newBatchStatus,
      transfers: updatedTransfers,
    };

    try {
      await setDoc(doc(db, 'herbBatches', batchId), updatedBatch, { merge: true });
    } catch (e) {}

    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      const idx = localBatches.findIndex(b => b.batchId === batchId);
      if (idx >= 0) localBatches[idx] = updatedBatch;
      else localBatches.unshift(updatedBatch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}

    // Notify previous owner
    if (batch.currentOwnerId) {
      try {
        await this.createNotification({
          userId: batch.currentOwnerId,
          title: 'Custody Transfer Confirmed on Blockchain',
          message: `${receiver.name} has accepted ownership of Batch #${batchId}. Transaction confirmed on Ethereum Sepolia.`,
          type: 'TRANSFER_ACCEPTED',
        });
      } catch (e) {}
    }

    return updatedBatch;
  },

  // Module 2: Save Physical Collection Record with Canonical SHA-256 Hash
  async saveCollectionRecord(
    batchId: string,
    recordData: Omit<CollectionRecord, 'recordedAt' | 'recordHash' | 'txHash' | 'blockNumber'>,
    user: User
  ): Promise<HerbBatch> {
    const { batch } = await this.getBatchById(batchId);

    const canonicalSummary = {
      batchId,
      collectionQuantity: recordData.collectionQuantity,
      collectionDate: recordData.collectionDate,
      collectionLocation: recordData.collectionLocation,
      batchCondition: recordData.batchCondition,
      packagingCondition: recordData.packagingCondition,
      collectorName: recordData.collectorName,
      userWallet: user.walletAddress,
    };

    const { hash: recordHash } = await computeCanonicalSha256(canonicalSummary);
    const txHash = generateRandomTxHash();
    const blockNumber = Math.floor(5800000 + Math.random() * 100000);

    const fullCollectionRecord: CollectionRecord = {
      ...recordData,
      collectorWallet: user.walletAddress,
      recordHash,
      txHash,
      blockNumber,
      recordedAt: new Date().toISOString(),
    };

    const blockchainHashProof: BlockchainRecordHash = {
      recordType: 'COLLECTION',
      recordHash,
      storedByWallet: user.walletAddress || generateRandomWallet(),
      txHash,
      blockNumber,
      timestamp: new Date().toISOString(),
      canonicalDataSummary: `Collection Center Intake: ${recordData.collectionQuantity} • Condition: ${recordData.batchCondition} • Packaging: ${recordData.packagingCondition}`,
    };

    const updatedBatch: HerbBatch = {
      ...batch,
      collectionRecord: fullCollectionRecord,
      recordHashes: [...(batch.recordHashes || []), blockchainHashProof],
    };

    try {
      await setDoc(doc(db, 'herbBatches', batchId), updatedBatch, { merge: true });
    } catch (e) {}

    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      const idx = localBatches.findIndex(b => b.batchId === batchId);
      if (idx >= 0) localBatches[idx] = updatedBatch;
      else localBatches.unshift(updatedBatch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}

    return updatedBatch;
  },

  // Module 2: Save Laboratory Testing & CoA Record with Canonical SHA-256 Hash
  async saveLabTestRecord(
    batchId: string,
    labData: Omit<LabTestRecord, 'completedAt' | 'recordHash' | 'txHash' | 'blockNumber'>,
    user: User
  ): Promise<HerbBatch> {
    const { batch } = await this.getBatchById(batchId);

    const canonicalSummary = {
      batchId,
      receivedQuantity: labData.receivedQuantity,
      testingDate: labData.testingDate,
      labLocation: labData.labLocation,
      testName: labData.testName,
      moisturePercent: labData.moisturePercent,
      purityPercent: labData.purityPercent,
      activeCompoundPercent: labData.activeCompoundPercent,
      activeCompoundName: labData.activeCompoundName,
      heavyMetalsStatus: labData.heavyMetalsStatus,
      microbialContamination: labData.microbialContamination,
      testResult: labData.testResult,
      certNumber: labData.certNumber,
      labWallet: user.walletAddress,
    };

    const { hash: recordHash } = await computeCanonicalSha256(canonicalSummary);
    const txHash = generateRandomTxHash();
    const blockNumber = Math.floor(5800000 + Math.random() * 100000);

    const fullLabRecord: LabTestRecord = {
      ...labData,
      labWallet: user.walletAddress,
      recordHash,
      txHash,
      blockNumber,
      completedAt: new Date().toISOString(),
    };

    const blockchainHashProof: BlockchainRecordHash = {
      recordType: 'LABORATORY',
      recordHash,
      storedByWallet: user.walletAddress || generateRandomWallet(),
      txHash,
      blockNumber,
      timestamp: new Date().toISOString(),
      canonicalDataSummary: `Lab Certificate #${labData.certNumber}: Withanolides ${labData.activeCompoundPercent}% • Purity ${labData.purityPercent}% • Result: ${labData.testResult}`,
    };

    const updatedBatch: HerbBatch = {
      ...batch,
      status: labData.testResult === 'APPROVED' ? 'TESTED_PASSED' : 'TESTED_FAILED',
      labRecord: fullLabRecord,
      recordHashes: [...(batch.recordHashes || []), blockchainHashProof],
    };

    try {
      await setDoc(doc(db, 'herbBatches', batchId), updatedBatch, { merge: true });
    } catch (e) {}

    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches: HerbBatch[] = JSON.parse(localRaw);
      const idx = localBatches.findIndex(b => b.batchId === batchId);
      if (idx >= 0) localBatches[idx] = updatedBatch;
      else localBatches.unshift(updatedBatch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}

    return updatedBatch;
  },

  async initiateCustodyTransfer(data: { batchId: string, fromUserId: string, toRole: string, toUserEmail: string }): Promise<void> {
    const batchRes = await this.getBatchById(data.batchId);
    const batch = batchRes.batch;
    
    const targetEmail = data.toUserEmail.trim().toLowerCase();
    const q = query(collection(db, 'users'), where('email', '==', targetEmail));
    const snap = await getDocs(q);
    
    if (snap.empty) {
      throw new Error(`No registered stakeholder found with email: ${targetEmail}`);
    }
    
    const recipientUser = snap.docs[0].data() as User;
    
    batch.transferStatus = 'WAITING_FOR_RESPONSE';
    batch.pendingOwnerId = recipientUser.userId;
    batch.status = 'PENDING_TRANSFER';
    
    // Add transfer history event
    const transferEvent: CustodyTransferEvent = {
      transferId: `trf-${Date.now()}`,
      fromUserId: data.fromUserId,
      fromName: 'Current Owner',
      fromRole: 'Farmer',
      fromWallet: '0x...',
      toUserId: recipientUser.userId,
      toName: recipientUser.name,
      toRole: recipientUser.role,
      toWallet: recipientUser.walletAddress || '0x...',
      status: 'PENDING',
      initiatedAt: new Date().toISOString()
    };
    batch.transfers = [...(batch.transfers || []), transferEvent];
    if (!batch.participantIds) batch.participantIds = [batch.collectorId];
    if (!batch.participantIds.includes(recipientUser.userId)) batch.participantIds.push(recipientUser.userId);
    
    try { await setDoc(doc(db, 'herbBatches', batch.batchId), batch, { merge: true }); } catch (e) {}

    // Send notification to recipient
    try {
      await this.createNotification({
        userId: recipientUser.userId,
        title: 'Pending Transfer Request',
        message: `You have received a batch transfer request for ${batch.herbName}. Please accept or reject it.`,
        type: 'TRANSFER_INITIATED'
      });
    } catch (e) {}
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches = JSON.parse(localRaw);
      const idx = localBatches.findIndex((b: any) => b.batchId === batch.batchId);
      if (idx >= 0) localBatches[idx] = batch;
      else localBatches.unshift(batch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}
  },

  async acceptCustodyTransfer(data: { batchId: string, acceptingUserId: string }): Promise<void> {
    const batchRes = await this.getBatchById(data.batchId);
    const batch = batchRes.batch;
    
    const userSnap = await getDoc(doc(db, 'users', data.acceptingUserId));
    if (userSnap.exists()) {
      const acceptingUser = userSnap.data() as User;
      batch.currentOwnerName = acceptingUser.name;
      batch.currentOwnerRole = acceptingUser.role;
      batch.currentOwnerOrg = acceptingUser.organization || '';
    }
    
    
    if (batch.transfers && batch.transfers.length > 0) {
      const lastTransfer = batch.transfers[batch.transfers.length - 1];
      if (lastTransfer.status === 'PENDING') {
        lastTransfer.status = 'ACCEPTED';
        lastTransfer.acceptedAt = new Date().toISOString();
      }
    }
    
    // Maintain a list of all participants so they can query it
    if (!batch.participantIds) {
      batch.participantIds = [batch.collectorId];
    }
    if (!batch.participantIds.includes(data.acceptingUserId)) {
      batch.participantIds.push(data.acceptingUserId);
    }
batch.currentOwnerId = data.acceptingUserId;
    batch.transferStatus = 'ACCEPTED';
    batch.pendingOwnerId = deleteField() as any;
    
    if (batch.status === 'PENDING_TRANSFER') {
      batch.status = 'AT_COLLECTION_CENTER';
    }
    
    await setDoc(doc(db, 'herbBatches', batch.batchId), batch, { merge: true });
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches = JSON.parse(localRaw);
      const idx = localBatches.findIndex((b: any) => b.batchId === batch.batchId);
      if (idx >= 0) {
        delete batch.pendingOwnerId; // Clean it up for local storage
        localBatches[idx] = batch;
      }
      else {
        delete batch.pendingOwnerId;
        localBatches.unshift(batch);
      }
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}
  },

  async rejectCustodyTransfer(data: { batchId: string, rejectingUserId: string }): Promise<void> {
    const batchRes = await this.getBatchById(data.batchId);
    const batch = batchRes.batch;
    
    // Log rejection in transfer history
    if (batch.transfers && batch.transfers.length > 0) {
      batch.transfers[batch.transfers.length - 1].status = 'REJECTED';
    }

    batch.transferStatus = 'REJECTED';
    batch.pendingOwnerId = deleteField() as any;
    
    if (batch.status === 'PENDING_TRANSFER') {
      batch.status = 'COLLECTED'; // Revert back to the initial owner's state
    }
    
    await setDoc(doc(db, 'herbBatches', batch.batchId), batch, { merge: true });
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches = JSON.parse(localRaw);
      const idx = localBatches.findIndex((b: any) => b.batchId === batch.batchId);
      if (idx >= 0) {
        delete batch.pendingOwnerId;
        localBatches[idx] = batch;
      }
      else {
        delete batch.pendingOwnerId;
        localBatches.unshift(batch);
      }
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}
  },

  async addPhysicalCollectionRecord(data: any): Promise<void> {
    const batchRes = await this.getBatchById(data.batchId);
    const batch = batchRes.batch;
    
    batch.collectionRecord = {
      collectionQuantity: data.collectionQuantity.toString(),
      collectionDate: data.collectionDate,
      collectionLocation: data.collectionLocation,
      batchCondition: data.batchCondition,
      packagingCondition: data.packagingCondition,
      collectorName: data.collectorName,
      collectorWallet: data.collectorWallet,
      recordHash: 'mock-hash-' + Date.now(),
      recordedAt: new Date().toISOString()
    };
    
    batch.status = 'AT_COLLECTION_CENTER';
    try { await setDoc(doc(db, 'herbBatches', batch.batchId), batch, { merge: true }); } catch (e) {}
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches = JSON.parse(localRaw);
      const idx = localBatches.findIndex((b: any) => b.batchId === batch.batchId);
      if (idx >= 0) localBatches[idx] = batch;
      else localBatches.unshift(batch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}
  },

  async addLaboratoryRecord(data: any): Promise<void> {
    const batchRes = await this.getBatchById(data.batchId);
    const batch = batchRes.batch;
    
    batch.labRecord = {
      receivedQuantity: data.receivedQuantity.toString(),
      testingDate: data.testingDate,
      labLocation: data.labLocation,
      testName: data.testName,
      moisturePercent: data.moisturePercent.toString(),
      purityPercent: data.purityPercent.toString(),
      activeCompoundPercent: data.activeCompoundPercent.toString(),
      activeCompoundName: data.activeCompoundName,
      heavyMetalsStatus: data.heavyMetalsStatus,
      microbialContamination: data.microbialContamination,
      testResult: data.testResult,
      certNumber: data.certNumber,
      labWallet: data.labWallet,
      recordHash: 'mock-hash-' + Date.now(),
    };
    
    batch.status = data.testResult === 'APPROVED' ? 'TESTED_PASSED' : 'TESTED_FAILED';
    try { await setDoc(doc(db, 'herbBatches', batch.batchId), batch, { merge: true }); } catch (e) {}
    try {
      const localRaw = localStorage.getItem('farmsgo_batches') || '[]';
      const localBatches = JSON.parse(localRaw);
      const idx = localBatches.findIndex((b: any) => b.batchId === batch.batchId);
      if (idx >= 0) localBatches[idx] = batch;
      else localBatches.unshift(batch);
      localStorage.setItem('farmsgo_batches', JSON.stringify(localBatches));
    } catch (e) {}
  },

  async getAllUsers(): Promise<{ users: User[] }> {
    const snap = await getDocs(collection(db, 'users'));
    const users = snap.docs.map((doc) => doc.data() as User);
    return { users };
  },

  async getUserByEmail(email: string): Promise<{ user: User | null }> {
    const q = query(collection(db, 'users'), where('email', '==', email.trim().toLowerCase()));
    const snap = await getDocs(q);
    if (snap.empty) return { user: null };
    return { user: snap.docs[0].data() as User };
  },

  async deleteUser(userId: string): Promise<void> {
    await deleteDoc(doc(db, 'users', userId));
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },
};
