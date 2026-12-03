import React, { useEffect, useState } from 'react';
import { Radio, X } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import { assetsApi, CreateAssetInput, UpdateAssetInput } from '../../api/assets.api';
import { rfidApi } from '../../api/rfid.api';
import { Asset, AssetStatus } from '../../types';

interface AssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  assetToEdit?: Asset | null;
}

export const AssetModal: React.FC<AssetModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  assetToEdit,
}) => {
  const { success, error, info } = useToast();
  const [loading, setLoading] = useState(false);
  const [fetchingScan, setFetchingScan] = useState(false);
  const [rfidError, setRfidError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateAssetInput>({
    assetTag: '',
    name: '',
    category: 'Laptop',
    description: '',
    serialNumber: '',
    rfidUid: '',
    manufacturer: '',
    model: '',
    purchaseDate: '',
    purchasePrice: 0,
    warrantyExpiry: '',
    status: 'AVAILABLE' as AssetStatus,
    location: '',
    condition: 'Good',
  });

  useEffect(() => {
    setRfidError(null);
    if (assetToEdit) {
      setFormData({
        assetTag: assetToEdit.assetTag,
        name: assetToEdit.name,
        category: assetToEdit.category,
        description: assetToEdit.description || '',
        serialNumber: assetToEdit.serialNumber || '',
        rfidUid: assetToEdit.rfidUid || '',
        manufacturer: assetToEdit.manufacturer || '',
        model: assetToEdit.model || '',
        purchaseDate: assetToEdit.purchaseDate ? assetToEdit.purchaseDate.split('T')[0] : '',
        purchasePrice: assetToEdit.purchasePrice ? Number(assetToEdit.purchasePrice) : 0,
        warrantyExpiry: assetToEdit.warrantyExpiry ? assetToEdit.warrantyExpiry.split('T')[0] : '',
        status: assetToEdit.status,
        location: assetToEdit.location || '',
        condition: assetToEdit.condition || 'Good',
      });
    } else {
      setFormData({
        assetTag: `AST-${Math.floor(1000 + Math.random() * 9000)}`,
        name: '',
        category: 'Laptop',
        description: '',
        serialNumber: '',
        rfidUid: '',
        manufacturer: '',
        model: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        purchasePrice: 0,
        warrantyExpiry: '',
        status: 'AVAILABLE',
        location: '',
        condition: 'Excellent',
      });
    }
  }, [assetToEdit, isOpen]);

  const handleUseLatestUnregistered = async () => {
    setFetchingScan(true);
    setRfidError(null);
    try {
      const res = await rfidApi.getLatestUnregistered();
      if (res.success && res.data?.rfidUid) {
        setFormData((prev) => ({ ...prev, rfidUid: res.data!.rfidUid }));
        info(`Loaded latest unregistered RFID UID: ${res.data.rfidUid}`);
      } else {
        info('No unregistered RFID scan found. Tap a tag on the reader first or enter the UID manually.');
      }
    } catch (err: any) {
      error(err.message || 'Failed to fetch latest unregistered RFID scan.');
    } finally {
      setFetchingScan(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.assetTag?.trim() || !formData.category) {
      error('Asset Name, Tag, and Category are required.');
      return;
    }

    setLoading(true);
    setRfidError(null);
    try {
      const trimmedRfid = formData.rfidUid?.trim() || '';
      const basePayload: CreateAssetInput = {
        assetTag: formData.assetTag.trim(),
        name: formData.name.trim(),
        category: formData.category,
        description: formData.description?.trim() || undefined,
        serialNumber: formData.serialNumber?.trim() || undefined,
        ...(trimmedRfid ? { rfidUid: trimmedRfid } : {}),
        manufacturer: formData.manufacturer?.trim() || undefined,
        model: formData.model?.trim() || undefined,
        purchaseDate: formData.purchaseDate || undefined,
        purchasePrice:
          formData.purchasePrice !== undefined &&
          formData.purchasePrice !== null &&
          String(formData.purchasePrice).trim() !== ''
            ? Number(formData.purchasePrice)
            : undefined,
        warrantyExpiry: formData.warrantyExpiry || undefined,
        status: formData.status,
        location: formData.location?.trim() || undefined,
        condition: formData.condition || 'Good',
      };

      if (assetToEdit) {
        const updatePayload: UpdateAssetInput = {
          ...basePayload,
          ...(trimmedRfid
            ? { rfidUid: trimmedRfid }
            : assetToEdit.rfidUid
            ? { rfidUid: null }
            : {}),
        };
        await assetsApi.update(assetToEdit.id, updatePayload);
        success('Asset updated successfully!');
      } else {
        await assetsApi.create(basePayload);
        success('New asset registered in inventory!');
      }
      onSuccess();
    } catch (err: any) {
      const msg = err.message || 'Failed to save asset.';
      if (msg.toLowerCase().includes('rfid')) {
        setRfidError(msg);
      }
      error(msg);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'Laptop',
    'Desktop',
    'Developer Workstation',
    'Smartphone',
    'Tablet',
    'Monitor',
    'Docking Station',
    'Keyboard',
    'Mouse',
    'Webcam',
    'Headset',
    'Charger',
    'Peripherals',
    'Server',
    'NAS',
    'Backup Storage',
    'Storage Device',
    'UPS Unit',
    'Router',
    'Managed Switch',
    'Switch',
    'Wi-Fi Access Point',
    'Access Point',
    'Hardware Firewall',
    'Network Security Appliance',
    'Printer',
    'Scanner',
    'Projector',
    'Conference Display',
    'Conference-Room Equipment',
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={assetToEdit ? 'Edit Asset Record' : 'Register New Asset'}
      subtitle={assetToEdit ? `Updating ${assetToEdit.assetTag}` : 'Add a new physical asset to organizational inventory'}
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Information */}
        <div>
          <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3">
            1. Basic Information
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Asset Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. MacBook Pro 16 M3 Max"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Asset Tag Code *
              </label>
              <input
                type="text"
                required
                value={formData.assetTag}
                onChange={(e) => setFormData({ ...formData, assetTag: e.target.value })}
                placeholder="e.g. AST-LAP-001"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Initial Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as AssetStatus })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="ASSIGNED">ASSIGNED</option>
                <option value="UNDER_MAINTENANCE">UNDER MAINTENANCE</option>
                <option value="DAMAGED">DAMAGED</option>
                <option value="LOST">LOST</option>
                <option value="RETIRED">RETIRED</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Hardware Details */}
        <div>
          <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3">
            2. Hardware Specifications
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Manufacturer
              </label>
              <input
                type="text"
                value={formData.manufacturer || ''}
                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                placeholder="e.g. Apple, Dell, Cisco"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Model Number
              </label>
              <input
                type="text"
                value={formData.model || ''}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="e.g. Precision 7680"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Serial Number
              </label>
              <input
                type="text"
                value={formData.serialNumber || ''}
                onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                placeholder="e.g. SN-8819-204"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors font-mono"
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                RFID Tag UID <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <button
                type="button"
                onClick={handleUseLatestUnregistered}
                disabled={fetchingScan || loading}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 cursor-pointer"
              >
                <Radio className="w-3 h-3" />
                {fetchingScan ? 'Checking scans...' : 'Use Latest Unregistered Scan'}
              </button>
            </div>
            <div className="relative flex items-center gap-2">
              <input
                type="text"
                value={formData.rfidUid || ''}
                onChange={(e) => {
                  setRfidError(null);
                  setFormData({ ...formData, rfidUid: e.target.value });
                }}
                placeholder="e.g. 359027643495 (decimal or hex UID)"
                className={`w-full px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 transition-colors font-mono ${
                  rfidError
                    ? 'border-rose-400 dark:border-rose-700 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500/20 focus:border-indigo-500'
                }`}
              />
              {formData.rfidUid && (
                <button
                  type="button"
                  onClick={() => {
                    setRfidError(null);
                    setFormData({ ...formData, rfidUid: '' });
                  }}
                  title="Clear RFID UID"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
            {rfidError ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {rfidError}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                Leave blank if no tag is attached. Clearing this field on save detaches the RFID tag from the asset.
              </p>
            )}
          </div>
        </div>

        {/* Section 3: Financial & Location */}
        <div>
          <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3">
            3. Financial & Deployment Location
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.purchasePrice || ''}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Purchase Date
              </label>
              <input
                type="date"
                value={formData.purchaseDate || ''}
                onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Warranty Expiration
              </label>
              <input
                type="date"
                value={formData.warrantyExpiry || ''}
                onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Location / Room / Office
              </label>
              <input
                type="text"
                value={formData.location || ''}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Engineering Bay Desk 4 / Server Room Rack 01"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Condition
              </label>
              <select
                value={formData.condition || 'Good'}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Damaged">Damaged</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 4: Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Technical Notes / Description
          </label>
          <textarea
            rows={3}
            value={formData.description || ''}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Key hardware specs, RAM, CPU, accessories included..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors resize-none"
          />
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            {assetToEdit ? 'Update Asset' : 'Save & Register Asset'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
