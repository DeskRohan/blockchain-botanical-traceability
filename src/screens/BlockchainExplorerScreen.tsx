import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Layers,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpDown,
  AlertTriangle,
  Link2,
} from 'lucide-react';
import {
  ExplorerTransaction,
  NetworkOverview,
  TimelineStage,
  fetchNetworkOverview,
  fetchTrackedTransactions,
  buildBatchTimeline,
  getExplorerTxUrl,
  getExplorerAddressUrl,
} from '../services/blockchainExplorerService.js';
import { computeCanonicalSha256 } from '../services/cryptoUtils.js';

interface BlockchainExplorerScreenProps {
  onNavigate: (screen: string) => void;
}

const PAGE_SIZE = 10;

export const BlockchainExplorerScreen: React.FC<BlockchainExplorerScreenProps> = () => {
  const [activeTab, setActiveTab] = useState<'transactions' | 'timeline' | 'integrity'>(
    'transactions'
  );
  const [loading, setLoading] = useState(true);
  const [network, setNetwork] = useState<NetworkOverview | null>(null);
  const [transactions, setTransactions] = useState<ExplorerTransaction[]>([]);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [operationFilter, setOperationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  // Detail Modal
  const [selectedTx, setSelectedTx] = useState<ExplorerTransaction | null>(null);

  // Timeline
  const [timelineBatchId, setTimelineBatchId] = useState('');
  const [timelineStages, setTimelineStages] = useState<TimelineStage[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineSearched, setTimelineSearched] = useState(false);

  // Controlled Integrity Test
  const [testTamper, setTestTamper] = useState(false);
  const [testResult, setTestResult] = useState<{
    originalHash: string;
    currentHash: string;
    matched: boolean;
    canonicalJson: string;
  } | null>(null);

  const loadExplorerData = async () => {
    setLoading(true);
    try {
      const txs = await fetchTrackedTransactions();
      setTransactions(txs);
      const net = await fetchNetworkOverview(txs);
      setNetwork(net);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExplorerData();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 1800);
  };

  const uniqueOperations = useMemo(() => {
    const ops = new Set(transactions.map((t) => t.operation));
    return ['ALL', ...Array.from(ops)];
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = transactions.filter((tx) => {
      const matchesQuery =
        !q ||
        tx.txHash.toLowerCase().includes(q) ||
        tx.batchId.toLowerCase().includes(q) ||
        tx.initiatedBy.toLowerCase().includes(q);
      const matchesOp = operationFilter === 'ALL' || tx.operation === operationFilter;
      const matchesStatus = statusFilter === 'ALL' || tx.status === statusFilter;
      return matchesQuery && matchesOp && matchesStatus;
    });

    filtered.sort((a, b) => {
      const ta = a.timestamp || 0;
      const tb = b.timestamp || 0;
      return sortAsc ? ta - tb : tb - ta;
    });

    return filtered;
  }, [transactions, searchQuery, operationFilter, statusFilter, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const paginatedTxs = filteredTransactions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleLoadTimeline = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!timelineBatchId.trim()) return;
    setTimelineLoading(true);
    setTimelineSearched(true);
    try {
      const stages = await buildBatchTimeline(timelineBatchId.trim());
      setTimelineStages(stages);
    } finally {
      setTimelineLoading(false);
    }
  };

  const runControlledIntegrityTest = async (tamper: boolean) => {
    setTestTamper(tamper);
    const anchoredRecord = {
      batchId: 'TEST-ASHWA-2026-001',
      herbName: 'Ashwagandha Root',
      scientificName: 'Withania somnifera',
      quantityKg: 120,
      harvestDate: '2026-10-15',
      farmerId: 'TEST-FARMER-01',
    };
    const currentRecord = tamper
      ? { ...anchoredRecord, quantityKg: 185 } // Simulated unauthorized modification
      : { ...anchoredRecord };

    const [{ hash: originalHash }, { hash: currentHash, canonicalJson }] = await Promise.all([
      computeCanonicalSha256(anchoredRecord),
      computeCanonicalSha256(currentRecord),
    ]);

    setTestResult({
      originalHash,
      currentHash,
      matched: originalHash === currentHash,
      canonicalJson,
    });
  };

  useEffect(() => {
    runControlledIntegrityTest(false);
  }, []);

  const formatTimestamp = (ts: number | null) => {
    if (!ts) return 'Pending';
    return new Date(ts * 1000).toLocaleString();
  };

  const statusBadge = (status: string) => {
    if (status === 'Confirmed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
        </span>
      );
    }
    if (status === 'Failed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
          <XCircle className="w-3.5 h-3.5" /> Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
        <Clock className="w-3.5 h-3.5" /> {status}
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#302D2B] tracking-tight flex items-center gap-2.5">
            <Link2 className="w-6 h-6 text-[#2E6B4E]" />
            Blockchain Explorer
          </h1>
          <p className="text-sm text-[#66635C] mt-1">
            Real-time Ethereum Sepolia monitoring, transaction receipts, and off-chain hash integrity.
          </p>
        </div>
        <button
          type="button"
          onClick={loadExplorerData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-botani-border bg-white text-sm font-medium text-[#302D2B] hover:bg-[#F7F4EE] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Chain Data
        </button>
      </div>

      {/* Network Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-botani-border rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#66635C] uppercase tracking-wider">
            <span>Network Status</span>
            <Activity className="w-4 h-4 text-[#2E6B4E]" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                network?.connected ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            <span className="text-base font-semibold text-[#302D2B]">
              {network?.connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#66635C]">
            {network?.networkName || 'Ethereum Sepolia'} (Chain ID: {network?.chainId ?? 11155111})
          </div>
        </div>

        <div className="bg-white border border-botani-border rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#66635C] uppercase tracking-wider">
            <span>Latest Block</span>
            <Layers className="w-4 h-4 text-[#2E6B4E]" />
          </div>
          <div className="mt-2 text-xl font-bold text-[#302D2B] font-mono">
            {network?.latestBlockNumber !== null && network?.latestBlockNumber !== undefined
              ? `#${network.latestBlockNumber.toLocaleString()}`
              : '—'}
          </div>
          <div className="mt-1 text-xs text-[#66635C] truncate">
            Contract:{' '}
            {network?.contractAddress ? (
              <a
                href={getExplorerAddressUrl(network.contractAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0053E2] hover:underline font-mono"
              >
                {network.contractAddress.slice(0, 8)}...{network.contractAddress.slice(-6)}
              </a>
            ) : (
              '—'
            )}
          </div>
        </div>

        <div className="bg-white border border-botani-border rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#66635C] uppercase tracking-wider">
            <span>App-Tracked Txs</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-[#302D2B]">
            {network?.totalTracked ?? transactions.length}
          </div>
          <div className="mt-1 text-xs text-[#66635C]">
            {network?.confirmedCount ?? 0} Confirmed • {network?.pendingCount ?? 0} Pending
          </div>
        </div>

        <div className="bg-white border border-botani-border rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#66635C] uppercase tracking-wider">
            <span>Failed / Reverted</span>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-[#302D2B]">
            {network?.failedCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#66635C]">
            Validated via on-chain receipts
          </div>
        </div>
      </div>

      {network?.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>RPC Connection Warning: {network.error}</span>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="border-b border-botani-border flex gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'transactions'
              ? 'border-[#2E6B4E] text-[#2E6B4E]'
              : 'border-transparent text-[#66635C] hover:text-[#302D2B]'
          }`}
        >
          Transaction Explorer
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('timeline')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'timeline'
              ? 'border-[#2E6B4E] text-[#2E6B4E]'
              : 'border-transparent text-[#66635C] hover:text-[#302D2B]'
          }`}
        >
          Supply-Chain Timeline
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('integrity')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'integrity'
              ? 'border-[#2E6B4E] text-[#2E6B4E]'
              : 'border-transparent text-[#66635C] hover:text-[#302D2B]'
          }`}
        >
          Controlled Integrity Test
        </button>
      </div>

      {/* TAB 1: TRANSACTION EXPLORER */}
      {activeTab === 'transactions' && (
        <div className="bg-white border border-botani-border rounded-lg overflow-hidden">
          <div className="p-4 border-b border-botani-border flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#827F77] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by Tx Hash, Batch ID, or Stakeholder..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-botani-border rounded-lg bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#2E6B4E]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={operationFilter}
                onChange={(e) => {
                  setOperationFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-sm border border-botani-border rounded-lg bg-[#FCFAF6] text-[#302D2B]"
              >
                {uniqueOperations.map((op) => (
                  <option key={op} value={op}>
                    {op === 'ALL' ? 'All Operations' : op}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-sm border border-botani-border rounded-lg bg-[#FCFAF6] text-[#302D2B]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
              </select>

              <button
                type="button"
                onClick={() => setSortAsc((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-botani-border rounded-lg bg-[#FCFAF6] hover:bg-[#F3F0E9]"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                {sortAsc ? 'Oldest First' : 'Newest First'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FCFAF6] border-b border-botani-border text-[11px] font-semibold uppercase tracking-wider text-[#66635C]">
                  <th className="py-3 px-4">Transaction Hash</th>
                  <th className="py-3 px-4">Batch ID</th>
                  <th className="py-3 px-4">Operation</th>
                  <th className="py-3 px-4">Initiated By</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Block</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-botani-border text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#66635C]">
                      Loading blockchain transactions and validating receipts...
                    </td>
                  </tr>
                ) : paginatedTxs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#66635C]">
                      No matching blockchain transactions found.
                    </td>
                  </tr>
                ) : (
                  paginatedTxs.map((tx) => (
                    <tr key={tx.txHash} className="hover:bg-[#FCFAF6] transition-colors">
                      <td className="py-3 px-4 font-mono text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#302D2B]">
                            {tx.txHash.slice(0, 10)}...{tx.txHash.slice(-6)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(tx.txHash)}
                            title="Copy transaction hash"
                            className="text-[#827F77] hover:text-[#302D2B]"
                          >
                            {copiedText === tx.txHash ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-[#302D2B]">{tx.batchId}</td>
                      <td className="py-3 px-4 text-[#4A4742]">{tx.operation}</td>
                      <td className="py-3 px-4 text-[#4A4742]">{tx.initiatedBy}</td>
                      <td className="py-3 px-4">{statusBadge(tx.status)}</td>
                      <td className="py-3 px-4 font-mono text-xs text-[#4A4742]">
                        {tx.blockNumber ? `#${tx.blockNumber}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#66635C]">
                        {formatTimestamp(tx.timestamp)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedTx(tx)}
                            className="px-2.5 py-1 text-xs font-medium rounded-md border border-botani-border bg-white hover:bg-[#F3F0E9]"
                          >
                            Details
                          </button>
                          <a
                            href={getExplorerTxUrl(tx.txHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View on Sepolia Etherscan"
                            className="p-1 text-[#0053E2] hover:bg-blue-50 rounded"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-botani-border flex items-center justify-between text-xs text-[#66635C]">
            <span>
              Showing {paginatedTxs.length} of {filteredTransactions.length} tracked transactions
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded border border-botani-border disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded border border-botani-border disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SUPPLY-CHAIN TIMELINE */}
      {activeTab === 'timeline' && (
        <div className="bg-white border border-botani-border rounded-lg p-6 space-y-6">
          <form onSubmit={handleLoadTimeline} className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="text"
              value={timelineBatchId}
              onChange={(e) => setTimelineBatchId(e.target.value)}
              placeholder="Enter Herb Batch ID (e.g. ASHWA-2026-001)"
              className="flex-1 px-3.5 py-2 text-sm border border-botani-border rounded-lg bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#2E6B4E]"
            />
            <button
              type="submit"
              disabled={timelineLoading}
              className="px-4 py-2 rounded-lg bg-[#2E6B4E] text-white text-sm font-medium hover:bg-[#24543D] transition-colors disabled:opacity-50"
            >
              {timelineLoading ? 'Loading...' : 'Trace Batch Lifecycle'}
            </button>
          </form>

          {timelineSearched && timelineStages.length === 0 && !timelineLoading && (
            <div className="text-sm text-[#66635C] py-6">
              No batch found with ID "{timelineBatchId}".
            </div>
          )}

          {timelineStages.length > 0 && (
            <div className="space-y-4">
              {timelineStages.map((stage, idx) => (
                <div
                  key={stage.stage}
                  className="border border-botani-border rounded-lg p-4 bg-[#FCFAF6] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#2E6B4E] text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-[#302D2B]">{stage.stage}</span>
                      {statusBadge(stage.status)}
                    </div>
                    <div className="text-xs text-[#66635C] pl-8">
                      {stage.operation} • Stakeholder: {stage.stakeholderName}
                    </div>
                    {stage.txHash && (
                      <div className="text-xs font-mono text-[#4A4742] pl-8">
                        Tx: {stage.txHash.slice(0, 14)}...{stage.txHash.slice(-8)}
                        {stage.blockNumber ? ` • Block #${stage.blockNumber}` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pl-8 sm:pl-0">
                    <span className="text-xs text-[#66635C]">
                      {stage.timestamp ? formatTimestamp(stage.timestamp) : '—'}
                    </span>
                    {stage.explorerUrl && (
                      <a
                        href={stage.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0053E2] hover:underline"
                      >
                        Etherscan <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CONTROLLED INTEGRITY TEST */}
      {activeTab === 'integrity' && (
        <div className="bg-white border border-botani-border rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#302D2B]">
                Controlled Hash Integrity &amp; Tamper Detection Test
              </h2>
              <p className="text-xs text-[#66635C] mt-1">
                Uses an isolated in-memory test record (never modifies real stakeholder data).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runControlledIntegrityTest(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  !testTamper
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-botani-border text-[#4A4742]'
                }`}
              >
                Test Unchanged Data
              </button>
              <button
                type="button"
                onClick={() => runControlledIntegrityTest(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  testTamper
                    ? 'bg-red-50 border-red-300 text-red-800'
                    : 'bg-white border-botani-border text-[#4A4742]'
                }`}
              >
                Simulate Tampered Field
              </button>
            </div>
          </div>

          {testResult && (
            <div
              className={`p-4 rounded-lg border ${
                testResult.matched
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-red-50/60 border-red-200'
              } space-y-2`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm">
                {testResult.matched ? (
                  <>
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span className="text-emerald-800">Verified — Hashes Match</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-5 h-5 text-red-600" />
                    <span className="text-red-800">
                      Tampered — Hash Mismatch Detected (quantityKg modified: 120 → 185)
                    </span>
                  </>
                )}
              </div>
              <div className="text-xs font-mono text-[#302D2B] break-all">
                <div>Anchored Hash: {testResult.originalHash}</div>
                <div>Calculated Hash: {testResult.currentHash}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TRANSACTION DETAIL MODAL */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-botani-border rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-botani-border pb-3">
              <h3 className="text-lg font-bold text-[#302D2B]">Transaction Details</h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-1 rounded-lg hover:bg-[#F3F0E9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="sm:col-span-2">
                <div className="text-xs text-[#66635C]">Transaction Hash</div>
                <div className="font-mono text-xs break-all flex items-center gap-2 mt-0.5">
                  <span>{selectedTx.txHash}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedTx.txHash)}
                    className="text-[#0053E2] hover:underline shrink-0"
                  >
                    Copy
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs text-[#66635C]">Status</div>
                <div className="mt-1">{statusBadge(selectedTx.status)}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Network</div>
                <div className="font-medium">{selectedTx.networkName}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Block Number</div>
                <div className="font-mono">
                  {selectedTx.blockNumber ? `#${selectedTx.blockNumber}` : 'Pending'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Timestamp</div>
                <div>{formatTimestamp(selectedTx.timestamp)}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Blockchain Sender (Wallet)</div>
                <div className="font-mono text-xs break-all">{selectedTx.from}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Original Stakeholder</div>
                <div className="font-medium">
                  {selectedTx.initiatedBy}
                  {selectedTx.initiatedByRole ? ` (${selectedTx.initiatedByRole})` : ''}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Contract / Recipient</div>
                <div className="font-mono text-xs break-all">{selectedTx.to}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Batch ID</div>
                <div className="font-medium">{selectedTx.batchId}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Gas Used</div>
                <div className="font-mono text-xs">{selectedTx.gasUsed || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-[#66635C]">Gas Price / Nonce</div>
                <div className="font-mono text-xs">
                  {selectedTx.gasPrice || '—'} {selectedTx.nonce !== undefined ? `• Nonce ${selectedTx.nonce}` : ''}
                </div>
              </div>
            </div>

            {selectedTx.decodedEvents.length > 0 && (
              <div className="border-t border-botani-border pt-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#66635C] mb-2">
                  Decoded Smart Contract Events
                </div>
                <div className="space-y-2">
                  {selectedTx.decodedEvents.map((ev, i) => (
                    <div key={i} className="bg-[#FCFAF6] border border-botani-border rounded p-2.5 text-xs">
                      <div className="font-semibold text-[#2E6B4E]">{ev.name}</div>
                      <pre className="mt-1 font-mono text-[11px] text-[#302D2B] overflow-x-auto">
                        {JSON.stringify(ev.args, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-botani-border">
              <a
                href={getExplorerTxUrl(selectedTx.txHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0053E2] text-white text-xs font-medium hover:bg-blue-700"
              >
                View on Sepolia Etherscan <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
