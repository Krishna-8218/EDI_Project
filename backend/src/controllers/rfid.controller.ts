import { Request, Response, NextFunction } from 'express';
import { RfidService } from '../services/rfid.service';
import { ApiResponse } from '../utils/apiResponse';

export class RfidController {
  static async recordScan(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await RfidService.recordScan(req.body);
      const statusCode = result.duplicateIgnored ? 200 : 201;
      const message = result.duplicateIgnored
        ? 'Duplicate RFID scan ignored within cooldown window'
        : result.matched
        ? 'RFID scan matched to asset'
        : 'Unregistered RFID scan recorded';

      ApiResponse.success(res, result, message, statusCode);
    } catch (error) {
      next(error);
    }
  }

  static async getScans(req: Request, res: Response, next: NextFunction) {
    try {
      const { scans, pagination } = await RfidService.getScans(req.query as any);
      ApiResponse.success(res, scans, 'RFID scan logs retrieved successfully', 200, pagination);
    } catch (error) {
      next(error);
    }
  }

  static async getLatestUnregistered(req: Request, res: Response, next: NextFunction) {
    try {
      const scan = await RfidService.getLatestUnregisteredScan(req.query as any);
      ApiResponse.success(
        res,
        scan,
        scan ? 'Latest unregistered RFID scan retrieved' : 'No unregistered RFID scans found',
        200
      );
    } catch (error) {
      next(error);
    }
  }

  static async lookupByUid(req: Request, res: Response, next: NextFunction) {
    try {
      const asset = await RfidService.lookupAssetByUid(req.params.uid);
      ApiResponse.success(res, asset, 'Asset retrieved by RFID UID', 200);
    } catch (error) {
      next(error);
    }
  }
}
