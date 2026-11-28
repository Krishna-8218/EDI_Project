import { Router } from 'express';
import { SoftwareController } from '../controllers/software.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  createSoftwareProductSchema,
  updateSoftwareProductSchema,
  createSoftwareInstallationSchema,
  updateSoftwareInstallationSchema,
  createSoftwareLicenseSchema,
  updateSoftwareLicenseSchema,
  allocateLicenseSeatSchema,
} from '../validations/software.validation';
import { Role } from '@prisma/client';

const router = Router();

// All software routes require authentication
router.use(requireAuth);

// -----------------------------------------------------------------------------
// METRICS (Must precede parameter routes)
// -----------------------------------------------------------------------------
router.get('/metrics', SoftwareController.getMetrics);

// -----------------------------------------------------------------------------
// VERSION CHECKS
// -----------------------------------------------------------------------------
router.post(
  '/products/check-all',
  requireRole(Role.ADMIN, Role.MANAGER),
  SoftwareController.checkAllUpdates
);

router.post(
  '/products/:id/check',
  requireRole(Role.ADMIN, Role.MANAGER),
  SoftwareController.checkForUpdates
);

// -----------------------------------------------------------------------------
// PRODUCTS
// -----------------------------------------------------------------------------
router.get('/products', SoftwareController.getAllProducts);
router.get('/products/:id', SoftwareController.getProductById);
router.post(
  '/products',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(createSoftwareProductSchema),
  SoftwareController.createProduct
);
router.put(
  '/products/:id',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(updateSoftwareProductSchema),
  SoftwareController.updateProduct
);
router.delete(
  '/products/:id',
  requireRole(Role.ADMIN),
  SoftwareController.deleteProduct
);

// -----------------------------------------------------------------------------
// INSTALLATIONS
// -----------------------------------------------------------------------------
router.get('/installations', SoftwareController.getAllInstallations);
router.post(
  '/installations',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(createSoftwareInstallationSchema),
  SoftwareController.createInstallation
);
router.put(
  '/installations/:id',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(updateSoftwareInstallationSchema),
  SoftwareController.updateInstallation
);
router.delete(
  '/installations/:id',
  requireRole(Role.ADMIN, Role.MANAGER),
  SoftwareController.deleteInstallation
);

// -----------------------------------------------------------------------------
// LICENSES & ALLOCATIONS
// -----------------------------------------------------------------------------
router.get('/licenses', SoftwareController.getAllLicenses);
router.post(
  '/licenses',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(createSoftwareLicenseSchema),
  SoftwareController.createLicense
);
router.put(
  '/licenses/:id',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(updateSoftwareLicenseSchema),
  SoftwareController.updateLicense
);
router.delete(
  '/licenses/:id',
  requireRole(Role.ADMIN),
  SoftwareController.deleteLicense
);

router.post(
  '/licenses/:id/allocate',
  requireRole(Role.ADMIN, Role.MANAGER),
  validateRequest(allocateLicenseSeatSchema),
  SoftwareController.allocateSeat
);

router.delete(
  '/licenses/allocations/:id',
  requireRole(Role.ADMIN, Role.MANAGER),
  SoftwareController.deallocateSeat
);

export default router;

