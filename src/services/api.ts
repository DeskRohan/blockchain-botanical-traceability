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

  async getUserById(userId: string): Promise<{ user: User | null }> {
    const user = await firebaseService.getUserById(userId);
    return { user };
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

  // Module 3: Quality Assurance & Manufacturing APIs
  async saveRawMaterialQAInspection(batchId: string, inspectionData: any, inspector: any) {
    return await firebaseService.saveRawMaterialQAInspection(batchId, inspectionData, inspector);
  },

  async getAllQualityInspections() {
    return await firebaseService.getAllQualityInspections();
  },

  async createManufacturingBatch(data: any) {
    return await firebaseService.createManufacturingBatch(data);
  },

  async addManufacturingStep(mfgBatchId: string, stepData: any, user: any) {
    return await firebaseService.addManufacturingStep(mfgBatchId, stepData, user);
  },

  async getAllManufacturingBatches() {
    return await firebaseService.getAllManufacturingBatches();
  },

  async getManufacturingBatchesByManufacturer(userId: string) {
    return await firebaseService.getManufacturingBatchesByManufacturer(userId);
  },

  async getManufacturingBatchById(mfgBatchId: string) {
    return await firebaseService.getManufacturingBatchById(mfgBatchId);
  },

  async createFinishedProductBatch(data: any) {
    return await firebaseService.createFinishedProductBatch(data);
  },

  async submitFinishedProductQA(fpBatchId: string, qaData: any, inspector: any) {
    return await firebaseService.submitFinishedProductQA(fpBatchId, qaData, inspector);
  },

  async getAllFinishedProducts() {
    return await firebaseService.getAllFinishedProducts();
  },

  async getFinishedProductsByManufacturer(userId: string) {
    return await firebaseService.getFinishedProductsByManufacturer(userId);
  },

  async getFinishedProductById(fpBatchId: string) {
    return await firebaseService.getFinishedProductById(fpBatchId);
  },

  async getAllMaterialConsumptions() {
    return await firebaseService.getAllMaterialConsumptions();
  },

  async getBatchTraceabilityGenealogy(queryId: string) {
    return await firebaseService.getBatchTraceabilityGenealogy(queryId);
  },

  // Module 4: Consumer Verification & Admin Dashboard APIs
  async generateOrGetPublicVerification(fpBatchId: string, actor?: any) {
    return await firebaseService.generateOrGetPublicVerification(fpBatchId, actor);
  },

  async getPublicVerificationByCode(codeOrId: string) {
    return await firebaseService.getPublicVerificationByCode(codeOrId);
  },

  async getAllPublicVerifications() {
    return await firebaseService.getAllPublicVerifications();
  },

  async setBatchHoldOrRecall(
    entityId: string,
    entityType: 'FINISHED_PRODUCT' | 'BATCH',
    status: 'ON_HOLD' | 'RECALLED' | 'APPROVED',
    reason: string,
    adminUser: any
  ) {
    return await firebaseService.setBatchHoldOrRecall(entityId, entityType, status, reason, adminUser);
  },

  async recordBatchCorrection(
    data: { batchId: string; targetStage: string; reason: string; correctionNote: string },
    adminUser: any
  ) {
    return await firebaseService.recordBatchCorrection(data, adminUser);
  },

  async updateUserRoleAndStatus(
    targetUserId: string,
    newRole: any,
    isSuspended: boolean,
    reason: string,
    adminUser: any
  ) {
    return await firebaseService.updateUserRoleAndStatus(targetUserId, newRole, isSuspended, reason, adminUser);
  },

  async getAllAdminAuditLogs() {
    return await firebaseService.getAllAdminAuditLogs();
  },

  async logAdminAudit(logData: any) {
    return await firebaseService.logAdminAudit(logData);
  },
};
