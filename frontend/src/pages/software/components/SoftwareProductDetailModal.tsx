import React, { useEffect, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { useToast } from '../../../context/ToastContext';
import { softwareApi } from '../../../api/software.api';
import {
  SoftwareProduct,
  VersionCheckStatus,
} from '../../../types';
import {
  RefreshCw,
  Globe,
  ShieldAlert,
  Server,
  Clock,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Info,
} from 'lucide-react';

interface SoftwareProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  onCheckSuccess?: () => void;
}

export const SoftwareProductDetailModal: React.FC<SoftwareProductDetailModalProps> = ({
  isOpen,
  onClose,
  productId,
  onCheckSuccess,
}) => {
  const { success, error } = useToast();
  const [product, setProduct] = useState<SoftwareProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await softwareApi.getProductById(productId);
      if (res.data) setProduct(res.data);
    } catch (err: any) {
      error(err.message || 'Failed to load software product details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && productId) {
      fetchDetail();
    }
  }, [isOpen, productId]);

  const handleRunCheck = async () => {
    if (!product) return;
    setChecking(true);
    try {
      const res = await softwareApi.checkForUpdates(product.id);
      if (res.data) {
        setProduct(res.data);
        success(`Version check finished. Status: ${res.data.checkStatus}`);
        if (onCheckSuccess) onCheckSuccess();
      }
    } catch (err: any) {
      error(err.message || 'Failed to run version check.');
    } finally {
      setChecking(false);
    }
  };

  const getStatusBadge = (status: VersionCheckStatus) => {
    switch (status) {
      case 'UP_TO_DATE':
        return <Badge status="UP_TO_DATE">Up to Date</Badge>;
      case 'UPDATE_AVAILABLE':
        return <Badge status="UPDATE_AVAILABLE">Update Available</Badge>;
      case 'SECURITY_UPDATE_URGENT':
        return <Badge status="SECURITY_UPDATE_URGENT">Security Urgent</Badge>;
      case 'COMPATIBILITY_REVIEW':
        return <Badge status="COMPATIBILITY_REVIEW">Compatibility Review</Badge>;
      case 'CHECK_FAILED':
        return <Badge status="CHECK_FAILED">Check Failed</Badge>;
      case 'SOURCE_UNSUPPORTED':
        return <Badge status="SOURCE_UNSUPPORTED">Manual Feed</Badge>;
      default:
        return <Badge status="NOT_CHECKED">Not Checked</Badge>;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? product.name : 'Software Product Profile'}
      subtitle={product ? `${product.publisher} • ${product.category.replace(/_/g, ' ')}` : 'Loading...'}
      maxWidth="3xl"
    >
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400">Loading catalog profile and endpoint telemetry...</p>
        </div>
      ) : product ? (
        <div className="space-y-6">
          {/* Top Status & Summary Banner */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                {getStatusBadge(product.checkStatus)}
                <span className="text-xs text-slate-500">
                  Source: <span className="font-mono text-slate-700 dark:text-slate-300">{product.versionCheckSource}</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {product.checkMessage || 'Official version telemetry verified.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {product.versionCheckSource !== 'NONE' && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />}
                  onClick={handleRunCheck}
                  disabled={checking}
                >
                  {checking ? 'Checking...' : 'Check Now'}
                </Button>
              )}
              {product.websiteUrl && (
                <a
                  href={product.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-700 transition-colors"
                  title="Visit official product website"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Core Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-0.5">Latest Version</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {product.currentLatestVersion || 'N/A'}
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-0.5">Installed Fleet</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {product.installations?.length ?? 0} endpoints
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-0.5">Active Contracts</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {product.licenses?.length ?? 0} licenses
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-0.5">Last Verified</span>
              <span className="text-slate-700 dark:text-slate-300">
                {product.lastCheckedAt ? new Date(product.lastCheckedAt).toLocaleTimeString() : 'Never'}
              </span>
            </div>
          </div>

          {/* Security Advisory Alert if present */}
          {product.latestSecurityAdvisory && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-start gap-3 text-xs text-rose-800 dark:text-rose-200">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <span className="font-bold block">Security Advisory In Effect</span>
                <p className="mt-0.5">{product.latestSecurityAdvisory}</p>
              </div>
            </div>
          )}

          {/* Installed Endpoints List */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-indigo-500" /> Installed Endpoints & Hardware Assets (
              {product.installations?.length ?? 0})
            </h4>
            {product.installations && product.installations.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 text-xs">
                {product.installations.map((inst) => (
                  <div key={inst.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {inst.asset ? inst.asset.name : 'Virtual / Unlinked Device'}
                        </span>
                        {inst.asset && (
                          <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded">
                            {inst.asset.assetTag}
                          </span>
                        )}
                        {getStatusBadge(inst.status)}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Installed: <span className="font-mono font-medium text-slate-700 dark:text-slate-300">v{inst.installedVersion}</span> • Platform:{' '}
                        {inst.platform} • Custodian: {inst.assignedUser?.name || 'Unassigned'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No endpoint installations registered yet.</p>
            )}
          </div>

          {/* Version Check Audit History */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-500" /> Recent Version Check Audit History
            </h4>
            {product.checkHistory && product.checkHistory.length > 0 ? (
              <div className="space-y-2 text-xs">
                {product.checkHistory.slice(0, 5).map((h) => (
                  <div
                    key={h.id}
                    className="p-2.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(h.status)}
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          Found: {h.latestVersionFound || 'N/A'}
                        </span>
                        {h.isSecurityUpdate && (
                          <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 rounded">
                            Security Flagged
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {h.releaseNotes || h.errorDetails || 'Verified successfully against vendor API.'}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(h.checkedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No automated check history logged yet.</p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-rose-500">Product record not found.</p>
      )}
    </Modal>
  );
};
