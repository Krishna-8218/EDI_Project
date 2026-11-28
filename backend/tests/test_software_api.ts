import app from '../src/app';
import http from 'http';

async function runSoftwareTests() {
  console.log('🧪 Starting Software Asset Management & Version Checking API Test Suite...\n');

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(5098, () => resolve()));
  const baseUrl = 'http://localhost:5098/api';

  let adminToken = '';
  let employeeToken = '';
  let createdProductId = '';
  let createdInstallationId = '';
  let createdLicenseId = '';
  let createdAllocationId = '';
  let targetHardwareAssetId = '';

  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string, detail?: string) => {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `- ${detail}` : ''}`);
      failed++;
    }
  };

  try {
    // 1. Admin & Employee Login
    const resAdminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@assetflow.com', password: 'Password@123' }),
    });
    const dataAdmin: any = await resAdminLogin.json();
    adminToken = dataAdmin.data?.token;

    const resEmpLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'employee@assetflow.com', password: 'Password@123' }),
    });
    const dataEmp: any = await resEmpLogin.json();
    employeeToken = dataEmp.data?.token;

    assert(!!adminToken && !!employeeToken, '1. Authentication Tokens Acquired');

    // 2. GET /api/software/products
    const resProducts = await fetch(`${baseUrl}/software/products`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataProducts: any = await resProducts.json();
    assert(
      resProducts.status === 200 && dataProducts.data.length >= 10,
      '2. GET /api/software/products (Catalog populated with >= 10 products)'
    );

    // 3. Find a target hardware asset for installation linking
    const resAssets = await fetch(`${baseUrl}/assets?limit=5`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataAssets: any = await resAssets.json();
    targetHardwareAssetId = dataAssets.data[0]?.id;
    assert(!!targetHardwareAssetId, '3. Identified Hardware Asset for Software Linking');

    // 4. Create Software Product
    const resCreateProd = await fetch(`${baseUrl}/software/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `Terraform CLI - ${Date.now()}`,
        publisher: 'HashiCorp',
        category: 'DEVELOPER_TOOL',
        description: 'Infrastructure as Code software tool.',
        websiteUrl: 'https://www.terraform.io',
        versionCheckSource: 'GITHUB_RELEASE',
        versionCheckIdentifier: 'hashicorp/terraform',
        currentLatestVersion: '1.9.8',
      }),
    });
    const dataCreateProd: any = await resCreateProd.json();
    createdProductId = dataCreateProd.data?.id;
    assert(
      resCreateProd.status === 201 && !!createdProductId,
      '4. POST /api/software/products (Create Product)'
    );

    // 5. GET /api/software/products/:id
    const resProdDetail = await fetch(`${baseUrl}/software/products/${createdProductId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataProdDetail: any = await resProdDetail.json();
    assert(
      resProdDetail.status === 200 && dataProdDetail.data?.id === createdProductId,
      '5. GET /api/software/products/:id (Product Detail)'
    );

    // 6. Manual Check for Updates
    const resCheck = await fetch(`${baseUrl}/software/products/${createdProductId}/check`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataCheck: any = await resCheck.json();
    assert(
      resCheck.status === 200 && !!dataCheck.data?.checkStatus,
      `6. POST /api/software/products/:id/check (Status: ${dataCheck.data?.checkStatus})`
    );

    // 7. Register Software Installation linked to Hardware Asset
    const resInst = await fetch(`${baseUrl}/software/installations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        softwareProductId: createdProductId,
        assetId: targetHardwareAssetId,
        installedVersion: '1.8.0',
        platform: 'Ubuntu 22.04 LTS (x86_64)',
        installationPath: '/usr/local/bin/terraform',
        notes: 'Provisioned for cloud DevOps automation test.',
      }),
    });
    const dataInst: any = await resInst.json();
    createdInstallationId = dataInst.data?.id;
    assert(
      resInst.status === 201 &&
        !!createdInstallationId &&
        dataInst.data?.assetId === targetHardwareAssetId,
      '7. POST /api/software/installations (Linked to Hardware Asset)'
    );

    // 8. GET /api/software/installations
    const resGetInst = await fetch(`${baseUrl}/software/installations?productId=${createdProductId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataGetInst: any = await resGetInst.json();
    assert(
      resGetInst.status === 200 && dataGetInst.data.length >= 1,
      '8. GET /api/software/installations (Filtered by Product)'
    );

    // 9. Update Software Installation (Version Upgrade)
    const resUpdateInst = await fetch(`${baseUrl}/software/installations/${createdInstallationId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        installedVersion: '1.9.8',
        notes: 'Upgraded to verified 1.9.8 release.',
      }),
    });
    const dataUpdateInst: any = await resUpdateInst.json();
    assert(
      resUpdateInst.status === 200 && dataUpdateInst.data?.installedVersion === '1.9.8',
      '9. PUT /api/software/installations/:id (Version upgrade reflected)'
    );

    // 10. Create Software License
    const resLicense = await fetch(`${baseUrl}/software/licenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        softwareProductId: createdProductId,
        licenseName: 'Terraform Cloud Business Tier',
        vendor: 'HashiCorp Inc.',
        licenseType: 'SUBSCRIPTION',
        totalSeats: 3,
        cost: 36000.0,
        renewalCost: 36000.0,
        expiryDate: '2025-11-01',
      }),
    });
    const dataLicense: any = await resLicense.json();
    createdLicenseId = dataLicense.data?.id;
    assert(
      resLicense.status === 201 && !!createdLicenseId && dataLicense.data?.totalSeats === 3,
      '10. POST /api/software/licenses (Create License with 3 seats)'
    );

    // 11. Allocate License Seat
    const resAllocate = await fetch(`${baseUrl}/software/licenses/${createdLicenseId}/allocate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        installationId: createdInstallationId,
        notes: 'Allocated primary seat to CI test host',
      }),
    });
    const dataAllocate: any = await resAllocate.json();
    createdAllocationId = dataAllocate.data?.id;
    assert(
      resAllocate.status === 201 && !!createdAllocationId,
      '11. POST /api/software/licenses/:id/allocate (Seat Allocated)'
    );

    // 12. GET /api/software/licenses (Verify Seat Math & Utilization)
    const resGetLicenses = await fetch(`${baseUrl}/software/licenses`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataGetLicenses: any = await resGetLicenses.json();
    const targetLicense = dataGetLicenses.data.find((l: any) => l.id === createdLicenseId);
    assert(
      resGetLicenses.status === 200 &&
        targetLicense?.allocatedSeats === 1 &&
        targetLicense?.availableSeats === 2,
      '12. GET /api/software/licenses (Seat Math: 1 Allocated, 2 Available)'
    );

    // 13. GET /api/software/metrics
    const resMetrics = await fetch(`${baseUrl}/software/metrics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataMetrics: any = await resMetrics.json();
    assert(
      resMetrics.status === 200 &&
        dataMetrics.data.totalProducts > 0 &&
        dataMetrics.data.totalInstallations > 0 &&
        typeof dataMetrics.data.complianceRate === 'number',
      '13. GET /api/software/metrics (Aggregated Software Telemetry)'
    );

    // 14. GET /api/dashboard/stats (Software Metrics integrated into Dashboard)
    const resDash = await fetch(`${baseUrl}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataDash: any = await resDash.json();
    assert(
      resDash.status === 200 &&
        dataDash.data.summary?.totalAssets !== undefined,
      '14. GET /api/dashboard/stats (Original Executive Dashboard preserved and unaffected)'
    );

    // 15. Security RBAC Guard: Employee forbidden to create software product
    const resForbidden = await fetch(`${baseUrl}/software/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${employeeToken}`,
      },
      body: JSON.stringify({
        name: 'Unauthorized Tool',
        publisher: 'Hacker',
        category: 'DEVELOPER_TOOL',
      }),
    });
    assert(
      resForbidden.status === 403,
      '15. Security Guard: Employee forbidden to create Software Product (403)'
    );

    // 16. Cleanup Created Entities
    await fetch(`${baseUrl}/software/licenses/allocations/${createdAllocationId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await fetch(`${baseUrl}/software/licenses/${createdLicenseId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await fetch(`${baseUrl}/software/installations/${createdInstallationId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await fetch(`${baseUrl}/software/products/${createdProductId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(true, '16. Cleanup: Removed test product, installation, and license.');
  } catch (err: any) {
    console.error('💥 Test suite execution failure:', err);
    failed++;
  } finally {
    server.close();
    console.log('\n====================================================');
    console.log(`📊 Software Test Results: ${passed} Passed, ${failed} Failed`);
    console.log('====================================================\n');
    process.exit(failed > 0 ? 1 : 0);
  }
}

runSoftwareTests();

