import { Request, Response, NextFunction } from 'express';
import { SoftwareService } from '../services/software.service';
import { ApiResponse } from '../utils/apiResponse';

export class SoftwareController {
  // Products
  static async getAllProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.getAllProducts(req.query as any);
      ApiResponse.paginated(
        res,
        result.products,
        result.pagination,
        'Software products retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  static async getProductById(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await SoftwareService.getProductById(req.params.id);
      ApiResponse.success(res, product, 'Software product details retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async createProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await SoftwareService.createProduct(req.body, req.user?.id);
      ApiResponse.created(res, product, 'Software product catalogued successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await SoftwareService.updateProduct(req.params.id, req.body, req.user?.id);
      ApiResponse.success(res, product, 'Software product updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async deleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.deleteProduct(req.params.id, req.user?.id);
      ApiResponse.success(res, result, 'Software product deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  // Version Checks
  static async checkForUpdates(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await SoftwareService.checkForUpdates(req.params.id, req.user?.id);
      ApiResponse.success(res, updated, 'Version check completed successfully');
    } catch (error) {
      next(error);
    }
  }

  static async checkAllUpdates(req: Request, res: Response, next: NextFunction) {
    try {
      const results = await SoftwareService.checkAllUpdates(req.user?.id);
      ApiResponse.success(res, results, 'Batch version check completed');
    } catch (error) {
      next(error);
    }
  }

  // Installations
  static async getAllInstallations(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.getAllInstallations(req.query as any);
      ApiResponse.paginated(
        res,
        result.installations,
        result.pagination,
        'Software installations retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  static async createInstallation(req: Request, res: Response, next: NextFunction) {
    try {
      const installation = await SoftwareService.createInstallation(req.body, req.user?.id);
      ApiResponse.created(res, installation, 'Software installation registered successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateInstallation(req: Request, res: Response, next: NextFunction) {
    try {
      const installation = await SoftwareService.updateInstallation(
        req.params.id,
        req.body,
        req.user?.id
      );
      ApiResponse.success(res, installation, 'Software installation updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async deleteInstallation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.deleteInstallation(req.params.id, req.user?.id);
      ApiResponse.success(res, result, 'Software installation removed successfully');
    } catch (error) {
      next(error);
    }
  }

  // Licenses
  static async getAllLicenses(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.getAllLicenses(req.query as any);
      ApiResponse.paginated(
        res,
        result.licenses,
        result.pagination,
        'Software licenses retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  static async createLicense(req: Request, res: Response, next: NextFunction) {
    try {
      const license = await SoftwareService.createLicense(req.body, req.user?.id);
      ApiResponse.created(res, license, 'Software license record created successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateLicense(req: Request, res: Response, next: NextFunction) {
    try {
      const license = await SoftwareService.updateLicense(req.params.id, req.body, req.user?.id);
      ApiResponse.success(res, license, 'Software license record updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async deleteLicense(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.deleteLicense(req.params.id, req.user?.id);
      ApiResponse.success(res, result, 'Software license record deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  static async allocateSeat(req: Request, res: Response, next: NextFunction) {
    try {
      const allocation = await SoftwareService.allocateLicenseSeat(
        req.params.id,
        req.body,
        req.user?.id
      );
      ApiResponse.created(res, allocation, 'License seat allocated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async deallocateSeat(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SoftwareService.deallocateLicenseSeat(req.params.id, req.user?.id);
      ApiResponse.success(res, result, 'License seat deallocated successfully');
    } catch (error) {
      next(error);
    }
  }

  // Metrics
  static async getMetrics(_req: Request, res: Response, next: NextFunction) {
    try {
      const metrics = await SoftwareService.getSoftwareDashboardMetrics();
      ApiResponse.success(res, metrics, 'Software asset telemetry retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}

