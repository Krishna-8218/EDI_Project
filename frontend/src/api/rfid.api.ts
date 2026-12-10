import api from './client';
import { Asset, RfidScanLog, RfidScanStatus } from '../types';

export interface GetRfidScansParams {
  page?: number;
  limit?: number;
  rfidUid?: string;
  assetId?: string;
  readerId?: string;
  scanResult?: RfidScanStatus;
  search?: string;
}

export const rfidApi = {
  getScans: (params?: GetRfidScansParams) =>
    api.get<RfidScanLog[]>('/rfid/scans', params),

  getLatestUnregistered: (readerId?: string) =>
    api.get<RfidScanLog | null>(
      '/rfid/scans/latest-unregistered',
      readerId ? { readerId } : undefined
    ),

  lookupByUid: (uid: string) =>
    api.get<Asset>(`/rfid/lookup/${encodeURIComponent(uid)}`),
};
