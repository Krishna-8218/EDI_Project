import React, { useEffect, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { useToast } from '../../../context/ToastContext';
import { softwareApi, CreateInstallationInput } from '../../../api/software.api';
import { assetsApi } from '../../../api/assets.api';
import { usersApi } from '../../../api/users.api';
import {
  SoftwareInstallation,
  SoftwareProduct,
  Asset,
  User,
  SoftwareLicense,
} from '../../../types';

interface SoftwareInstallationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  products: SoftwareProduct[];
  installationToEdit?: SoftwareInstallation | null;
  defaultProductId?: string;
  defaultAssetId?: string;
}

export const SoftwareInstallationModal: React.FC<SoftwareInstallationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  products,
  installationToEdit,
  defaultProductId,
  defaultAssetId,
}) => {
  const { success, error } = useToast();
  const [loading, setLoading] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [licenses, setLicenses] = useState<SoftwareLicense[]>([]);

  const [formData, setFormData] = useState<CreateInstallationInput>({
    softwareProductId: defaultProductId || (products[0]?.id ?? ''),
    assetId: defaultAssetId || '',
    assignedUserId: '',
    installedVersion: '',
    platform: 'Windows 11 Enterprise (x64)',
    installationPath: '',
    notes: '',
    licenseId: '',
  });

  useEffect(() => {
    if (isOpen) {
      // Load hardware assets and users
      Promise.all([
        assetsApi.getAll({ limit: 100 }),
        usersApi.getAll({ limit: 100 }),
        softwareApi.getLicenses({ limit: 100 }),
      ])
        .then(([resAssets, resUsers, resLics]) => {
          if (resAssets.data) setAssets(resAssets.data);
          if (resUsers.data) setUsers(resUsers.data);
          if (resLics.data) setLicenses(resLics.data);
        })
        .catch((err) => console.error('Failed to load assets/users/licenses for modal', err));
    }
  }, [isOpen]);

  useEffect(() => {
    if (installationToEdit) {
      setFormData({
        softwareProductId: installationToEdit.softwareProductId,
        assetId: installationToEdit.assetId || '',
        assignedUserId: installationToEdit.assignedUserId || '',
        installedVersion: installationToEdit.installedVersion,
        platform: installationToEdit.platform,
        installationPath: installationToEdit.installationPath || '',
        notes: installationToEdit.notes || '',
        licenseId: installationToEdit.licenseAllocation?.licenseId || '',
      });
    } else {
      setFormData({
        softwareProductId: defaultProductId || (products[0]?.id ?? ''),
        assetId: defaultAssetId || '',
        assignedUserId: '',
        installedVersion: '',
        platform: 'Windows 11 Enterprise (x64)',
        installationPath: '',
        notes: '',
        licenseId: '',
      });
    }
  }, [installationToEdit, isOpen, defaultProductId, defaultAssetId, products]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.softwareProductId || !formData.installedVersion.trim() || !formData.platform.trim()) {
      error('Software product, installed version, and platform environment are required.');
      return;
    }

    setLoading(true);
    try {
      const payload: CreateInstallationInput = {
        softwareProductId: formData.softwareProductId,
        assetId: formData.assetId || null,
        assignedUserId: formData.assignedUserId || null,
        installedVersion: formData.installedVersion.trim(),
        platform: formData.platform.trim(),
        installationPath: formData.installationPath?.trim() || undefined,
        notes: formData.notes?.trim() || undefined,
        licenseId: formData.licenseId || null,
      };

      if (installationToEdit) {
        await softwareApi.updateInstallation(installationToEdit.id, payload);
        success('Installation record updated successfully.');
      } else {
        await softwareApi.createInstallation(payload);
        success('Software installation registered on physical endpoint.');
      }
      onSuccess();
    } catch (err: any) {
      error(err.message || 'Failed to register software installation.');
    } finally {
      setLoading(false);
    }
  };

  const platforms = [
    'Windows 11 Enterprise (x64)',
    'Windows 10 Pro (x64)',
    'Windows Server 2022 Datacenter',
    'macOS Sonoma 14 (Apple Silicon)',
    'macOS Sequoia 15 (Apple Silicon)',
    'Ubuntu 22.04 LTS (x86_64)',
    'Ubuntu 24.04 LTS (x86_64)',
    'Red Hat Enterprise Linux 9 (RHEL)',
    'Debian 12 Bookworm',
    'iOS / iPadOS Enterprise',
    'Android Enterprise Knox',
  ];

  const selectedProduct = products.find((p) => p.id === formData.softwareProductId);
  const filteredLicenses = licenses.filter((l) => l.softwareProductId === formData.softwareProductId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={installationToEdit ? 'Edit Software Installation' : 'Register Software on Endpoint'}
      subtitle="Link an installed software package to an organizational physical hardware asset or user"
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
              disabled={!!installationToEdit}
              value={formData.softwareProductId}
              onChange={(e) => setFormData({ ...formData, softwareProductId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.publisher})
                </option>
              ))}
            </select>
            {selectedProduct?.currentLatestVersion && (
              <p className="text-[11px] text-slate-500 mt-1">
                Latest verified version: <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{selectedProduct.currentLatestVersion}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Installed Version *
            </label>
            <input
              type="text"
              required
              value={formData.installedVersion}
              onChange={(e) => setFormData({ ...formData, installedVersion: e.target.value })}
              placeholder="e.g. 1.92.0 or 16.4"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Linked Hardware Asset
            </label>
            <select
              value={formData.assetId || ''}
              onChange={(e) => setFormData({ ...formData, assetId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- No Hardware Asset (Standalone / Virtual) --</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetTag} - {a.name} ({a.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Assigned User / Custodian
            </label>
            <select
              value={formData.assignedUserId || ''}
              onChange={(e) => setFormData({ ...formData, assignedUserId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Unassigned / Server Role --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.department || 'General'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Platform Environment *
            </label>
            <select
              value={formData.platform}
              onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              {platforms.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              License Seat Allocation
            </label>
            <select
              value={formData.licenseId || ''}
              onChange={(e) => setFormData({ ...formData, licenseId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- No License Required / Open Source --</option>
              {filteredLicenses.map((lic) => (
                <option key={lic.id} value={lic.id}>
                  {lic.licenseName} ({lic.licenseType})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Installation Path / Executable Path
          </label>
          <input
            type="text"
            value={formData.installationPath || ''}
            onChange={(e) => setFormData({ ...formData, installationPath: e.target.value })}
            placeholder="e.g. C:\Program Files\... or /usr/bin/..."
            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Deployment Notes
          </label>
          <textarea
            rows={2}
            value={formData.notes || ''}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Special build flags, provisioned plugins, or compliance notes..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={loading}>
            {installationToEdit ? 'Save Changes' : 'Register Installation'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

