import React, { useEffect, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { useToast } from '../../../context/ToastContext';
import { softwareApi, CreateLicenseInput } from '../../../api/software.api';
import {
  SoftwareLicense,
  SoftwareProduct,
  LicenseType,
  LicenseStatus,
} from '../../../types';

interface SoftwareLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  products: SoftwareProduct[];
  licenseToEdit?: SoftwareLicense | null;
  defaultProductId?: string;
}

export const SoftwareLicenseModal: React.FC<SoftwareLicenseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  products,
  licenseToEdit,
  defaultProductId,
}) => {
  const { success, error } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<CreateLicenseInput>({
    softwareProductId: defaultProductId || (products[0]?.id ?? ''),
    licenseName: '',
    licenseKeyIdentifier: '',
    licenseType: 'SUBSCRIPTION',
    vendor: '',
    totalSeats: 10,
    cost: 0,
    renewalCost: 0,
    purchaseDate: '',
    expiryDate: '',
    renewalDate: '',
    status: 'ACTIVE',
    notes: '',
  });

  useEffect(() => {
    if (licenseToEdit) {
      setFormData({
        softwareProductId: licenseToEdit.softwareProductId,
        licenseName: licenseToEdit.licenseName,
        licenseKeyIdentifier: licenseToEdit.licenseKeyIdentifier || '',
        licenseType: licenseToEdit.licenseType,
        vendor: licenseToEdit.vendor,
        totalSeats: licenseToEdit.totalSeats,
        cost: licenseToEdit.cost ? Number(licenseToEdit.cost) : 0,
        renewalCost: licenseToEdit.renewalCost ? Number(licenseToEdit.renewalCost) : 0,
        purchaseDate: licenseToEdit.purchaseDate ? licenseToEdit.purchaseDate.split('T')[0] : '',
        expiryDate: licenseToEdit.expiryDate ? licenseToEdit.expiryDate.split('T')[0] : '',
        renewalDate: licenseToEdit.renewalDate ? licenseToEdit.renewalDate.split('T')[0] : '',
        status: licenseToEdit.status,
        notes: licenseToEdit.notes || '',
      });
    } else {
      setFormData({
        softwareProductId: defaultProductId || (products[0]?.id ?? ''),
        licenseName: '',
        licenseKeyIdentifier: `LIC-ID-${Math.floor(100000 + Math.random() * 900000)}`,
        licenseType: 'SUBSCRIPTION',
        vendor: '',
        totalSeats: 10,
        cost: 0,
        renewalCost: 0,
        purchaseDate: new Date().toISOString().split('T')[0],
        expiryDate: '',
        renewalDate: '',
        status: 'ACTIVE',
        notes: '',
      });
    }
  }, [licenseToEdit, isOpen, defaultProductId, products]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.softwareProductId || !formData.licenseName.trim() || !formData.vendor.trim() || formData.totalSeats < 1) {
      error('Product, license name, vendor, and valid seat count are required.');
      return;
    }

    setLoading(true);
    try {
      const payload: CreateLicenseInput = {
        softwareProductId: formData.softwareProductId,
        licenseName: formData.licenseName.trim(),
        licenseKeyIdentifier: formData.licenseKeyIdentifier?.trim() || undefined,
        licenseType: formData.licenseType,
        vendor: formData.vendor.trim(),
        totalSeats: Number(formData.totalSeats),
        cost: formData.cost ? Number(formData.cost) : undefined,
        renewalCost: formData.renewalCost ? Number(formData.renewalCost) : undefined,
        purchaseDate: formData.purchaseDate || undefined,
        expiryDate: formData.expiryDate || undefined,
        renewalDate: formData.renewalDate || undefined,
        status: formData.status,
        notes: formData.notes?.trim() || undefined,
      };

      if (licenseToEdit) {
        await softwareApi.updateLicense(licenseToEdit.id, payload);
        success(`License '${formData.licenseName}' updated successfully.`);
      } else {
        await softwareApi.createLicense(payload);
        success(`License '${formData.licenseName}' registered.`);
      }
      onSuccess();
    } catch (err: any) {
      error(err.message || 'Failed to save license record.');
    } finally {
      setLoading(false);
    }
  };

  const licenseTypes: { label: string; value: LicenseType }[] = [
    { label: 'Annual Subscription', value: 'SUBSCRIPTION' },
    { label: 'Named Seat-Based', value: 'SEAT_BASED' },
    { label: 'Perpetual License', value: 'PERPETUAL' },
    { label: 'Concurrent User Pool', value: 'CONCURRENT' },
    { label: 'Site / Organization-Wide', value: 'SITE_LICENSE' },
    { label: 'Open Source / Community', value: 'OPEN_SOURCE' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={licenseToEdit ? 'Edit License Contract' : 'Register Software License Contract'}
      subtitle="Track purchased enterprise software seats, compliance limits, and annual renewal schedules"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Software Product *
            </label>
            <select
              required
              value={formData.softwareProductId}
              onChange={(e) => {
                const prod = products.find((p) => p.id === e.target.value);
                setFormData({
                  ...formData,
                  softwareProductId: e.target.value,
                  vendor: prod ? prod.publisher : formData.vendor,
                });
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.publisher})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              License Contract Name *
            </label>
            <input
              type="text"
              required
              value={formData.licenseName}
              onChange={(e) => setFormData({ ...formData, licenseName: e.target.value })}
              placeholder="e.g. Microsoft 365 E5 Enterprise Suite"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Contract Vendor / Distributor *
            </label>
            <input
              type="text"
              required
              value={formData.vendor}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              placeholder="e.g. Microsoft, CrowdStrike, Red Hat"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              License Type *
            </label>
            <select
              value={formData.licenseType}
              onChange={(e) => setFormData({ ...formData, licenseType: e.target.value as LicenseType })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              {licenseTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Total Purchased Seats *
            </label>
            <input
              type="number"
              min={1}
              required
              value={formData.totalSeats}
              onChange={(e) => setFormData({ ...formData, totalSeats: parseInt(e.target.value, 10) || 1 })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Internal Inventory ID (Masked)
            </label>
            <input
              type="text"
              value={formData.licenseKeyIdentifier || ''}
              onChange={(e) => setFormData({ ...formData, licenseKeyIdentifier: e.target.value })}
              placeholder="e.g. LIC-ID-123456"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Annual Renewal Cost (₹)
            </label>
            <input
              type="number"
              min={0}
              value={formData.renewalCost || ''}
              onChange={(e) => setFormData({ ...formData, renewalCost: parseFloat(e.target.value) || 0 })}
              placeholder="0.00"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Contract Expiry Date
            </label>
            <input
              type="date"
              value={formData.expiryDate || ''}
              onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Contract Notes & Terms
          </label>
          <textarea
            rows={2}
            value={formData.notes || ''}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Contract reference number, SLA tier, vendor support portal..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={loading}>
            {licenseToEdit ? 'Save Changes' : 'Register License'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

