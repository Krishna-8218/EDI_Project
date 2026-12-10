import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';
import { ApiResponse } from '../utils/apiResponse';

/**
 * Authenticates headless hardware RFID readers (e.g. Raspberry Pi MFRC522 client)
 * via the `x-device-key` HTTP header without weakening JWT user auth.
 */
export const requireDeviceAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const configuredKey = process.env.RFID_DEVICE_API_KEY || config.rfidDeviceApiKey;
  if (!configuredKey) {
    ApiResponse.error(
      res,
      'RFID device authentication is not configured on the server.',
      503
    );
    return;
  }

  const headerValue = req.headers['x-device-key'];
  const providedKey = Array.isArray(headerValue) ? headerValue[0] : headerValue;

  if (!providedKey) {
    ApiResponse.error(res, 'Missing device API key in x-device-key header.', 401);
    return;
  }

  const expectedBuf = Buffer.from(configuredKey, 'utf8');
  const providedBuf = Buffer.from(providedKey, 'utf8');

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    ApiResponse.error(res, 'Invalid device API key.', 401);
    return;
  }

  next();
};
