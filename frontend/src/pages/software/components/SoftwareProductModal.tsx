import React, { useEffect, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { useToast } from '../../../context/ToastContext';
import { softwareApi, CreateSoftwareProductInput } from '../../../api/software.api';
import {
  SoftwareProduct,
  SoftwareCategory,
  VersionCheckSource,
} from '../../../types';

interface SoftwareProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  productToEdit?: SoftwareProduct | null;
}

export const SoftwareProductModal: React.FC<SoftwareProductModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  productToEdit,
}) => {
  const { success, error } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<CreateSoftwareProductInput>({
    name: '',
    publisher: '',
    category: 'DEVELOPER_TOOL',
    description: '',
    websiteUrl: '',
    versionCheckSource: 'NONE',
    versionCheckIdentifier: '',
    currentLatestVersion: '',
    latestSecurityAdvisory: '',
  });

  useEffect(() => {
    if (productToEdit) {
      setFormData({
        name: productToEdit.name,
        publisher: productToEdit.publisher,
        category: productToEdit.category,
        description: productToEdit.description || '',
        websiteUrl: productToEdit.websiteUrl || '',
        versionCheckSource: productToEdit.versionCheckSource,
        versionCheckIdentifier: productToEdit.versionCheckIdentifier || '',
        currentLatestVersion: productToEdit.currentLatestVersion || '',
        latestSecurityAdvisory: productToEdit.latestSecurityAdvisory || '',
      });
    } else {
      setFormData({
        name: '',
        publisher: '',
        category: 'DEVELOPER_TOOL',
        description: '',
        websiteUrl: '',
        versionCheckSource: 'NONE',
        versionCheckIdentifier: '',
        currentLatestVersion: '',
        latestSecurityAdvisory: '',
      });
    }
  }, [productToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.publisher.trim() || !formData.category) {
      error('Product name, publisher, and category are required.');
      return;
    }

    setLoading(true);
    try {
      if (productToEdit) {
        await softwareApi.updateProduct(productToEdit.id, formData);
        success(`Software product '${formData.name}' updated successfully.`);
      } else {
        await softwareApi.createProduct(formData);
        success(`Software product '${formData.name}' catalogued.`);
      }
      onSuccess();
    } catch (err: any) {
      error(err.message || 'Failed to save software product.');
    } finally {
      setLoading(false);
    }
  };

  const categories: { label: string; value: SoftwareCategory }[] = [
    { label: 'Developer Tool', value: 'DEVELOPER_TOOL' },
    { label: 'Browser', value: 'BROWSER' },
    { label: 'Operating System', value: 'OPERATING_SYSTEM' },
    { label: 'Database', value: 'DATABASE' },
    { label: 'Productivity', value: 'PRODUCTIVITY' },
    { label: 'Security Software', value: 'SECURITY' },
    { label: 'Collaboration', value: 'COLLABORATION' },
    { label: 'Backup Tool', value: 'BACKUP' },
    { label: 'Device Management', value: 'DEVICE_MANAGEMENT' },
  ];

  const checkSources: { label: string; value: VersionCheckSource; hint: string }[] = [
    { label: 'No Automatic Feed (Manual Only)', value: 'NONE', hint: 'Version tracked via manual updates' },
    { label: 'GitHub Releases API', value: 'GITHUB_RELEASE', hint: "e.g. 'owner/repo' like 'microsoft/vscode'" },
    { label: 'NPM Official Registry', value: 'NPM_REGISTRY', hint: "e.g. 'typescript' or '@nestjs/core'" },
    { label: 'Python PyPI Package Index', value: 'PYPI', hint: "e.g. 'ansible' or 'fastapi'" },
    { label: 'Docker Hub Verified Image', value: 'DOCKER_HUB', hint: "e.g. 'postgres' or 'redis'" },
    { label: 'Vendor Official Release Feed', value: 'VENDOR_FEED', hint: "e.g. 'firefox' or 'nodejs'" },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={productToEdit ? 'Edit Software Product' : 'Catalog New Software Product'}
      subtitle={
        productToEdit
          ? `Modifying catalog entry for ${productToEdit.name}`
          : 'Register a software application, OS, or tool for organizational lifecycle and version tracking'
      }
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Visual Studio Code, PostgreSQL"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Publisher / Vendor *
            </label>
            <input
              type="text"
              required
              value={formData.publisher}
              onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
              placeholder="e.g. Microsoft, Google, Canonical"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Software Category *
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as SoftwareCategory })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Official Website URL
            </label>
            <input
              type="url"
              value={formData.websiteUrl || ''}
              onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Description
          </label>
          <textarea
            rows={2}
            value={formData.description || ''}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Key functional capabilities and organizational use case..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
          />
        </div>

        {/* Automatic Version Checking Configuration */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Automatic Version Checking Feed
            </span>
            <span className="text-[10px] text-slate-400">Strict Allowlist Protected</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Version Feed Source
              </label>
              <select
                value={formData.versionCheckSource}
                onChange={(e) => setFormData({ ...formData, versionCheckSource: e.target.value as VersionCheckSource })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {checkSources.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Feed Identifier / Package Name
              </label>
              <input
                type="text"
                value={formData.versionCheckIdentifier || ''}
                onChange={(e) => setFormData({ ...formData, versionCheckIdentifier: e.target.value })}
                placeholder={
                  checkSources.find((s) => s.value === formData.versionCheckSource)?.hint || 'Identifier'
                }
                disabled={formData.versionCheckSource === 'NONE'}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Baseline Known Latest Version
              </label>
              <input
                type="text"
                value={formData.currentLatestVersion || ''}
                onChange={(e) => setFormData({ ...formData, currentLatestVersion: e.target.value })}
                placeholder="e.g. 1.95.1"
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Known Security Advisory / CVE
              </label>
              <input
                type="text"
                value={formData.latestSecurityAdvisory || ''}
                onChange={(e) => setFormData({ ...formData, latestSecurityAdvisory: e.target.value })}
                placeholder="e.g. CVE-2024-XXXX"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={loading}>
            {productToEdit ? 'Save Changes' : 'Catalog Product'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

