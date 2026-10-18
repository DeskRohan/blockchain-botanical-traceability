import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { User, HerbBatch } from '../types/index.js';
import { apiService } from '../services/api.js';
import {
  Users,
  Box,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Search,
  Globe,
  Settings,
  ShieldAlert
} from 'lucide-react';

interface SystemAdminDashboardProps {
  onNavigate: (screen: string) => void;
}

export const SystemAdminDashboard: React.FC<SystemAdminDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'batches' | 'settings'>('users');
  
  const [users, setUsers] = useState<User[]>([]);
  const [batches, setBatches] = useState<HerbBatch[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [userRes, batchRes] = await Promise.all([
        apiService.getAllUsers(),
        apiService.getAllBatches()
      ]);
      setUsers(userRes.users || []);
      setBatches(batchRes.batches || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load system data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!window.confirm(`WARNING: Are you sure you want to permanently delete the profile for "${userName}"? This cannot be undone.`)) {
      return;
    }

    try {
      await apiService.deleteUser(userId);
      setUsers(users.filter(u => u.userId !== userId));
    } catch (err: any) {
      alert(`Failed to delete user: ${err.message}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-botani-green/10 text-botani-green text-xs font-bold uppercase tracking-wider mb-3">
            <Globe className="w-3.5 h-3.5" />
            <span>Central Control Node</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-botani-text">
            System Admin Dashboard
          </h1>
          <p className="text-botani-muted text-sm mt-1 flex items-center gap-2">
            Welcome, {user?.name}
            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold uppercase">
              Super Admin
            </span>
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 custom-scrollbar">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'users'
              ? 'bg-botani-text text-white shadow-md'
              : 'bg-botani-surface text-botani-muted hover:text-botani-text hover:bg-botani-bg border border-botani-border'
          }`}
        >
          <Users className="w-4 h-4" />
          User Management ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('batches')}
          className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'batches'
              ? 'bg-botani-text text-white shadow-md'
              : 'bg-botani-surface text-botani-muted hover:text-botani-text hover:bg-botani-bg border border-botani-border'
          }`}
        >
          <Box className="w-4 h-4" />
          Global Batch Overview ({batches.length})
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'bg-botani-text text-white shadow-md'
              : 'bg-botani-surface text-botani-muted hover:text-botani-text hover:bg-botani-bg border border-botani-border'
          }`}
        >
          <Settings className="w-4 h-4" />
          System Settings
        </button>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-20 text-center text-botani-muted flex flex-col items-center">
          <div className="w-8 h-8 rounded-full border-2 border-botani-green border-t-transparent animate-spin mb-4" />
          <p className="text-sm font-medium">Synchronizing with blockchain & database nodes...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-700">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      ) : (
        <div className="bg-botani-surface rounded-3xl border border-botani-border shadow-elevated overflow-hidden">
          
          {/* USER MANAGEMENT TAB */}
          {activeTab === 'users' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-botani-bg/50 border-b border-botani-border text-xs uppercase tracking-wider text-botani-muted font-bold">
                  <tr>
                    <th className="px-6 py-4">Stakeholder</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4">Verification</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-botani-border">
                  {users.map((u) => (
                    <tr key={u.userId} className="hover:bg-botani-bg/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-botani-text">{u.name}</div>
                        <div className="text-[11px] text-botani-muted mt-0.5">{u.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-md bg-botani-bg border border-botani-border text-xs font-medium text-botani-text">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {u.verificationStatus === 'APPROVED' ? (
                            <CheckCircle2 className="w-4 h-4 text-botani-green" />
                          ) : u.verificationStatus === 'REJECTED' ? (
                            <AlertCircle className="w-4 h-4 text-red-500" />
                          ) : (
                            <ShieldAlert className="w-4 h-4 text-amber-500" />
                          )}
                          <span className="text-xs font-medium text-botani-text">
                            {u.verificationStatus?.replace('_', ' ') || 'NOT SUBMITTED'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteUser(u.userId, u.name)}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors inline-flex items-center gap-2 border border-transparent hover:border-red-200"
                          title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="text-xs font-bold uppercase">Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-botani-muted text-sm">
                        No registered stakeholders found in the database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* BATCH OVERVIEW TAB */}
          {activeTab === 'batches' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-botani-bg/50 border-b border-botani-border text-xs uppercase tracking-wider text-botani-muted font-bold">
                  <tr>
                    <th className="px-6 py-4">Batch ID</th>
                    <th className="px-6 py-4">Herb Species</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Current Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-botani-border">
                  {batches.map((b) => (
                    <tr key={b.batchId} className="hover:bg-botani-bg/30 transition-colors">
                      <td className="px-6 py-4">
                        <button 
                          onClick={() => {}} 
                          className="font-mono text-botani-green font-semibold hover:underline"
                        >
                          {b.batchId}
                        </button>
                        <div className="text-[10px] text-botani-muted mt-0.5">Blockchain Tx Registered</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-botani-text">{b.herbName}</div>
                        <div className="text-[11px] text-botani-muted italic">{b.species}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-botani-text bg-botani-bg px-2.5 py-1 rounded border border-botani-border">
                          {b.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-botani-text">
                        {b.currentOwnerName} <span className="text-botani-muted">({b.currentOwnerRole})</span>
                      </td>
                    </tr>
                  ))}
                  {batches.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-botani-muted text-sm">
                        No botanical batches registered in the supply chain yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="p-8 text-center text-botani-muted">
              <Settings className="w-12 h-12 mx-auto mb-4 opacity-50 text-botani-green" />
              <h3 className="text-lg font-bold text-botani-text mb-2">Global Blockchain Settings</h3>
              <p className="text-sm max-w-md mx-auto mb-6">
                Configure smart contract addresses, RPC endpoints, and global compliance thresholds.
              </p>
              <button className="px-6 py-2 rounded-xl bg-botani-bg border border-botani-border text-botani-text text-sm font-semibold hover:border-botani-green transition-colors">
                Configure Network
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
