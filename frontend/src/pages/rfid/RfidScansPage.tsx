import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Radio,
  RefreshCw,
  Search,
  MapPin,
  Copy,
  Check,
  AlertCircle,
  ArrowRight,
  X,
} from 'lucide-react';
import { rfidApi } from '../../api/rfid.api';
import { assetsApi } from '../../api/assets.api';
import { Asset, PaginationMeta, RfidScanLog, RfidScanStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';

export const RfidScansPage: React.FC = () => {
  const navigate = useNavigate();
  const { canManageAssets } = useAuth();
  const { error, success } = useToast();

  const [scans, setScans] = useState<RfidScanLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [latestUnregistered, setLatestUnregistered] = useState<RfidScanLog | null>(null);
  const [unregisteredLoading, setUnregisteredLoading] = useState(true);
  const [copiedUid, setCopiedUid] = useState(false);

  const [assets, setAssets] = useState<Asset[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [rfidUidFilter, setRfidUidFilter] = useState('');
  const [assetIdFilter, setAssetIdFilter] = useState('');
  const [readerIdFilter, setReaderIdFilter] = useState('');
  const [scanResultFilter, setScanResultFilter] = useState<RfidScanStatus | ''>('');
  const [page, setPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const fetchScans = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await rfidApi.getScans({
        page,
        limit: 20,
        search: search.trim() || undefined,
        rfidUid: rfidUidFilter.trim() || undefined,
        assetId: assetIdFilter || undefined,
        readerId: readerIdFilter.trim() || undefined,
        scanResult: scanResultFilter || undefined,
      });
      setScans(res.data || []);
      if (res.pagination) {
        setPaginationMeta(res.pagination);
      }
    } catch (err: any) {
      const msg = err.message || 'Failed to load RFID scan history';
      setLoadError(msg);
      error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, search, rfidUidFilter, assetIdFilter, readerIdFilter, scanResultFilter, error]);

  const fetchLatestUnregistered = useCallback(async () => {
    setUnregisteredLoading(true);
    try {
      const res = await rfidApi.getLatestUnregistered();
      setLatestUnregistered(res.data || null);
    } catch {
      setLatestUnregistered(null);
    } finally {
      setUnregisteredLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  useEffect(() => {
    fetchLatestUnregistered();
    assetsApi
      .getAll({ limit: 100, sortBy: 'assetTag', sortOrder: 'asc' })
      .then((res) => {
        if (res.success && res.data) {
          setAssets(res.data);
        }
      })
      .catch(() => {
        // Asset filter list is optional convenience
      });
  }, [fetchLatestUnregistered]);

  const handleRefresh = () => {
    fetchScans();
    fetchLatestUnregistered();
  };

  const handleResetFilters = () => {
    setSearch('');
    setRfidUidFilter('');
    setAssetIdFilter('');
    setReaderIdFilter('');
    setScanResultFilter('');
    setPage(1);
  };

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(true);
      success(`Copied RFID UID ${uid} to clipboard`);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      error('Unable to copy to clipboard');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              RFID Scan History
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hardware reader scan logs, asset identification events, and unregistered tag sightings ({paginationMeta.total} records)
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={handleRefresh}
          disabled={loading}
        >
          Refresh Scans
        </Button>
      </div>

      {/* Latest Unregistered Tag Banner */}
      {!unregisteredLoading && latestUnregistered ? (
        <Card className="p-4 border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Unregistered RFID Tag Detected
                  </span>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-amber-200 dark:border-amber-800">
                    {latestUnregistered.rfidUid}
                  </span>
                </div>
                <p className="text-xs text-amber-900/80 dark:text-amber-200/80 mt-1">
                  Scanned on {new Date(latestUnregistered.scannedAt).toLocaleString()}
                  {latestUnregistered.readerId ? ` • Reader: ${latestUnregistered.readerId}` : ''}
                  {latestUnregistered.location ? ` • Location: ${latestUnregistered.location}` : ''}.
                  {' '}This UID is not yet bound to an asset.{' '}
                  {canManageAssets
                    ? 'Open Assets to create an asset or edit an existing asset to assign this RFID UID.'
                    : 'Contact an Admin or Manager to assign this RFID UID to an asset.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                icon={copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={() => handleCopyUid(latestUnregistered.rfidUid)}
              >
                {copiedUid ? 'Copied' : 'Copy UID'}
              </Button>
              {canManageAssets && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => navigate('/assets')}
                >
                  Assign in Assets
                </Button>
              )}
            </div>
          </div>
        </Card>
      ) : (
        !unregisteredLoading && (
          <Card className="p-3.5 border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <Radio className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>No unassigned/unregistered RFID tags are currently waiting to be linked to an asset.</span>
            </div>
          </Card>
        )
      )}

      {/* Filter Controls */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* General Search */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search UID, reader, location, asset..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* RFID UID Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              RFID UID
            </label>
            <input
              type="text"
              placeholder="e.g. 359027643495"
              value={rfidUidFilter}
              onChange={(e) => {
                setRfidUidFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            />
          </div>

          {/* Asset Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Asset
            </label>
            <select
              value={assetIdFilter}
              onChange={(e) => {
                setAssetIdFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            >
              <option value="">All Assets</option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.assetTag} — {asset.name}
                </option>
              ))}
            </select>
          </div>

          {/* Reader ID Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Reader ID
            </label>
            <input
              type="text"
              placeholder="e.g. rpi3b-mfrc522"
              value={readerIdFilter}
              onChange={(e) => {
                setReaderIdFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            />
          </div>

          {/* Scan Result Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Scan Result
            </label>
            <select
              value={scanResultFilter}
              onChange={(e) => {
                setScanResultFilter(e.target.value as RfidScanStatus | '');
                setPage(1);
              }}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            >
              <option value="">All Results</option>
              <option value="MATCHED">MATCHED</option>
              <option value="UNREGISTERED">UNREGISTERED</option>
              <option value="DUPLICATE_IGNORED">DUPLICATE IGNORED</option>
              <option value="ERROR">ERROR</option>
            </select>
          </div>
        </div>

        {(search || rfidUidFilter || assetIdFilter || readerIdFilter || scanResultFilter) && (
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          </div>
        )}
      </Card>

      {/* Scans Table */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="p-6">
            <TableSkeleton rows={8} cols={6} />
          </div>
        ) : loadError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{loadError}</p>
            <Button variant="outline" size="sm" onClick={fetchScans}>
              Retry
            </Button>
          </div>
        ) : scans.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No RFID Scans Found"
              description="No hardware RFID scan events match your current filters."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Scanned At</th>
                    <th className="py-3.5 px-5">RFID UID</th>
                    <th className="py-3.5 px-5">Scan Result</th>
                    <th className="py-3.5 px-5">Matched Asset</th>
                    <th className="py-3.5 px-5">Reader ID</th>
                    <th className="py-3.5 px-5">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {scans.map((scan) => (
                    <tr
                      key={scan.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {new Date(scan.scannedAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {scan.rfidUid}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge status={scan.scanResult} size="sm" />
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        {scan.asset ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/assets/${scan.asset!.id}`)}
                            className="text-left group cursor-pointer"
                          >
                            <p className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                              {scan.asset.name}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {scan.asset.assetTag}
                            </p>
                          </button>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            Unassigned Tag
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {scan.readerId || '—'}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 dark:text-slate-400">
                        {scan.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {scan.location}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4">
              <Pagination meta={paginationMeta} onPageChange={setPage} />
            </div>
          </>
        )}
      </Card>
    </div>
  );
};
