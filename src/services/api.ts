import { firebaseService } from './firebaseService.js';
import {
  User,
  HerbBatch,
  RegisterDTO,
  LoginDTO,
  CreateBatchDTO,
  AuthResponse,
} from '../types/index.js';

export const apiService = {
  // Authentication APIs using Live Firebase Auth & Firestore
  async register(data: RegisterDTO): Promise<AuthResponse> {
    return await firebaseService.register(data);
  },

  async login(data: LoginDTO): Promise<AuthResponse> {
    return await firebaseService.login(data);
  },

  async getAllUsers(): Promise<{ users: User[] }> {
    return await firebaseService.getAllUsers();
  },

  async getUserByEmail(email: string): Promise<{ user: User | null }> {
    return await firebaseService.getUserByEmail(email);
  },

  async deleteUser(userId: string): Promise<void> {
    return await firebaseService.deleteUser(userId);
  },

  // Herb Batch APIs using Live Firestore ONLY
  async createBatch(data: CreateBatchDTO): Promise<{ batch: HerbBatch }> {
    return await firebaseService.createBatch(data);
  },

  async getBatchById(batchId: string): Promise<{ batch: HerbBatch }> {
    return await firebaseService.getBatchById(batchId);
  },

  async getBatchesByUserId(userId: string): Promise<{ batches: HerbBatch[] }> {
    return await firebaseService.getBatchesByUserId(userId);
  },

  async getAllBatches(): Promise<{ batches: HerbBatch[] }> {
    return await firebaseService.getAllBatches();
  },

  async initiateCustodyTransfer(data: { batchId: string, fromUserId: string, toRole: string, toUserEmail: string }): Promise<void> {
    return await firebaseService.initiateCustodyTransfer(data);
  },

  async acceptCustodyTransfer(data: { batchId: string, acceptingUserId: string }): Promise<void> {
    return await firebaseService.acceptCustodyTransfer(data);
  },

  async rejectCustodyTransfer(data: { batchId: string, rejectingUserId: string }): Promise<void> {
    return await firebaseService.rejectCustodyTransfer(data);
  },

  async addPhysicalCollectionRecord(data: any, user: any): Promise<void> {
    const batchId = data.batchId;
    const recordData = { ...data };
    delete recordData.batchId;
    await firebaseService.saveCollectionRecord(batchId, recordData, user);
  },

  async addLaboratoryRecord(data: any, user: any): Promise<void> {
    const batchId = data.batchId;
    const recordData = { ...data };
    delete recordData.batchId;
    await firebaseService.saveLabTestRecord(batchId, recordData, user);
  },
};
