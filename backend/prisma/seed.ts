import {
  PrismaClient,
  Role,
  UserStatus,
  AssetStatus,
  AssignmentStatus,
  MaintenanceType,
  MaintenanceStatus,
  ReportType,
  ReportStatus,
  SoftwareCategory,
  VersionCheckStatus,
  VersionCheckSource,
  LicenseType,
  LicenseStatus,
  Prisma,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting AssetFlow database seeding...');

  // 1. Clean existing records in reverse dependency order
  console.log('🧹 Cleaning existing records...');
  await prisma.auditLog.deleteMany();
  await prisma.softwareLicenseAllocation.deleteMany();
  await prisma.softwareInstallation.deleteMany();
  await prisma.softwareLicense.deleteMany();
  await prisma.softwareVersionCheckHistory.deleteMany();
  await prisma.softwareProduct.deleteMany();
  await prisma.assetReport.deleteMany();
  await prisma.maintenance.deleteMany();
  await prisma.assetAssignment.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.user.deleteMany();

  // 2. Hash default password for all seed accounts
  const salt = await bcrypt.genSalt(10);
  const defaultPasswordHash = await bcrypt.hash('Password@123', salt);

  // 3. Seed Users (10 Users)
  console.log('👤 Seeding Users...');
  const users = await Promise.all([
    prisma.user.create({
      data: {
        name: 'System Admin',
        email: 'admin@assetflow.com',
        password: defaultPasswordHash,
        role: Role.ADMIN,
        department: 'Executive Administration',
        phone: '+1-555-0101',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-ADM-001',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Operations Manager',
        email: 'manager@assetflow.com',
        password: defaultPasswordHash,
        role: Role.MANAGER,
        department: 'IT Operations',
        phone: '+1-555-0102',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-MGR-002',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Standard Employee',
        email: 'employee@assetflow.com',
        password: defaultPasswordHash,
        role: Role.EMPLOYEE,
        department: 'Software Engineering',
        phone: '+1-555-0103',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-EMP-003',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Devon Patel',
        email: 'devon.patel@assetflow.com',
        password: defaultPasswordHash,
        role: Role.EMPLOYEE,
        department: 'Software Engineering',
        phone: '+1-555-0104',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-EMP-004',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Claire Beauchamp',
        email: 'claire.beauchamp@assetflow.com',
        password: defaultPasswordHash,
        role: Role.MANAGER,
        department: 'Finance & Accounting',
        phone: '+1-555-0105',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-MGR-005',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Marcus Vance',
        email: 'marcus.vance@assetflow.com',
        password: defaultPasswordHash,
        role: Role.EMPLOYEE,
        department: 'Research & Development',
        phone: '+1-555-0106',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-EMP-006',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Elena Rostova',
        email: 'elena.rostova@assetflow.com',
        password: defaultPasswordHash,
        role: Role.MANAGER,
        department: 'Facilities & Security',
        phone: '+1-555-0107',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-MGR-007',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Liam Zhang',
        email: 'liam.zhang@assetflow.com',
        password: defaultPasswordHash,
        role: Role.EMPLOYEE,
        department: 'Design & UX',
        phone: '+1-555-0108',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-EMP-008',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Sophia Alvarez',
        email: 'sophia.alvarez@assetflow.com',
        password: defaultPasswordHash,
        role: Role.EMPLOYEE,
        department: 'Marketing & Sales',
        phone: '+1-555-0109',
        status: UserStatus.ACTIVE,
        rfidCardId: 'CARD-EMP-009',
      },
    }),
    prisma.user.create({
      data: {
        name: 'James Wilson',
        email: 'james.wilson@assetflow.com',
        password: defaultPasswordHash,
        role: Role.EMPLOYEE,
        department: 'Human Resources',
        phone: '+1-555-0110',
        status: UserStatus.INACTIVE,
        rfidCardId: 'CARD-EMP-010',
      },
    }),
  ]);
  console.log(`✅ Created ${users.length} Users`);

  const [
    adminUser,
    managerUser,
    employeeUser,
    devonUser,
    claireUser,
    marcusUser,
    elenaUser,
    liamUser,
    sophiaUser,
  ] = users;

  // 4. Seed Assets (20 Assets across Laptop, Desktop, Monitor, Mobile, Tablet, Printer, Networking, Furniture)
  console.log('💻 Seeding Assets...');
  const assetData = [
    {
      assetTag: 'AST-LAP-001',
      name: 'MacBook Pro 16" M3 Max',
      category: 'Laptop',
      description: 'Apple M3 Max 16-core CPU, 40-core GPU, 64GB Unified Memory, 2TB SSD, Space Black.',
      serialNumber: 'SN-APL-MBP16-9081',
      manufacturer: 'Apple Inc.',
      model: 'MacBook Pro 16-inch 2023',
      purchaseDate: new Date('2024-01-10T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(3999.0),
      warrantyExpiry: new Date('2027-01-10T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Engineering Bay Desk 4',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-WS-021',
      name: 'HP Z8 G5 High-Performance Developer Workstation',
      category: 'Developer Workstation',
      description: 'Dual Intel Xeon Gold 6430 64-core, 128GB DDR5 ECC, 2x 2TB NVMe PCIe Gen5, NVIDIA RTX 6000 Ada 48GB.',
      serialNumber: 'SN-HP-Z8G5-9921',
      manufacturer: 'HP Inc.',
      model: 'Z8 G5 Tower',
      purchaseDate: new Date('2024-03-01T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(8950.0),
      warrantyExpiry: new Date('2027-03-01T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'AI Development Lab Station 1',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-SRV-022',
      name: 'Dell PowerEdge R760 Rack Server',
      category: 'Server',
      description: 'Dual Intel Xeon Platinum 8480+, 256GB RAM, 8x 3.84TB SAS SSD RAID 10, Redundant 1400W Platinum PSUs.',
      serialNumber: 'SN-DELL-R760-4491',
      manufacturer: 'Dell Technologies',
      model: 'PowerEdge R760',
      purchaseDate: new Date('2023-11-05T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(14500.0),
      warrantyExpiry: new Date('2028-11-05T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Main Data Center Rack 04-U12',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-NAS-023',
      name: 'Synology DiskStation DS1821+ NAS',
      category: 'Storage Device',
      description: '8-bay enterprise network attached storage, AMD Ryzen V1500B quad-core, 32GB ECC RAM, 8x 16TB Seagate IronWolf Pro.',
      serialNumber: 'SN-SYN-DS1821-3312',
      manufacturer: 'Synology Inc.',
      model: 'DiskStation DS1821+',
      purchaseDate: new Date('2023-07-15T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(3200.0),
      warrantyExpiry: new Date('2026-07-15T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Data Center Storage Row B',
      condition: 'Good',
    },
    {
      assetTag: 'AST-UPS-024',
      name: 'APC Smart-UPS On-Line SRT 5000VA',
      category: 'UPS Unit',
      description: 'Double-conversion online battery backup, 4500 Watts / 5000 VA, pure sinewave, network management card included.',
      serialNumber: 'SN-APC-SRT5K-7712',
      manufacturer: 'Schneider Electric / APC',
      model: 'SRT5KRMXLT',
      purchaseDate: new Date('2023-01-20T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(4100.0),
      warrantyExpiry: new Date('2026-01-20T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Server Room Power Rack 1',
      condition: 'Good',
    },
    {
      assetTag: 'AST-RTR-025',
      name: 'Ubiquiti UniFi Dream Machine Pro',
      category: 'Router',
      description: 'All-in-one enterprise network gateway, 10G SFP+ WAN/LAN, integrated 8-port GbE switch, 3.5 Gbps IDS/IPS throughput.',
      serialNumber: 'SN-UBQ-UDMPRO-0045',
      manufacturer: 'Ubiquiti Networks',
      model: 'UDM-Pro',
      purchaseDate: new Date('2023-05-10T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(499.0),
      warrantyExpiry: new Date('2025-05-10T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Floor 2 Network Staging Closet',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-SW-026',
      name: 'Cisco Catalyst 9300 48-Port PoE+ Switch',
      category: 'Switch',
      description: 'Enterprise stackable layer-3 managed switch, 48x 10/100/1000 PoE+ ports (740W power budget), modular uplinks.',
      serialNumber: 'SN-CSCO-C9300-8841',
      manufacturer: 'Cisco Systems',
      model: 'C9300-48P',
      purchaseDate: new Date('2023-04-18T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(6200.0),
      warrantyExpiry: new Date('2028-04-18T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Core Network Rack 02-U24',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-AP-027',
      name: 'Aruba AP-635 Campus Access Point',
      category: 'Access Point',
      description: 'Wi-Fi 6E (802.11ax) tri-radio 2x2:2 MIMO campus access point, Bluetooth 5 and Zigbee IoT radio, dual 2.5 Gbps Smart Rate uplink.',
      serialNumber: 'SN-ARUB-AP635-1120',
      manufacturer: 'HPE Aruba Networking',
      model: 'AP-635',
      purchaseDate: new Date('2023-08-22T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1150.0),
      warrantyExpiry: new Date('2028-08-22T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Floor 3 Open Workspace West',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-FW-028',
      name: 'Fortinet FortiGate 100F Next-Gen Firewall',
      category: 'Hardware Firewall',
      description: 'Hardware-accelerated next-gen security appliance, 1 Gbps threat protection, 10 GE SFP+ ports, redundant power supplies.',
      serialNumber: 'SN-FTNT-FG100F-6632',
      manufacturer: 'Fortinet Inc.',
      model: 'FortiGate 100F',
      purchaseDate: new Date('2023-03-30T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(5400.0),
      warrantyExpiry: new Date('2026-03-30T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Perimeter Security DMZ Rack',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-SCN-029',
      name: 'Fujitsu fi-8170 High-Speed Sheetfed Scanner',
      category: 'Scanner',
      description: '70 ppm / 140 ipm duplex document scanner, 100-sheet ADF, Clear Image Capture technology, USB 3.2 and Ethernet.',
      serialNumber: 'SN-FUJ-FI8170-4419',
      manufacturer: 'Ricoh / Fujitsu',
      model: 'fi-8170',
      purchaseDate: new Date('2023-09-12T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1295.0),
      warrantyExpiry: new Date('2026-09-12T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Legal & Compliance Room 204',
      condition: 'Good',
    },
    {
      assetTag: 'AST-CNF-030',
      name: 'Logitech Rally Bar Ultra-HD Video Conference System',
      category: 'Conference-Room Equipment',
      description: 'All-in-one video bar with AI viewfinder, motorized PTZ camera with 15x zoom, adaptive beamforming microphone array.',
      serialNumber: 'SN-LOGI-RLYB-2201',
      manufacturer: 'Logitech',
      model: 'Rally Bar Graphite',
      purchaseDate: new Date('2023-10-05T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(3999.0),
      warrantyExpiry: new Date('2026-10-05T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Boardroom Alpha (12-Seat)',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-PER-031',
      name: 'Dell Thunderbolt Dock WD22TB4 Modular Dock',
      category: 'Peripherals',
      description: 'Thunderbolt 4 dual 4K / single 8K dock, 130W Power Delivery to Dell systems, modular swap-ready cable.',
      serialNumber: 'SN-DELL-WD22-9904',
      manufacturer: 'Dell Technologies',
      model: 'WD22TB4',
      purchaseDate: new Date('2024-01-25T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(380.0),
      warrantyExpiry: new Date('2027-01-25T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Engineering Bay Desk 4',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-LAP-002',
      name: 'Dell Precision 7680 Workstation',
      category: 'Laptop',
      description: 'Intel Core i9-13950HX, 64GB DDR5, NVIDIA RTX 4000 Ada 12GB, 1TB NVMe SSD.',
      serialNumber: 'SN-DELL-PR76-4412',
      manufacturer: 'Dell Technologies',
      model: 'Precision 7680',
      purchaseDate: new Date('2024-02-15T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(3450.0),
      warrantyExpiry: new Date('2027-02-15T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'IT Storage Room 102',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-LAP-003',
      name: 'Lenovo ThinkPad X1 Carbon Gen 11',
      category: 'Laptop',
      description: 'Intel Core i7-1365U, 32GB LPDDR5, 1TB SSD, 14" 2.8K OLED Display.',
      serialNumber: 'SN-LEN-X1C11-8890',
      manufacturer: 'Lenovo',
      model: 'ThinkPad X1 Carbon Gen 11',
      purchaseDate: new Date('2023-11-20T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(2150.0),
      warrantyExpiry: new Date('2026-11-20T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Finance Office Desk 12',
      condition: 'Good',
    },
    {
      assetTag: 'AST-LAP-004',
      name: 'HP EliteBook 840 G10',
      category: 'Laptop',
      description: 'Intel Core i5-1335U, 16GB RAM, 512GB SSD, Windows 11 Pro Enterprise.',
      serialNumber: 'SN-HP-EB840-7721',
      manufacturer: 'HP Inc.',
      model: 'EliteBook 840 G10',
      purchaseDate: new Date('2023-08-14T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1450.0),
      warrantyExpiry: new Date('2026-08-14T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'IT Storage Room 102',
      condition: 'Good',
    },
    {
      assetTag: 'AST-DSK-005',
      name: 'Apple Mac Studio M2 Ultra',
      category: 'Desktop',
      description: 'M2 Ultra 24-core CPU, 76-core GPU, 128GB Unified Memory, 4TB SSD.',
      serialNumber: 'SN-APL-MCS-5512',
      manufacturer: 'Apple Inc.',
      model: 'Mac Studio 2023',
      purchaseDate: new Date('2023-09-01T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(5999.0),
      warrantyExpiry: new Date('2026-09-01T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Creative Studio Suite A',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-DSK-006',
      name: 'Dell OptiPlex 7010 Micro',
      category: 'Desktop',
      description: 'Intel Core i7-13700T, 32GB RAM, 512GB NVMe SSD, Ultra compact form factor.',
      serialNumber: 'SN-DELL-OPT70-3321',
      manufacturer: 'Dell Technologies',
      model: 'OptiPlex 7010 Micro',
      purchaseDate: new Date('2023-05-18T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1100.0),
      warrantyExpiry: new Date('2026-05-18T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Reception Desk 1',
      condition: 'Good',
    },
    {
      assetTag: 'AST-MON-007',
      name: 'Dell UltraSharp 32 4K USB-C Hub Monitor (U3223QE)',
      category: 'Monitor',
      description: '31.5" 4K UHD IPS Black, 90W Power Delivery, RJ45 Ethernet hub built-in.',
      serialNumber: 'SN-DELL-U32-9901',
      manufacturer: 'Dell Technologies',
      model: 'U3223QE',
      purchaseDate: new Date('2023-10-12T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(820.0),
      warrantyExpiry: new Date('2026-10-12T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Engineering Bay Desk 4',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-MON-008',
      name: 'LG UltraFine 27" 5K Display',
      category: 'Monitor',
      description: '27MD5KL-B 5K IPS Panel with Thunderbolt 3 connectivity and stereo speakers.',
      serialNumber: 'SN-LG-5K27-1123',
      manufacturer: 'LG Electronics',
      model: '27MD5KL-B',
      purchaseDate: new Date('2023-04-05T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1299.0),
      warrantyExpiry: new Date('2026-04-05T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Creative Studio Suite A',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-MOB-009',
      name: 'iPhone 15 Pro Max 256GB',
      category: 'Mobile',
      description: 'A17 Pro chip, Titanium design, 48MP camera system, USB-C enterprise provisioned.',
      serialNumber: 'SN-APL-IP15PM-8832',
      manufacturer: 'Apple Inc.',
      model: 'iPhone 15 Pro Max',
      purchaseDate: new Date('2023-10-01T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1199.0),
      warrantyExpiry: new Date('2025-10-01T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Executive Suite 401',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-MOB-010',
      name: 'Samsung Galaxy S24 Ultra 512GB',
      category: 'Mobile',
      description: 'Snapdragon 8 Gen 3, S-Pen included, Titanium Gray, Knox Enterprise Security.',
      serialNumber: 'SN-SAM-S24U-4402',
      manufacturer: 'Samsung Electronics',
      model: 'Galaxy S24 Ultra',
      purchaseDate: new Date('2024-02-10T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1399.0),
      warrantyExpiry: new Date('2026-02-10T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'IT Mobile Safe Room',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-TAB-011',
      name: 'iPad Pro 12.9" M2 Wi-Fi + Cellular 256GB',
      category: 'Tablet',
      description: 'Liquid Retina XDR Mini-LED display, Apple Pencil 2 support, Magic Keyboard bundled.',
      serialNumber: 'SN-APL-IPD12-6619',
      manufacturer: 'Apple Inc.',
      model: 'iPad Pro 12.9 6th Gen',
      purchaseDate: new Date('2023-07-22T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1499.0),
      warrantyExpiry: new Date('2025-07-22T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Marketing Department Desk 3',
      condition: 'Good',
    },
    {
      assetTag: 'AST-TAB-012',
      name: 'Panasonic Toughbook G2 Rugged Tablet',
      category: 'Tablet',
      description: 'MIL-STD-810H, IP65 water/dust resistant, 10.1" 1000 nit sunlight viewable screen.',
      serialNumber: 'SN-PAN-TBG2-9901',
      manufacturer: 'Panasonic Corporation',
      model: 'FZ-G2',
      purchaseDate: new Date('2022-06-11T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(2850.0),
      warrantyExpiry: new Date('2025-06-11T00:00:00Z'),
      status: AssetStatus.DAMAGED,
      location: 'Security Maintenance Bay',
      condition: 'Damaged',
    },
    {
      assetTag: 'AST-PRN-013',
      name: 'HP LaserJet Enterprise Flow MFP M635z',
      category: 'Printer',
      description: 'High-speed heavy-duty monochrome multi-function printer with dual-sided scanning.',
      serialNumber: 'SN-HP-MFPM635-1234',
      manufacturer: 'HP Inc.',
      model: 'LaserJet Flow M635z',
      purchaseDate: new Date('2022-03-15T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(3200.0),
      warrantyExpiry: new Date('2025-03-15T00:00:00Z'),
      status: AssetStatus.UNDER_MAINTENANCE,
      location: 'Main Copy & Print Hub 1st Floor',
      condition: 'Fair',
    },
    {
      assetTag: 'AST-PRN-014',
      name: 'Epson WorkForce Enterprise WF-C21000',
      category: 'Printer',
      description: '100 ppm ultra-high speed color departmental inkjet copier and booklet finisher.',
      serialNumber: 'SN-EPS-WFC21-9988',
      manufacturer: 'Epson Corporation',
      model: 'WF-C21000',
      purchaseDate: new Date('2023-01-20T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(8500.0),
      warrantyExpiry: new Date('2026-01-20T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Administration Print Center',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-NET-015',
      name: 'Cisco Catalyst 9300 48-Port PoE+ Switch',
      category: 'Networking',
      description: '48-Port PoE+ Gigabit managed core switch with 4x 10G SFP+ uplink module.',
      serialNumber: 'SN-CSCO-9300-48P-01',
      manufacturer: 'Cisco Systems',
      model: 'C9300-48P-E',
      purchaseDate: new Date('2023-05-10T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(4650.0),
      warrantyExpiry: new Date('2028-05-10T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Server Room Rack 01',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-NET-016',
      name: 'Fortinet FortiGate 200F Security Gateway Firewall',
      category: 'Networking',
      description: 'Next-Gen enterprise firewall, 27 Gbps firewall throughput, SSL inspection.',
      serialNumber: 'SN-FTNT-FG200F-7741',
      manufacturer: 'Fortinet Inc.',
      model: 'FortiGate 200F',
      purchaseDate: new Date('2023-08-01T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(6200.0),
      warrantyExpiry: new Date('2026-08-01T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Server Room Rack 01',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-NET-017',
      name: 'Cisco Meraki MR57 Wi-Fi 6E Indoor Access Point',
      category: 'Networking',
      description: 'Tri-band 802.11axe 8x8:8 multi-gigabit cloud managed enterprise wireless AP.',
      serialNumber: 'SN-MRK-MR57-3312',
      manufacturer: 'Cisco Meraki',
      model: 'MR57-HW',
      purchaseDate: new Date('2023-09-15T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1400.0),
      warrantyExpiry: new Date('2028-09-15T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Building A Central Atrium Ceiling',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-FUR-018',
      name: 'Herman Miller Aeron Ergonomic Task Chair (Size B)',
      category: 'Furniture',
      description: 'Graphite frame, PostureFit SL lumbar support, fully adjustable arms.',
      serialNumber: 'SN-HM-AERON-8831',
      manufacturer: 'Herman Miller',
      model: 'Aeron Remastered',
      purchaseDate: new Date('2023-02-14T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1695.0),
      warrantyExpiry: new Date('2035-02-14T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Executive Office 401',
      condition: 'Excellent',
    },
    {
      assetTag: 'AST-FUR-019',
      name: 'Steelcase Gesture Ergonomic Office Chair',
      category: 'Furniture',
      description: '3D LiveBack technology, Core Equalizer, 360-degree rotating armrests.',
      serialNumber: 'SN-SC-GESTURE-2210',
      manufacturer: 'Steelcase Inc.',
      model: 'Gesture Series',
      purchaseDate: new Date('2023-03-10T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1480.0),
      warrantyExpiry: new Date('2035-03-10T00:00:00Z'),
      status: AssetStatus.AVAILABLE,
      location: 'Conference Room Beta',
      condition: 'Good',
    },
    {
      assetTag: 'AST-FUR-020',
      name: 'Uplift V2 Commercial Dual-Motor Standing Desk (72" x 30")',
      category: 'Furniture',
      description: 'Solid walnut butcher block top, advanced memory keypad, integrated wire management.',
      serialNumber: 'SN-UPL-V2-7230-01',
      manufacturer: 'Uplift Desk',
      model: 'V2-Commercial',
      purchaseDate: new Date('2023-06-01T00:00:00Z'),
      purchasePrice: new Prisma.Decimal(1250.0),
      warrantyExpiry: new Date('2038-06-01T00:00:00Z'),
      status: AssetStatus.ASSIGNED,
      location: 'Engineering Bay Desk 4',
      condition: 'Excellent',
    },
  ];

  const assets = await Promise.all(
    assetData.map((item) => prisma.asset.create({ data: item }))
  );
  console.log(`✅ Created ${assets.length} Assets`);

  // 5. Seed Asset Assignments
  console.log('📋 Seeding Asset Assignments...');
  const assignments = await Promise.all([
    prisma.assetAssignment.create({
      data: {
        assetId: assets[0].id, // AST-LAP-001 (MacBook Pro 16)
        userId: devonUser.id,
        assignedAt: new Date('2024-01-15T09:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Assigned for senior software engineering and mobile development.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[2].id, // AST-LAP-003 (ThinkPad X1)
        userId: claireUser.id,
        assignedAt: new Date('2023-11-25T10:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Assigned for financial audits and management reporting.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[4].id, // AST-DSK-005 (Mac Studio)
        userId: liamUser.id,
        assignedAt: new Date('2023-09-05T14:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Assigned for UI/UX rendering, 3D motion graphics, and video production.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[6].id, // AST-MON-007 (Dell UltraSharp 32)
        userId: devonUser.id,
        assignedAt: new Date('2023-10-15T11:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Secondary dual-monitor setup for software engineering.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[7].id, // AST-MON-008 (LG 5K)
        userId: liamUser.id,
        assignedAt: new Date('2023-09-05T14:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Color-calibrated reference display for design studio.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[8].id, // AST-MOB-009 (iPhone 15 Pro Max)
        userId: adminUser.id,
        assignedAt: new Date('2023-10-05T09:30:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Executive corporate mobile phone with secure MDM container.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[10].id, // AST-TAB-011 (iPad Pro)
        userId: sophiaUser.id,
        assignedAt: new Date('2023-08-01T13:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Client presentations, trade shows, and sales demos.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[17].id, // AST-FUR-018 (Aeron Chair)
        userId: adminUser.id,
        assignedAt: new Date('2023-02-15T10:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Executive suite ergonomic seating.',
      },
    }),
    prisma.assetAssignment.create({
      data: {
        assetId: assets[19].id, // AST-FUR-020 (Standing Desk)
        userId: devonUser.id,
        assignedAt: new Date('2023-06-05T09:00:00Z'),
        status: AssignmentStatus.ACTIVE,
        notes: 'Engineering workstation motorized sit-stand desk.',
      },
    }),
    // Historical Returned Assignment
    prisma.assetAssignment.create({
      data: {
        assetId: assets[1].id, // AST-LAP-002 (Dell Precision)
        userId: marcusUser.id,
        assignedAt: new Date('2024-02-20T09:00:00Z'),
        returnedAt: new Date('2024-05-15T17:00:00Z'),
        status: AssignmentStatus.RETURNED,
        notes: 'Temporary loaner laptop during ML model training phase. [Returned in pristine condition]',
      },
    }),
  ]);
  console.log(`✅ Created ${assignments.length} Asset Assignments`);

  // 6. Seed Maintenance Records
  console.log('🔧 Seeding Maintenance Records...');
  const maintenanceRecords = await Promise.all([
    prisma.maintenance.create({
      data: {
        assetId: assets[12].id, // AST-PRN-013 (HP LaserJet MFP)
        title: 'Fuser Roller Replacement & Optics Cleaning',
        description: 'Scheduled preventive service to replace worn fuser kit and clear duplex sensor jams.',
        maintenanceType: MaintenanceType.CORRECTIVE,
        scheduledDate: new Date('2024-06-20T09:00:00Z'),
        cost: new Prisma.Decimal(280.0),
        status: MaintenanceStatus.IN_PROGRESS,
        performedBy: 'HP Certified Field Engineer (Mark Sanders)',
      },
    }),
    prisma.maintenance.create({
      data: {
        assetId: assets[11].id, // AST-TAB-012 (Panasonic Toughbook)
        title: 'Screen Glass Replacement & Pressure Sealing',
        description: 'Digitizer cracked during field operation. Sent for Panasonic factory certified re-glassing.',
        maintenanceType: MaintenanceType.CORRECTIVE,
        scheduledDate: new Date('2024-06-18T10:00:00Z'),
        cost: new Prisma.Decimal(450.0),
        status: MaintenanceStatus.SCHEDULED,
        performedBy: 'Panasonic Authorized Depot',
      },
    }),
    prisma.maintenance.create({
      data: {
        assetId: assets[14].id, // AST-NET-015 (Cisco Catalyst 9300)
        title: 'IOS-XE Firmware Security Upgrade & Fan Dusting',
        description: 'Upgraded to Cisco IOS-XE Cupertino 17.9.4a LTS release with patched zero-day CVEs.',
        maintenanceType: MaintenanceType.PREVENTIVE,
        scheduledDate: new Date('2024-04-10T02:00:00Z'),
        completedDate: new Date('2024-04-10T04:30:00Z'),
        cost: new Prisma.Decimal(0.0),
        status: MaintenanceStatus.COMPLETED,
        performedBy: 'IT Infrastructure Team',
      },
    }),
    prisma.maintenance.create({
      data: {
        assetId: assets[13].id, // AST-PRN-014 (Epson WF-C21000)
        title: 'Quarterly Printhead Alignment and Ink Purge',
        description: 'Routine maintenance check, waste ink box replacement, paper feed roller vacuuming.',
        maintenanceType: MaintenanceType.ROUTINE,
        scheduledDate: new Date('2024-05-15T11:00:00Z'),
        completedDate: new Date('2024-05-15T12:30:00Z'),
        cost: new Prisma.Decimal(120.0),
        status: MaintenanceStatus.COMPLETED,
        performedBy: 'Epson Enterprise Support',
      },
    }),
  ]);
  console.log(`✅ Created ${maintenanceRecords.length} Maintenance Records`);

  // 7. Seed Asset Reports (Incident / Damage / Loss)
  console.log('📝 Seeding Asset Reports...');
  const reports = await Promise.all([
    prisma.assetReport.create({
      data: {
        assetId: assets[11].id, // AST-TAB-012 (Panasonic Toughbook)
        reportedBy: elenaUser.id,
        type: ReportType.DAMAGE,
        description: 'Corner dropped on asphalt dock during morning perimeter inspection; touchscreen digitizer cracked.',
        status: ReportStatus.UNDER_REVIEW,
      },
    }),
    prisma.assetReport.create({
      data: {
        assetId: assets[12].id, // AST-PRN-013 (HP LaserJet)
        reportedBy: claireUser.id,
        type: ReportType.ISSUE,
        description: 'Printer making loud grinding noise during duplex booklet printing and throwing error 50.4 Fuser Error.',
        status: ReportStatus.UNDER_REVIEW,
      },
    }),
    prisma.assetReport.create({
      data: {
        assetId: assets[18].id, // AST-FUR-019 (Steelcase Chair)
        reportedBy: employeeUser.id,
        type: ReportType.ISSUE,
        description: 'Right armrest height lock mechanism is slipping down under normal forearm weight.',
        status: ReportStatus.PENDING,
      },
    }),
    prisma.assetReport.create({
      data: {
        assetId: assets[3].id, // AST-LAP-004 (HP EliteBook)
        reportedBy: devonUser.id,
        type: ReportType.ISSUE,
        description: 'Battery health showing 78% after firmware update. Requested battery diagnostic check.',
        status: ReportStatus.RESOLVED,
        resolvedAt: new Date('2024-05-10T16:00:00Z'),
      },
    }),
  ]);
  console.log(`✅ Created ${reports.length} Asset Reports`);

  // 8. Seed Audit Logs
  console.log('🛡️ Seeding Audit Logs...');
  const auditLogs = await Promise.all([
    prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action: 'USER_REGISTERED',
        entity: 'User',
        entityId: adminUser.id,
        description: 'System Administrator account created with full administrative privileges.',
        createdAt: new Date('2024-01-01T08:00:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action: 'ASSET_CREATED',
        entity: 'Asset',
        entityId: assets[0].id,
        description: 'Created asset: MacBook Pro 16" M3 Max (AST-LAP-001).',
        createdAt: new Date('2024-01-10T09:15:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: managerUser.id,
        action: 'ASSET_ASSIGNED',
        entity: 'AssetAssignment',
        entityId: assignments[0].id,
        description: 'Asset AST-LAP-001 assigned to Devon Patel (Software Engineering).',
        createdAt: new Date('2024-01-15T09:00:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action: 'ASSET_CREATED',
        entity: 'Asset',
        entityId: assets[4].id,
        description: 'Created asset: Apple Mac Studio M2 Ultra (AST-DSK-005).',
        createdAt: new Date('2023-09-01T10:00:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: managerUser.id,
        action: 'ASSET_ASSIGNED',
        entity: 'AssetAssignment',
        entityId: assignments[2].id,
        description: 'Asset AST-DSK-005 assigned to Liam Zhang (Design & UX).',
        createdAt: new Date('2023-09-05T14:00:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: elenaUser.id,
        action: 'REPORT_DAMAGE',
        entity: 'AssetReport',
        entityId: reports[0].id,
        description: 'Filed damage report for Panasonic Toughbook (AST-TAB-012).',
        createdAt: new Date('2024-06-18T09:30:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: managerUser.id,
        action: 'MAINTENANCE_CREATED',
        entity: 'Maintenance',
        entityId: maintenanceRecords[0].id,
        description: 'Scheduled corrective maintenance for HP LaserJet MFP M635z.',
        createdAt: new Date('2024-06-20T09:00:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: managerUser.id,
        action: 'MAINTENANCE_COMPLETED',
        entity: 'Maintenance',
        entityId: maintenanceRecords[2].id,
        description: 'Completed Cisco Catalyst 9300 IOS-XE security firmware upgrade.',
        createdAt: new Date('2024-04-10T04:30:00Z'),
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action: 'USER_LOGIN',
        entity: 'User',
        entityId: adminUser.id,
        description: 'Admin user logged into AssetFlow dashboard.',
        createdAt: new Date('2024-06-21T08:00:00Z'),
      },
    }),
  ]);
  console.log(`✅ Created ${auditLogs.length} Audit Logs`);

  // 9. Seed Software Products Catalog (Exact 25 Enterprise Products)
  console.log('📦 Seeding Software Products Catalog (25 verified enterprise products)...');
  const catalogProductsData = [
    // --- Operating Systems (1-3) ---
    {
      name: 'Microsoft Windows 11',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.OPERATING_SYSTEM,
      description: 'Modern corporate client operating system with BitLocker, Credential Guard, and Zero Trust security architecture.',
      websiteUrl: 'https://www.microsoft.com/windows',
      supportedPlatforms: 'x64, ARM64',
      licenseModel: 'Per-Device OEM / Enterprise Volume License',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '23H2 (Build 22631.4317)',
      currentReleaseDate: new Date('2024-10-08T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'October 2024 cumulative security baseline.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Ubuntu Linux',
      publisher: 'Canonical Ltd.',
      category: SoftwareCategory.OPERATING_SYSTEM,
      description: 'Enterprise open-source Linux operating system for server workloads, cloud infrastructure, and workstations.',
      websiteUrl: 'https://ubuntu.com',
      supportedPlatforms: 'x86_64, ARM64, s390x, RISC-V',
      licenseModel: 'Open Source (GPL / Canonical Ubuntu Pro)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '24.04.1 LTS',
      currentReleaseDate: new Date('2024-08-29T00:00:00Z'),
      checkStatus: VersionCheckStatus.UPDATE_AVAILABLE,
      checkMessage: 'Ubuntu 24.04.1 LTS point release available from 22.04 LTS.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Windows Server',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.OPERATING_SYSTEM,
      description: 'Enterprise server platform with Hyper-V virtualization, Active Directory Domain Services, and secure multi-cloud bridging.',
      websiteUrl: 'https://www.microsoft.com/windows-server',
      supportedPlatforms: 'x64',
      licenseModel: 'Per-Core Licensing (Standard / Datacenter)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '2022 CU (Build 20348.2762)',
      currentReleaseDate: new Date('2024-10-08T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Verified Windows Server update channel.',
      lastCheckedAt: new Date(),
    },

    // --- Browsers (4-6) ---
    {
      name: 'Google Chrome',
      publisher: 'Google LLC',
      category: SoftwareCategory.BROWSER,
      description: 'Secure enterprise browser with cloud management policies, sandboxing, and Google Workspace integration.',
      websiteUrl: 'https://chromeenterprise.google',
      supportedPlatforms: 'Windows, macOS, Linux, Android, iOS',
      licenseModel: 'Freeware (Proprietary)',
      versionCheckSource: VersionCheckSource.VENDOR_FEED,
      versionCheckIdentifier: 'chrome',
      currentLatestVersion: '130.0.6723.70',
      currentReleaseDate: new Date('2024-10-22T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Official Google VersionHistory API channel.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Mozilla Firefox',
      publisher: 'Mozilla Corporation',
      category: SoftwareCategory.BROWSER,
      description: 'Fast, private enterprise browser with Extended Support Release (ESR) channel and GPO group policy templates.',
      websiteUrl: 'https://www.mozilla.org/firefox/enterprise/',
      supportedPlatforms: 'Windows, macOS, Linux',
      licenseModel: 'Open Source (Mozilla Public License 2.0)',
      versionCheckSource: VersionCheckSource.VENDOR_FEED,
      versionCheckIdentifier: 'firefox',
      currentLatestVersion: '132.0',
      currentReleaseDate: new Date('2024-10-29T00:00:00Z'),
      checkStatus: VersionCheckStatus.UPDATE_AVAILABLE,
      checkMessage: 'Live release checked from Mozilla Product Details API.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Microsoft Edge',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.BROWSER,
      description: 'Chromium-based enterprise browser with built-in Microsoft Defender SmartScreen and Intune management sync.',
      websiteUrl: 'https://www.microsoft.com/edge',
      supportedPlatforms: 'Windows, macOS, Linux, iOS, Android',
      licenseModel: 'Freeware (Proprietary)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '130.0.2849.56',
      currentReleaseDate: new Date('2024-10-24T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Enterprise stable release channel.',
      lastCheckedAt: new Date(),
    },

    // --- Developer Tools (7-12) ---
    {
      name: 'Visual Studio Code',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.DEVELOPER_TOOL,
      description: 'Lightweight and powerful source-code editor with built-in Git, debugging, IntelliSense, and extensions ecosystem.',
      websiteUrl: 'https://code.visualstudio.com',
      supportedPlatforms: 'Windows, macOS, Linux, Web',
      licenseModel: 'Freeware / MIT (Core Code OSS)',
      versionCheckSource: VersionCheckSource.GITHUB_RELEASE,
      versionCheckIdentifier: 'microsoft/vscode',
      currentLatestVersion: '1.95.1',
      currentReleaseDate: new Date('2024-10-20T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Verified upstream GitHub release.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Git',
      publisher: 'Git Community',
      category: SoftwareCategory.DEVELOPER_TOOL,
      description: 'Fast, scalable, distributed version control system with cryptographic integrity for corporate codebases.',
      websiteUrl: 'https://git-scm.com',
      supportedPlatforms: 'Windows, macOS, Linux',
      licenseModel: 'Open Source (GNU GPL v2)',
      versionCheckSource: VersionCheckSource.GITHUB_RELEASE,
      versionCheckIdentifier: 'git-for-windows/git',
      currentLatestVersion: '2.47.0',
      currentReleaseDate: new Date('2024-10-08T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Up to date with official upstream GitHub release.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Node.js',
      publisher: 'OpenJS Foundation',
      category: SoftwareCategory.DEVELOPER_TOOL,
      description: 'Asynchronous event-driven JavaScript runtime built on Chrome V8 engine for enterprise scalable server applications.',
      websiteUrl: 'https://nodejs.org',
      supportedPlatforms: 'Windows, macOS, Linux',
      licenseModel: 'Open Source (MIT)',
      versionCheckSource: VersionCheckSource.VENDOR_FEED,
      versionCheckIdentifier: 'nodejs',
      currentLatestVersion: '20.18.0',
      currentReleaseDate: new Date('2024-10-03T00:00:00Z'),
      latestSecurityAdvisory: 'Node.js security advisory CVE-2024-36138 affects runtimes prior to 20.15.0.',
      checkStatus: VersionCheckStatus.SECURITY_UPDATE_URGENT,
      checkMessage: 'Security advisory CVE-2024-36138 flags older runtimes in active use.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Python',
      publisher: 'Python Software Foundation',
      category: SoftwareCategory.DEVELOPER_TOOL,
      description: 'High-level programming language emphasizing readability, scripting automation, and machine learning computation.',
      websiteUrl: 'https://www.python.org',
      supportedPlatforms: 'Windows, macOS, Linux',
      licenseModel: 'Open Source (PSF License)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '3.12.7',
      currentReleaseDate: new Date('2024-10-01T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Official PSF stable security maintenance release.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Docker Desktop',
      publisher: 'Docker Inc.',
      category: SoftwareCategory.DEVELOPER_TOOL,
      description: 'Container development environment with Docker Engine, Docker CLI, Kubernetes, and Compose integration.',
      websiteUrl: 'https://www.docker.com/products/docker-desktop',
      supportedPlatforms: 'Windows, macOS, Linux',
      licenseModel: 'Commercial Subscription (Docker Business / Pro)',
      versionCheckSource: VersionCheckSource.VENDOR_FEED,
      versionCheckIdentifier: 'docker-desktop',
      currentLatestVersion: '4.35.1',
      currentReleaseDate: new Date('2024-10-18T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Official Docker Desktop AppCast release feed.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Postman',
      publisher: 'Postman Inc.',
      category: SoftwareCategory.DEVELOPER_TOOL,
      description: 'API development, automated testing, mocking, and API documentation platform for enterprise engineering squads.',
      websiteUrl: 'https://www.postman.com',
      supportedPlatforms: 'Windows, macOS, Linux, Web',
      licenseModel: 'Freemium / Per-Seat Subscription (Enterprise Plan)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '11.18.0',
      currentReleaseDate: new Date('2024-10-15T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Enterprise channel up to date.',
      lastCheckedAt: new Date(),
    },

    // --- Productivity and Collaboration (13-17) ---
    {
      name: 'Microsoft 365',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.PRODUCTIVITY,
      description: 'Enterprise office and cloud productivity suite comprising Word, Excel, PowerPoint, Outlook, and OneDrive sync.',
      websiteUrl: 'https://www.microsoft.com/microsoft-365',
      supportedPlatforms: 'Windows, macOS, iOS, Android, Web',
      licenseModel: 'Per-User Subscription (E5 Enterprise)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '2409.18025.20104',
      currentReleaseDate: new Date('2024-10-08T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Enterprise monthly channel current build.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Adobe Acrobat',
      publisher: 'Adobe Inc.',
      category: SoftwareCategory.PRODUCTIVITY,
      description: 'Complete PDF solution for creating, signing, editing, and encrypting corporate PDF documents and legal forms.',
      websiteUrl: 'https://www.adobe.com/acrobat.html',
      supportedPlatforms: 'Windows, macOS, Web',
      licenseModel: 'Per-User Subscription (Adobe Document Cloud Enterprise)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '24.003.20180',
      currentReleaseDate: new Date('2024-09-17T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Continuous track release baseline.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Microsoft Teams',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.COLLABORATION,
      description: 'Unified enterprise communication workspace featuring chat, HD video conferencing, VoIP calling, and SharePoint sync.',
      websiteUrl: 'https://www.microsoft.com/microsoft-teams',
      supportedPlatforms: 'Windows, macOS, Linux, iOS, Android',
      licenseModel: 'Included with M365 Enterprise / Standalone Seat',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '24277.502.3161.3007',
      currentReleaseDate: new Date('2024-10-15T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'New Teams 2.1 client baseline.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Zoom Workplace',
      publisher: 'Zoom Video Communications',
      category: SoftwareCategory.COLLABORATION,
      description: 'AI-first unified communication and collaboration platform with Zoom Rooms, Meetings, Team Chat, and Phone.',
      websiteUrl: 'https://zoom.us',
      supportedPlatforms: 'Windows, macOS, Linux, iOS, Android',
      licenseModel: 'Per-Host Subscription (Enterprise Plus)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '6.2.3.44318',
      currentReleaseDate: new Date('2024-09-23T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Verified official client release.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Slack',
      publisher: 'Salesforce / Slack',
      category: SoftwareCategory.COLLABORATION,
      description: 'Team messaging platform with Slack Connect, enterprise search, huddles, and workflow automation apps.',
      websiteUrl: 'https://slack.com',
      supportedPlatforms: 'Windows, macOS, Linux, iOS, Android',
      licenseModel: 'Per-User Subscription (Enterprise Grid)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '4.40.126',
      currentReleaseDate: new Date('2024-10-15T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Stable production channel.',
      lastCheckedAt: new Date(),
    },

    // --- Database and Web Infrastructure (18-21) ---
    {
      name: 'PostgreSQL',
      publisher: 'PostgreSQL Global Development Group',
      category: SoftwareCategory.DATABASE,
      description: 'The Worlds Most Advanced Open Source Relational Database, with high ACID compliance, JSONB, and concurrency.',
      websiteUrl: 'https://www.postgresql.org',
      supportedPlatforms: 'Linux, Windows, macOS',
      licenseModel: 'Open Source (PostgreSQL License)',
      versionCheckSource: VersionCheckSource.DOCKER_HUB,
      versionCheckIdentifier: 'postgres',
      currentLatestVersion: '16.4',
      currentReleaseDate: new Date('2024-08-08T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Official Docker Hub verified repository tag 16.4.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'MySQL',
      publisher: 'Oracle Corporation',
      category: SoftwareCategory.DATABASE,
      description: 'Relational database management system with InnoDB storage engine, replication clusters, and enterprise audit plugins.',
      websiteUrl: 'https://www.mysql.com',
      supportedPlatforms: 'Linux, Windows, macOS',
      licenseModel: 'GPL v2 / Oracle Commercial Enterprise Edition',
      versionCheckSource: VersionCheckSource.DOCKER_HUB,
      versionCheckIdentifier: 'mysql',
      currentLatestVersion: '8.4.3',
      currentReleaseDate: new Date('2024-10-15T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Docker Hub verified LTS release 8.4.3.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Microsoft SQL Server',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.DATABASE,
      description: 'Enterprise relational database with Always On availability groups, in-memory OLTP, and Azure Synapse Link.',
      websiteUrl: 'https://www.microsoft.com/sql-server',
      supportedPlatforms: 'Windows, Linux, Docker',
      licenseModel: 'Per-Core / Server+CAL Commercial License',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '2022 CU15 (16.0.4145.4)',
      currentReleaseDate: new Date('2024-09-24T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Cumulative Update 15 baseline.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Nginx',
      publisher: 'F5 Inc. / Nginx',
      category: SoftwareCategory.DATABASE,
      description: 'High-performance HTTP web server, reverse proxy, load balancer, and caching server.',
      websiteUrl: 'https://nginx.org',
      supportedPlatforms: 'Linux, FreeBSD, Windows',
      licenseModel: 'Open Source (2-clause BSD-like) / NGINX Plus',
      versionCheckSource: VersionCheckSource.DOCKER_HUB,
      versionCheckIdentifier: 'nginx',
      currentLatestVersion: '1.27.2',
      currentReleaseDate: new Date('2024-10-02T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Docker Hub official mainline tag 1.27.2.',
      lastCheckedAt: new Date(),
    },

    // --- Security, Backup and Management (22-25) ---
    {
      name: 'Microsoft Defender',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.SECURITY,
      description: 'Comprehensive endpoint protection, next-generation antivirus, EDR capabilities, and automated threat investigation.',
      websiteUrl: 'https://www.microsoft.com/security',
      supportedPlatforms: 'Windows, macOS, Linux, Android, iOS',
      licenseModel: 'Included with Windows / Defender for Endpoint E5',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '4.18.24090.11',
      currentReleaseDate: new Date('2024-10-10T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Platform and antimalware signature engine up to date.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Veeam Backup & Replication',
      publisher: 'Veeam Software',
      category: SoftwareCategory.BACKUP,
      description: 'Data resilience and recovery solution for VMware vSphere, Hyper-V, physical servers, and AWS/Azure cloud instances.',
      websiteUrl: 'https://www.veeam.com',
      supportedPlatforms: 'Windows, Linux, VMware, Hyper-V',
      licenseModel: 'Universal License (VUL) / Per-Workload Subscription',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '12.2.0.334',
      currentReleaseDate: new Date('2024-08-28T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Verified cumulative patch release.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'AnyDesk',
      publisher: 'AnyDesk Software GmbH',
      category: SoftwareCategory.SECURITY,
      description: 'Secure enterprise remote desktop and IT assistance tool with TLS 1.2 encryption and centralized console access.',
      websiteUrl: 'https://anydesk.com',
      supportedPlatforms: 'Windows, macOS, Linux, Android, iOS',
      licenseModel: 'Per-Seat / Concurrent Connection Subscription (Enterprise)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '8.1.0',
      currentReleaseDate: new Date('2024-09-12T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Verified official client release.',
      lastCheckedAt: new Date(),
    },
    {
      name: 'Microsoft Intune',
      publisher: 'Microsoft Corporation',
      category: SoftwareCategory.DEVICE_MANAGEMENT,
      description: 'Cloud-based unified endpoint management for corporate smartphones, tablets, laptops, and compliance policies.',
      websiteUrl: 'https://endpoint.microsoft.com',
      supportedPlatforms: 'Cloud (Windows, macOS, iOS, Android)',
      licenseModel: 'Per-User Subscription (Intune Plan 1 / EMS E5)',
      versionCheckSource: VersionCheckSource.NONE,
      versionCheckIdentifier: null,
      currentLatestVersion: '2409 (Service Release)',
      currentReleaseDate: new Date('2024-09-14T00:00:00Z'),
      checkStatus: VersionCheckStatus.UP_TO_DATE,
      checkMessage: 'Provisioned automatically via Microsoft Endpoint Manager.',
      lastCheckedAt: new Date(),
    },
  ];

  const softwareProducts = await Promise.all(
    catalogProductsData.map((prod) =>
      prisma.softwareProduct.upsert({
        where: { name: prod.name },
        update: prod,
        create: prod,
      })
    )
  );
  console.log(`✅ Seeded ${softwareProducts.length} Software Products (25 requested catalog products)`);

  // Map products by name for easy linking
  const prodMap = new Map(softwareProducts.map((p) => [p.name, p]));

  // 10. Seed Software Assets in central Asset table (AST-SFT-001 through AST-SFT-025)
  console.log('💻 Seeding Software Asset Inventory Records into central Asset table...');
  const softwareAssetTags = [
    { tag: 'AST-SFT-001', name: 'Microsoft Windows 11 Enterprise', prod: 'Microsoft Windows 11', cat: 'Operating System', model: '23H2 (x64)' },
    { tag: 'AST-SFT-002', name: 'Ubuntu Linux 24.04 LTS Server', prod: 'Ubuntu Linux', cat: 'Operating System', model: '24.04.1 LTS' },
    { tag: 'AST-SFT-003', name: 'Windows Server 2022 Datacenter', prod: 'Windows Server', cat: 'Operating System', model: '2022 Datacenter' },
    { tag: 'AST-SFT-004', name: 'Google Chrome Enterprise Browser', prod: 'Google Chrome', cat: 'Browser', model: 'v130.0.6723.70' },
    { tag: 'AST-SFT-005', name: 'Mozilla Firefox Enterprise Browser', prod: 'Mozilla Firefox', cat: 'Browser', model: 'v132.0 ESR' },
    { tag: 'AST-SFT-006', name: 'Microsoft Edge Enterprise Browser', prod: 'Microsoft Edge', cat: 'Browser', model: 'v130.0.2849.56' },
    { tag: 'AST-SFT-007', name: 'Visual Studio Code IDE', prod: 'Visual Studio Code', cat: 'Developer Tool', model: 'v1.95.1 (x64)' },
    { tag: 'AST-SFT-008', name: 'Git Distributed SCM', prod: 'Git', cat: 'Developer Tool', model: 'v2.47.0' },
    { tag: 'AST-SFT-009', name: 'Node.js LTS JavaScript Runtime', prod: 'Node.js', cat: 'Developer Tool', model: 'v20.18.0 LTS' },
    { tag: 'AST-SFT-010', name: 'Python Language Environment', prod: 'Python', cat: 'Developer Tool', model: 'v3.12.7' },
    { tag: 'AST-SFT-011', name: 'Docker Desktop Engine', prod: 'Docker Desktop', cat: 'Developer Tool', model: 'v4.35.1' },
    { tag: 'AST-SFT-012', name: 'Postman Enterprise API Platform', prod: 'Postman', cat: 'Developer Tool', model: 'v11.18.0' },
    { tag: 'AST-SFT-013', name: 'Microsoft 365 Enterprise E5 Suite', prod: 'Microsoft 365', cat: 'Productivity', model: 'Enterprise E5' },
    { tag: 'AST-SFT-014', name: 'Adobe Acrobat Pro Enterprise', prod: 'Adobe Acrobat', cat: 'Productivity', model: 'v24.003 Continuous' },
    { tag: 'AST-SFT-015', name: 'Microsoft Teams Enterprise Client', prod: 'Microsoft Teams', cat: 'Collaboration', model: 'v24277 Client' },
    { tag: 'AST-SFT-016', name: 'Zoom Workplace Enterprise Communications', prod: 'Zoom Workplace', cat: 'Collaboration', model: 'v6.2.3' },
    { tag: 'AST-SFT-017', name: 'Slack Enterprise Grid Workspace', prod: 'Slack', cat: 'Collaboration', model: 'v4.40.126' },
    { tag: 'AST-SFT-018', name: 'PostgreSQL Relational Database Engine', prod: 'PostgreSQL', cat: 'Database', model: 'v16.4 Enterprise' },
    { tag: 'AST-SFT-019', name: 'MySQL Community & Enterprise Server', prod: 'MySQL', cat: 'Database', model: 'v8.4.3 LTS' },
    { tag: 'AST-SFT-020', name: 'Microsoft SQL Server Enterprise', prod: 'Microsoft SQL Server', cat: 'Database', model: '2022 CU15' },
    { tag: 'AST-SFT-021', name: 'Nginx High-Performance Web Server', prod: 'Nginx', cat: 'Database', model: 'v1.27.2' },
    { tag: 'AST-SFT-022', name: 'Microsoft Defender for Endpoint', prod: 'Microsoft Defender', cat: 'Security', model: 'v4.18.24090' },
    { tag: 'AST-SFT-023', name: 'Veeam Backup & Replication Enterprise', prod: 'Veeam Backup & Replication', cat: 'Backup', model: 'v12.2 Enterprise Plus' },
    { tag: 'AST-SFT-024', name: 'AnyDesk Enterprise Remote Support', prod: 'AnyDesk', cat: 'Security', model: 'v8.1.0' },
    { tag: 'AST-SFT-025', name: 'Microsoft Intune Endpoint Management', prod: 'Microsoft Intune', cat: 'Device Management', model: 'v2409 Cloud' },
  ];

  await Promise.all(
    softwareAssetTags.map((item) => {
      const prod = prodMap.get(item.prod);
      return prisma.asset.upsert({
        where: { assetTag: item.tag },
        update: {
          name: item.name,
          category: item.cat,
          model: item.model,
          softwareProductId: prod?.id,
        },
        create: {
          assetTag: item.tag,
          name: item.name,
          category: item.cat,
          description: prod?.description || item.name,
          serialNumber: `SFT-${item.tag}-DEMO`,
          manufacturer: prod?.publisher || 'Enterprise Vendor',
          model: item.model,
          purchaseDate: new Date('2024-01-01T00:00:00Z'),
          purchasePrice: new Prisma.Decimal(0.0),
          warrantyExpiry: new Date('2026-01-01T00:00:00Z'),
          status: AssetStatus.AVAILABLE,
          location: 'Enterprise Software Fleet',
          condition: prod?.checkStatus === VersionCheckStatus.SECURITY_UPDATE_URGENT ? 'Security Update Urgent' : 'Good',
          softwareProductId: prod?.id,
        },
      });
    })
  );
  console.log(`✅ Seeded ${softwareAssetTags.length} Software Asset Inventory Records in central Asset table`);

  // 11. Seed Software Licenses (Fictional Internal Demonstration Identifiers)
  console.log('💳 Seeding Software Licenses & Seat Contracts...');
  const now = new Date();
  const licensesData = [
    {
      prodName: 'Microsoft 365',
      licenseName: 'Microsoft 365 E5 Enterprise Suite',
      licenseKeyIdentifier: 'LIC-M365-DEMO-9912',
      licenseType: LicenseType.SUBSCRIPTION,
      vendor: 'Microsoft Corporation',
      totalSeats: 30,
      cost: new Prisma.Decimal(285000.0),
      renewalCost: new Prisma.Decimal(285000.0),
      purchaseDate: new Date('2024-01-01T00:00:00Z'),
      expiryDate: new Date('2025-01-01T00:00:00Z'),
      renewalDate: new Date('2024-12-15T00:00:00Z'),
      status: LicenseStatus.ACTIVE,
      notes: 'Annual corporate subscription covering Word, Excel, Teams, and Cloud Security.',
    },
    {
      prodName: 'Microsoft Defender',
      licenseName: 'Microsoft Defender for Endpoint Plan 2',
      licenseKeyIdentifier: 'LIC-DEFENDER-DEMO-4401',
      licenseType: LicenseType.SEAT_BASED,
      vendor: 'Microsoft Corporation',
      totalSeats: 25,
      cost: new Prisma.Decimal(195000.0),
      renewalCost: new Prisma.Decimal(195000.0),
      purchaseDate: new Date('2024-02-15T00:00:00Z'),
      expiryDate: new Date('2025-02-15T00:00:00Z'),
      renewalDate: new Date('2025-01-20T00:00:00Z'),
      status: LicenseStatus.ACTIVE,
      notes: '24/7 Managed endpoint threat protection and behavioral telemetry.',
    },
    {
      prodName: 'Visual Studio Code',
      licenseName: 'GitHub Enterprise & Copilot Developer Seats',
      licenseKeyIdentifier: 'LIC-GH-COPILOT-1294',
      licenseType: LicenseType.SUBSCRIPTION,
      vendor: 'GitHub / Microsoft',
      totalSeats: 15,
      cost: new Prisma.Decimal(145000.0),
      renewalCost: new Prisma.Decimal(145000.0),
      purchaseDate: new Date('2024-03-01T00:00:00Z'),
      expiryDate: new Date('2025-03-01T00:00:00Z'),
      renewalDate: new Date('2025-02-15T00:00:00Z'),
      status: LicenseStatus.ACTIVE,
      notes: 'Developer AI pair programming seat allocations for Engineering bay.',
    },
    {
      prodName: 'Veeam Backup & Replication',
      licenseName: 'Veeam Universal License (VUL) - Production Backup',
      licenseKeyIdentifier: 'LIC-VEEAM-VAS-7721',
      licenseType: LicenseType.SUBSCRIPTION,
      vendor: 'Veeam Software Group',
      totalSeats: 5,
      cost: new Prisma.Decimal(85000.0),
      renewalCost: new Prisma.Decimal(85000.0),
      purchaseDate: new Date(now.getTime() - 345 * 24 * 60 * 60 * 1000),
      expiryDate: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000), // Expiring in 20 days!
      renewalDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      status: LicenseStatus.EXPIRING_SOON,
      notes: 'Covers core ESXi clusters and PowerEdge production physical backup instances.',
    },
    {
      prodName: 'Slack',
      licenseName: 'Slack Enterprise Grid Workspace Plan',
      licenseKeyIdentifier: 'LIC-SLACK-BIZ-5582',
      licenseType: LicenseType.SEAT_BASED,
      vendor: 'Salesforce / Slack',
      totalSeats: 4, // Intentionally 4 seats to demonstrate over-allocation detection!
      cost: new Prisma.Decimal(45000.0),
      renewalCost: new Prisma.Decimal(45000.0),
      purchaseDate: new Date('2024-04-01T00:00:00Z'),
      expiryDate: new Date('2025-04-01T00:00:00Z'),
      renewalDate: new Date('2025-03-15T00:00:00Z'),
      status: LicenseStatus.OVER_ALLOCATED,
      notes: 'Contract seat capacity is 4, but 5 users currently require active workspace access.',
    },
  ];

  const licenses = await Promise.all(
    licensesData.map(async (lic) => {
      const prod = prodMap.get(lic.prodName);
      const existing = await prisma.softwareLicense.findFirst({
        where: { licenseKeyIdentifier: lic.licenseKeyIdentifier },
      });
      if (existing) {
        return prisma.softwareLicense.update({
          where: { id: existing.id },
          data: {
            licenseName: lic.licenseName,
            licenseType: lic.licenseType,
            vendor: lic.vendor,
            totalSeats: lic.totalSeats,
            cost: lic.cost,
            renewalCost: lic.renewalCost,
            expiryDate: lic.expiryDate,
            renewalDate: lic.renewalDate,
            status: lic.status,
            notes: lic.notes,
          },
        });
      }
      return prisma.softwareLicense.create({
        data: {
          softwareProductId: prod!.id,
          licenseName: lic.licenseName,
          licenseKeyIdentifier: lic.licenseKeyIdentifier,
          licenseType: lic.licenseType,
          vendor: lic.vendor,
          totalSeats: lic.totalSeats,
          cost: lic.cost,
          renewalCost: lic.renewalCost,
          purchaseDate: lic.purchaseDate,
          expiryDate: lic.expiryDate,
          renewalDate: lic.renewalDate,
          status: lic.status,
          notes: lic.notes,
        },
      });
    })
  );
  console.log(`✅ Seeded ${licenses.length} Software Licenses`);

  // 12. Seed Device-Specific Software Installations Linked to Hardware Assets
  console.log('💻 Seeding Software Installations on Physical Endpoints...');
  const macbook = assets[0]; // AST-LAP-001 (MacBook Pro 16)
  const dellLaptop = assets[1]; // AST-LAP-002 (Dell Precision)
  const thinkpad = assets[2]; // AST-LAP-003 (ThinkPad X1)
  const macStudio = assets[4]; // AST-DSK-005 (Mac Studio)
  const workstation = assets.find((a) => a.assetTag === 'AST-WS-021') || assets[0];
  const server = assets.find((a) => a.assetTag === 'AST-SRV-022') || assets[1];

  const installationConfigs = [
    // MacBook Pro 16 (Devon Patel)
    {
      prod: 'Visual Studio Code',
      asset: macbook,
      user: devonUser,
      ver: '1.92.0',
      plat: 'macOS Sonoma 14.5 (Apple Silicon)',
      path: '/Applications/Visual Studio Code.app',
      status: VersionCheckStatus.UPDATE_AVAILABLE,
      notes: 'Developer primary code editor. Update 1.95.1 is pending deployment.',
    },
    {
      prod: 'Node.js',
      asset: macbook,
      user: devonUser,
      ver: '18.16.0',
      plat: 'macOS Sonoma 14.5 (Darwin arm64)',
      path: '/usr/local/bin/node',
      status: VersionCheckStatus.SECURITY_UPDATE_URGENT,
      notes: 'Node.js runtime v18.16.0 contains CVE-2024-36138. Urgent security upgrade to v20.18.0 required.',
    },
    {
      prod: 'Slack',
      asset: macbook,
      user: devonUser,
      ver: '4.40.126',
      plat: 'macOS Sonoma 14.5',
      path: '/Applications/Slack.app',
      status: VersionCheckStatus.UP_TO_DATE,
    },
    {
      prod: 'Mozilla Firefox',
      asset: macbook,
      user: devonUser,
      ver: '128.0.3',
      plat: 'macOS Sonoma 14.5',
      path: '/Applications/Firefox.app',
      status: VersionCheckStatus.UPDATE_AVAILABLE,
      notes: 'Firefox 132.0 release available.',
    },

    // HP Z8 Developer Workstation (AI Lab)
    {
      prod: 'Visual Studio Code',
      asset: workstation,
      user: marcusUser,
      ver: '1.95.1',
      plat: 'Ubuntu 22.04 LTS (x86_64)',
      path: '/usr/bin/code',
      status: VersionCheckStatus.UP_TO_DATE,
    },
    {
      prod: 'PostgreSQL',
      asset: workstation,
      user: marcusUser,
      ver: '15.2',
      plat: 'Ubuntu 22.04 LTS (Docker Container)',
      path: '/var/lib/postgresql/data',
      status: VersionCheckStatus.COMPATIBILITY_REVIEW,
      notes: 'Running on PostgreSQL 15.2. Upgrade to 16.4 requires pg_upgrade compatibility review.',
    },
    {
      prod: 'Git',
      asset: workstation,
      user: marcusUser,
      ver: '2.47.0',
      plat: 'Linux x86_64',
      path: '/usr/bin/git',
      status: VersionCheckStatus.UP_TO_DATE,
    },

    // Dell PowerEdge Server (Production)
    {
      prod: 'PostgreSQL',
      asset: server,
      user: null,
      ver: '16.4',
      plat: 'Ubuntu Server 24.04 LTS Bare-Metal',
      path: '/var/lib/postgresql/16/main',
      status: VersionCheckStatus.UP_TO_DATE,
      notes: 'Production primary relational cluster. Up to date.',
    },
    {
      prod: 'Nginx',
      asset: server,
      user: null,
      ver: '1.27.2',
      plat: 'Ubuntu Server 24.04 LTS',
      path: '/etc/nginx',
      status: VersionCheckStatus.UP_TO_DATE,
      notes: 'Production edge reverse proxy and TLS terminator.',
    },
    {
      prod: 'Veeam Backup & Replication',
      asset: server,
      user: null,
      ver: '12.2.0.334',
      plat: 'Windows Server 2022 Datacenter',
      path: 'C:\\Program Files\\Veeam\\Backup and Replication',
      status: VersionCheckStatus.UP_TO_DATE,
      notes: 'Enterprise backup agent active on core server.',
    },

    // Lenovo ThinkPad X1 (Claire Beauchamp - Finance)
    {
      prod: 'Microsoft 365',
      asset: thinkpad,
      user: claireUser,
      ver: '2409.18025.20104',
      plat: 'Windows 11 Enterprise 23H2',
      path: 'C:\\Program Files\\Microsoft Office\\root',
      status: VersionCheckStatus.UP_TO_DATE,
    },
    {
      prod: 'Microsoft Defender',
      asset: thinkpad,
      user: claireUser,
      ver: '4.18.24090.11',
      plat: 'Windows 11 Enterprise 23H2',
      path: 'C:\\Program Files\\Windows Defender',
      status: VersionCheckStatus.UP_TO_DATE,
    },
    {
      prod: 'Slack',
      asset: thinkpad,
      user: claireUser,
      ver: '4.40.126',
      plat: 'Windows 11 Enterprise 23H2',
      path: 'C:\\Users\\Claire\\AppData\\Local\\slack',
      status: VersionCheckStatus.UP_TO_DATE,
    },

    // Apple Mac Studio (Liam Zhang - Design)
    {
      prod: 'Slack',
      asset: macStudio,
      user: liamUser,
      ver: '4.40.126',
      plat: 'macOS Sonoma 14.5',
      path: '/Applications/Slack.app',
      status: VersionCheckStatus.UP_TO_DATE,
    },
    {
      prod: 'Zoom Workplace',
      asset: macStudio,
      user: liamUser,
      ver: '6.2.3.44318',
      plat: 'macOS Sonoma 14.5',
      path: '/Applications/zoom.us.app',
      status: VersionCheckStatus.UP_TO_DATE,
    },
    {
      prod: 'Adobe Acrobat',
      asset: macStudio,
      user: liamUser,
      ver: '24.003.20180',
      plat: 'macOS Sonoma 14.5',
      path: '/Applications/Adobe Acrobat DC',
      status: VersionCheckStatus.UP_TO_DATE,
    },

    // Dell Precision 7680 (Sophia Patel)
    {
      prod: 'Slack',
      asset: dellLaptop,
      user: sophiaUser,
      ver: '4.40.126',
      plat: 'Windows 11 Enterprise',
      path: 'C:\\Program Files\\Slack',
      status: VersionCheckStatus.UP_TO_DATE,
    },
  ];

  const installations = await Promise.all(
    installationConfigs.map((cfg) => {
      const prod = prodMap.get(cfg.prod);
      return prisma.softwareInstallation.create({
        data: {
          softwareProductId: prod!.id,
          assetId: cfg.asset.id,
          assignedUserId: cfg.user ? cfg.user.id : null,
          installedVersion: cfg.ver,
          platform: cfg.plat,
          installationPath: cfg.path,
          installationDate: new Date('2024-02-01T00:00:00Z'),
          status: cfg.status,
          notes: cfg.notes || null,
          lastSuccessfulCheckAt: new Date(),
          latestCheckOutcome: cfg.status === VersionCheckStatus.UP_TO_DATE ? 'Current version matches vendor latest.' : 'Pending upgrade check.',
        },
      });
    })
  );
  console.log(`✅ Seeded ${installations.length} Software Installations on Physical Endpoints`);

  // 13. Seed License Allocations
  console.log('🎟️ Seeding License Seat Allocations...');
  const m365Lic = licenses[0];
  const defenderLic = licenses[1];
  const copilotLic = licenses[2];
  const veeamLic = licenses[3];
  const slackLic = licenses[4];

  await Promise.all([
    // Allocate M365 to Claire
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: m365Lic.id,
        installationId: installations.find((i) => i.assignedUserId === claireUser.id && i.softwareProductId === prodMap.get('Microsoft 365')!.id)?.id,
        userId: claireUser.id,
        notes: 'Finance director standard M365 seat.',
      },
    }),
    // Allocate Defender to Claire ThinkPad
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: defenderLic.id,
        installationId: installations.find((i) => i.assignedUserId === claireUser.id && i.softwareProductId === prodMap.get('Microsoft Defender')!.id)?.id,
        userId: claireUser.id,
      },
    }),
    // Allocate GitHub Copilot to Devon
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: copilotLic.id,
        installationId: installations.find((i) => i.assignedUserId === devonUser.id && i.softwareProductId === prodMap.get('Visual Studio Code')!.id)?.id,
        userId: devonUser.id,
        notes: 'Senior engineer Copilot seat.',
      },
    }),
    // Allocate GitHub Copilot to Marcus
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: copilotLic.id,
        installationId: installations.find((i) => i.assignedUserId === marcusUser.id && i.softwareProductId === prodMap.get('Visual Studio Code')!.id)?.id,
        userId: marcusUser.id,
        notes: 'AI lab lead developer seat.',
      },
    }),
    // Allocate Veeam to Server
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: veeamLic.id,
        installationId: installations.find((i) => i.softwareProductId === prodMap.get('Veeam Backup & Replication')!.id)?.id,
        userId: null,
        notes: 'Production datacenter backup workload license.',
      },
    }),
    // Allocate Slack to Devon, Claire, Liam, Sophia, and Marcus (5 allocated on a 4-seat license -> OVER_ALLOCATED!)
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: slackLic.id,
        installationId: installations.find((i) => i.assignedUserId === devonUser.id && i.softwareProductId === prodMap.get('Slack')!.id)?.id,
        userId: devonUser.id,
      },
    }),
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: slackLic.id,
        installationId: installations.find((i) => i.assignedUserId === claireUser.id && i.softwareProductId === prodMap.get('Slack')!.id)?.id,
        userId: claireUser.id,
      },
    }),
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: slackLic.id,
        installationId: installations.find((i) => i.assignedUserId === liamUser.id && i.softwareProductId === prodMap.get('Slack')!.id)?.id,
        userId: liamUser.id,
      },
    }),
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: slackLic.id,
        installationId: installations.find((i) => i.assignedUserId === sophiaUser.id && i.softwareProductId === prodMap.get('Slack')!.id)?.id,
        userId: sophiaUser.id,
      },
    }),
    prisma.softwareLicenseAllocation.create({
      data: {
        licenseId: slackLic.id,
        installationId: null,
        userId: marcusUser.id,
        notes: 'Temporary guest allocation exceeding nominal seat quota.',
      },
    }),
  ]);
  console.log('✅ Created 10 Software License Allocations (Demonstrates Active, Expiring, and Over-Allocated states)');

  // 14. Seed Software Version Check Audit History
  console.log('📜 Seeding Software Version Check History Audit Log...');
  await Promise.all([
    prisma.softwareVersionCheckHistory.create({
      data: {
        softwareProductId: prodMap.get('Visual Studio Code')!.id,
        status: VersionCheckStatus.UP_TO_DATE,
        latestVersionFound: '1.95.1',
        releaseUrl: 'https://github.com/microsoft/vscode/releases/tag/1.95.1',
        releaseNotes: 'October 2024 Recovery Release 1.95.1: Bug fixes, extension API stability improvements.',
        isSecurityUpdate: false,
        checkedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      },
    }),
    prisma.softwareVersionCheckHistory.create({
      data: {
        softwareProductId: prodMap.get('Node.js')!.id,
        status: VersionCheckStatus.SECURITY_UPDATE_URGENT,
        latestVersionFound: '20.18.0',
        releaseUrl: 'https://nodejs.org/en/blog/release/v20.18.0',
        releaseNotes: 'Security release: Fixes CVE-2024-36138 (High) and experimental permission model bypass.',
        isSecurityUpdate: true,
        securityAdvisories: { cves: ['CVE-2024-36138'] },
        checkedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000),
      },
    }),
    prisma.softwareVersionCheckHistory.create({
      data: {
        softwareProductId: prodMap.get('PostgreSQL')!.id,
        status: VersionCheckStatus.UP_TO_DATE,
        latestVersionFound: '16.4',
        releaseUrl: 'https://hub.docker.com/_/postgres',
        releaseNotes: 'Official Docker Hub verified tag postgres:16.4.',
        isSecurityUpdate: false,
        checkedAt: new Date(now.getTime() - 8 * 60 * 60 * 1000),
      },
    }),
    prisma.softwareVersionCheckHistory.create({
      data: {
        softwareProductId: prodMap.get('Mozilla Firefox')!.id,
        status: VersionCheckStatus.UP_TO_DATE,
        latestVersionFound: '132.0',
        releaseUrl: 'https://www.mozilla.org/firefox/releases/132.0/',
        releaseNotes: 'Official Firefox 132.0 Enterprise release: Enhanced Tracking Protection updates.',
        isSecurityUpdate: false,
        checkedAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      },
    }),
  ]);
  console.log('✅ Created 4 Software Version Check History Audit Records');

  console.log('\n====================================================');
  console.log('🎉 AssetFlow Database Seeding Successfully Completed!');
  console.log('====================================================');
  console.log('Demo Login Credentials (Default Password: Password@123)');
  console.log('----------------------------------------------------');
  console.log('👑 Admin:    admin@assetflow.com');
  console.log('💼 Manager:  manager@assetflow.com');
  console.log('🧑 Employee: employee@assetflow.com');
  console.log('====================================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Error executing seed script:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
