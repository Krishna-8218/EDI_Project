import React, { useEffect, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { useToast } from '../../../context/ToastContext';
import { softwareApi } from '../../../api/software.api';
import { usersApi } from '../../../api/users.api';
import {
  SoftwareLicense,
  SoftwareInstallation,
  User,
} from '../../../types';

interface AllocateSeatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  license: SoftwareLicense;
  installations: SoftwareInstallation[];
}

export const AllocateSeatModal: React.FC<AllocateSeatModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  license,
  installations,
}) => {
  const { success, error } = useToast();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  const [installationId, setInstallationId] = useState('');
  const [userId, setUserId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      usersApi
        .getAll({ limit: 100 })
        .then((res) => {
          if (res.data) setUsers(res.data);
        })
        .catch((err) => console.error('Failed to load users for seat allocation', err));
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!installationId && !userId) {
      error('Please select an installation or a user to allocate the license seat to.');
      return;
    }

    setLoading(true);
    try {
      await softwareApi.allocateSeat(license.id, {
        installationId: installationId || null,
        userId: userId || null,
        notes: notes.trim() || undefined,
      });
      success(`License seat allocated under '${license.licenseName}'.`);
      onSuccess();
    } catch (err: any) {
      error(err.message || 'Failed to allocate license seat.');
    } finally {
      setLoading(false);
    }
  };

  // Filter installations belonging to this software product
  const productInstallations = installations.filter(
    (i) => i.softwareProductId === license.softwareProductId
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Allocate License Seat"
      subtitle={`Assigning a seat of ${license.licenseName} (${license.allocatedSeats ?? 0}/${license.totalSeats} seats currently in use)`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Target Endpoint Installation (Recommended)
          </label>
          <select
            value={installationId}
            onChange={(e) => {
              setInstallationId(e.target.value);
              const inst = productInstallations.find((i) => i.id === e.target.value);
              if (inst && inst.assignedUserId) {
                setUserId(inst.assignedUserId);
              }
            }}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">-- Standalone User Allocation (No Endpoint Instance) --</option>
            {productInstallations.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.asset ? `[${inst.asset.assetTag}] ${inst.asset.name}` : 'Virtual Host'} — v
                {inst.installedVersion} ({inst.assignedUser?.name || 'Unassigned'})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Beneficiary User
          </label>
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">-- No User (Device/Server Shared License) --</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email}) - {u.department || 'General'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Allocation Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Department budget code, project justification..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={loading}>
            Confirm Allocation
          </Button>
        </div>
      </form>
    </Modal>
  );
};

