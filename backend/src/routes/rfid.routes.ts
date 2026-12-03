import { Router } from 'express';
import { RfidController } from '../controllers/rfid.controller';
import { requireDeviceAuth } from '../middleware/deviceAuth.middleware';
import { requireAuth } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  getLatestUnregisteredQuerySchema,
  getRfidScansQuerySchema,
  rfidLookupParamSchema,
  rfidScanSchema,
} from '../validations/rfid.validation';

const router = Router();

// Hardware reader endpoint (Raspberry Pi + MFRC522) authenticated via x-device-key
router.post(
  '/scan',
  requireDeviceAuth,
  validateRequest(rfidScanSchema),
  RfidController.recordScan
);

// Authenticated web/API endpoints for scan history and UID lookup
router.get(
  '/scans',
  requireAuth,
  validateRequest(getRfidScansQuerySchema),
  RfidController.getScans
);

router.get(
  '/scans/latest-unregistered',
  requireAuth,
  validateRequest(getLatestUnregisteredQuerySchema),
  RfidController.getLatestUnregistered
);

router.get(
  '/lookup/:uid',
  requireAuth,
  validateRequest(rfidLookupParamSchema),
  RfidController.lookupByUid
);

export default router;
