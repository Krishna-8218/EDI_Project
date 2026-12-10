import http from 'http';
import app from '../src/app';
import prisma from '../src/lib/prisma';

async function runRfidTests() {
  console.log('🧪 Starting AssetFlow RFID Integration API Test Suite...\n');

  const testDeviceKey = `test-rpi-key-${Date.now()}`;
  const originalDeviceKey = process.env.RFID_DEVICE_API_KEY;
  process.env.RFID_DEVICE_API_KEY = testDeviceKey;

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(5101, () => resolve()));
  const baseUrl = 'http://localhost:5101/api';

  const uniqueSuffix = Date.now().toString().slice(-6);
  const testUidRaw = ` 359027${uniqueSuffix} `;
  const testUidNormalized = `359027${uniqueSuffix}`;
  const readerId = `rpi3b-test-${uniqueSuffix}`;

  const createdAssetIds: string[] = [];
  const createdScanIds: string[] = [];

  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string, detail?: string) => {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` - ${detail}` : ''}`);
      failed++;
    }
  };

  try {
    // 1. Login as Admin & Employee
    const resAdminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@assetflow.com', password: 'Password@123' }),
    });
    const adminLoginJson: any = await resAdminLogin.json();
    const adminToken: string = adminLoginJson.data?.token;
    assert(resAdminLogin.status === 200 && !!adminToken, '1. Admin login');

    const resEmpLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'employee@assetflow.com', password: 'Password@123' }),
    });
    const empLoginJson: any = await resEmpLogin.json();
    const employeeToken: string = empLoginJson.data?.token;
    assert(resEmpLogin.status === 200 && !!employeeToken, '2. Employee login');

    // 2. Device Auth Rejection Tests
    const resNoKey = await fetch(`${baseUrl}/rfid/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rfidUid: testUidNormalized, readerId }),
    });
    assert(resNoKey.status === 401, '3. POST /api/rfid/scan rejects missing x-device-key (401)');

    const resBadKey = await fetch(`${baseUrl}/rfid/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-key': 'wrong-device-key',
      },
      body: JSON.stringify({ rfidUid: testUidNormalized, readerId }),
    });
    assert(resBadKey.status === 401, '4. POST /api/rfid/scan rejects invalid x-device-key (401)');

    // 3. Unregistered RFID Scan
    const resUnregScan = await fetch(`${baseUrl}/rfid/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-key': testDeviceKey,
      },
      body: JSON.stringify({
        rfidUid: testUidRaw,
        readerId,
        location: 'Hardware Bench 1',
      }),
    });
    const unregScanJson: any = await resUnregScan.json();
    if (unregScanJson.data?.scan?.id) createdScanIds.push(unregScanJson.data.scan.id);
    assert(
      resUnregScan.status === 201 &&
        unregScanJson.data?.matched === false &&
        unregScanJson.data?.duplicateIgnored === false &&
        unregScanJson.data?.scan?.rfidUid === testUidNormalized &&
        unregScanJson.data?.scan?.scanResult === 'UNREGISTERED',
      '5. POST /api/rfid/scan records UNREGISTERED scan with normalized UID'
    );

    // 4. Cooldown Duplicate Suppression (< 5s)
    const resDupScan = await fetch(`${baseUrl}/rfid/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-key': testDeviceKey,
      },
      body: JSON.stringify({
        rfidUid: testUidNormalized,
        readerId,
        location: 'Hardware Bench 1',
      }),
    });
    const dupScanJson: any = await resDupScan.json();
    assert(
      resDupScan.status === 200 &&
        dupScanJson.data?.duplicateIgnored === true &&
        dupScanJson.data?.scan?.id === unregScanJson.data?.scan?.id,
      '6. POST /api/rfid/scan suppresses duplicate scan within 5s cooldown'
    );

    // 5. Latest Unregistered Endpoint
    const resLatestUnreg = await fetch(
      `${baseUrl}/rfid/scans/latest-unregistered?readerId=${encodeURIComponent(readerId)}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const latestUnregJson: any = await resLatestUnreg.json();
    assert(
      resLatestUnreg.status === 200 &&
        latestUnregJson.data?.rfidUid === testUidNormalized,
      '7. GET /api/rfid/scans/latest-unregistered returns latest unregistered UID'
    );

    // 6. Create Asset with normalized RFID UID
    const resCreate1 = await fetch(`${baseUrl}/assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        assetTag: `RFID-TST-${uniqueSuffix}`,
        name: 'RFID Test Laptop',
        category: 'Laptop',
        rfidUid: ` ${testUidNormalized.toLowerCase()} `,
        location: 'Lab A',
      }),
    });
    const create1Json: any = await resCreate1.json();
    const asset1Id: string = create1Json.data?.id;
    if (asset1Id) createdAssetIds.push(asset1Id);
    assert(
      resCreate1.status === 201 && create1Json.data?.rfidUid === testUidNormalized,
      '8. POST /api/assets binds normalized rfidUid'
    );

    // 7. Duplicate RFID UID rejected on create
    const resCreateDup = await fetch(`${baseUrl}/assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        assetTag: `RFID-DUP-${uniqueSuffix}`,
        name: 'Duplicate UID Asset',
        category: 'Laptop',
        rfidUid: testUidNormalized,
      }),
    });
    assert(resCreateDup.status === 409, '9. POST /api/assets rejects duplicate rfidUid (409)');

    // 8. Asset Search includes rfidUid
    const resSearch = await fetch(
      `${baseUrl}/assets?search=${encodeURIComponent(testUidNormalized)}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const searchJson: any = await resSearch.json();
    assert(
      resSearch.status === 200 &&
        Array.isArray(searchJson.data) &&
        searchJson.data.some((a: any) => a.id === asset1Id),
      '10. GET /api/assets?search= finds asset by rfidUid'
    );

    // 9. Matched scan on a different readerId (bypasses readerId1 cooldown)
    const readerId2 = `rpi3b-gate-${uniqueSuffix}`;
    const resMatchedScan = await fetch(`${baseUrl}/rfid/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-key': testDeviceKey,
      },
      body: JSON.stringify({
        rfidUid: testUidNormalized,
        readerId: readerId2,
        location: 'Main Gate',
      }),
    });
    const matchedScanJson: any = await resMatchedScan.json();
    if (matchedScanJson.data?.scan?.id) createdScanIds.push(matchedScanJson.data.scan.id);
    assert(
      resMatchedScan.status === 201 &&
        matchedScanJson.data?.matched === true &&
        matchedScanJson.data?.scan?.scanResult === 'MATCHED' &&
        matchedScanJson.data?.asset?.id === asset1Id,
      '11. POST /api/rfid/scan matches bound asset and records MATCHED scan'
    );

    // 10. Asset Detail includes rfidScans
    const resDetail = await fetch(`${baseUrl}/assets/${asset1Id}`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    const detailJson: any = await resDetail.json();
    assert(
      resDetail.status === 200 &&
        Array.isArray(detailJson.data?.rfidScans) &&
        detailJson.data.rfidScans.length >= 1,
      '12. GET /api/assets/:id includes rfidScans history'
    );

    // 11. Lookup by UID
    const resLookup = await fetch(`${baseUrl}/rfid/lookup/${testUidNormalized}`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    const lookupJson: any = await resLookup.json();
    assert(
      resLookup.status === 200 && lookupJson.data?.id === asset1Id,
      '13. GET /api/rfid/lookup/:uid returns matched asset'
    );

    // 12. Scan history pagination & filtering
    const resScans = await fetch(
      `${baseUrl}/rfid/scans?rfidUid=${encodeURIComponent(testUidNormalized)}&page=1&limit=10`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const scansJson: any = await resScans.json();
    assert(
      resScans.status === 200 &&
        Array.isArray(scansJson.data) &&
        scansJson.data.length === 2 &&
        scansJson.pagination?.total === 2,
      '14. GET /api/rfid/scans returns paginated & filtered scan history'
    );

    // 13. Unauthenticated access rejected on protected RFID endpoints
    const resUnauthScans = await fetch(`${baseUrl}/rfid/scans`);
    assert(resUnauthScans.status === 401, '15. GET /api/rfid/scans requires JWT auth (401)');

    // 14. Clear rfidUid on update (null / empty string)
    const resClear = await fetch(`${baseUrl}/assets/${asset1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ rfidUid: null }),
    });
    const clearJson: any = await resClear.json();
    assert(
      resClear.status === 200 && clearJson.data?.rfidUid === null,
      '16. PUT /api/assets/:id supports clearing rfidUid with null'
    );

    // 15. Re-bind via update and clear with empty string
    const resRebind = await fetch(`${baseUrl}/assets/${asset1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ rfidUid: testUidNormalized }),
    });
    const rebindJson: any = await resRebind.json();
    const resClearEmpty = await fetch(`${baseUrl}/assets/${asset1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ rfidUid: '' }),
    });
    const clearEmptyJson: any = await resClearEmpty.json();
    assert(
      resRebind.status === 200 &&
        rebindJson.data?.rfidUid === testUidNormalized &&
        resClearEmpty.status === 200 &&
        clearEmptyJson.data?.rfidUid === null,
      '17. PUT /api/assets/:id rebinds and clears rfidUid with empty string'
    );

    // 16. Lookup 404 after clearing
    const resLookupMissing = await fetch(`${baseUrl}/rfid/lookup/${testUidNormalized}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      resLookupMissing.status === 404,
      '18. GET /api/rfid/lookup/:uid returns 404 when UID is unbound'
    );

    console.log(`\n📊 Summary: ${passed} Passed, ${failed} Failed`);
    if (failed > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('❌ Test suite error:', err);
    process.exitCode = 1;
  } finally {
    // Cleanup temporary test rows so existing DB data remains untouched
    try {
      if (createdScanIds.length > 0) {
        await prisma.rfidScanLog.deleteMany({ where: { id: { in: createdScanIds } } });
      }
      if (createdAssetIds.length > 0) {
        await prisma.asset.deleteMany({ where: { id: { in: createdAssetIds } } });
      }
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            { entityId: { in: [...createdAssetIds, ...createdScanIds] } },
            { description: { contains: uniqueSuffix } },
          ],
        },
      });
    } catch (cleanupErr) {
      console.error('⚠️ Cleanup error:', cleanupErr);
    }

    if (originalDeviceKey === undefined) {
      delete process.env.RFID_DEVICE_API_KEY;
    } else {
      process.env.RFID_DEVICE_API_KEY = originalDeviceKey;
    }

    await prisma.$disconnect();
    server.close();
  }
}

runRfidTests();
