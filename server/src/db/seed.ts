import 'dotenv/config';
import { pool } from './pool.js';

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
async function query(sql: string, params?: unknown[]) {
  return pool.query(sql, params);
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------
async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Find the service_center user ------------------------------------------
    const scUserRes = await client.query<{ id: string }>(
      `SELECT id FROM users WHERE role = 'service_center' ORDER BY created_at LIMIT 1`
    );
    if (scUserRes.rowCount === 0) {
      throw new Error(
        'No user with role=service_center found. Run migrations and create a service_center user first.'
      );
    }
    const scUserId: string = scUserRes.rows[0].id;

    // 2. Ensure one service center linked to that user --------------------------
    const existingSc = await client.query<{ id: string }>(
      `SELECT id FROM service_centers WHERE user_id = $1 LIMIT 1`,
      [scUserId]
    );
    let serviceCenterId: string;
    if (existingSc.rowCount! > 0) {
      serviceCenterId = existingSc.rows[0].id;
      console.log(`✔  Using existing service center: ${serviceCenterId}`);
    } else {
      const insertSc = await client.query<{ id: string }>(
        `INSERT INTO service_centers (code, name_th, name_en, brand, tier, phone, email, address, user_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (code) DO NOTHING
         RETURNING id`,
        [
          'SC-BKK-001',
          'ศูนย์บริการโตโยต้า สุขุมวิท',
          'Toyota Service Center Sukhumvit',
          'Toyota',
          'A',
          '02-123-4567',
          'service@toyota-sukhumvit.co.th',
          '123 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110',
          scUserId,
        ]
      );
      if (insertSc.rowCount! > 0) {
        serviceCenterId = insertSc.rows[0].id;
        console.log(`✔  Created new service center: ${serviceCenterId}`);
      } else {
        // Conflict — fetch by code
        const byCd = await client.query<{ id: string }>(
          `SELECT id FROM service_centers WHERE code = 'SC-BKK-001' LIMIT 1`
        );
        serviceCenterId = byCd.rows[0].id;
        console.log(`✔  Service center already existed (fetched by code): ${serviceCenterId}`);
      }
    }

    // 3. Find a CS / inspector user for assignment (optional) ------------------
    const csRes = await client.query<{ id: string }>(
      `SELECT id FROM users WHERE role IN ('cs','admin') ORDER BY created_at LIMIT 1`
    );
    const csUserId: string | null = csRes.rowCount! > 0 ? csRes.rows[0].id : null;

    // 4. Vehicles ------------------------------------------------------------------
    const vehicles = [
      {
        plate: 'กข-1234', province: 'กรุงเทพมหานคร', brand: 'Toyota',      model: 'Camry',      year: 2022, color: 'ขาว',
        customer: 'สมชาย วงศ์ดี',       phone: '081-234-5678',
      },
      {
        plate: 'ขค-5678', province: 'กรุงเทพมหานคร', brand: 'Honda',       model: 'CR-V',       year: 2021, color: 'ดำ',
        customer: 'วิภา แสงทอง',         phone: '082-345-6789',
      },
      {
        plate: 'คง-9012',  province: 'นนทบุรี',       brand: 'Isuzu',       model: 'D-Max',      year: 2020, color: 'เงิน',
        customer: 'ประเสริฐ มีสุข',      phone: '083-456-7890',
      },
      {
        plate: 'งจ-3456',  province: 'สมุทรปราการ',   brand: 'Mitsubishi',  model: 'Pajero',     year: 2023, color: 'แดง',
        customer: 'นิยม ใจดี',           phone: '084-567-8901',
      },
      {
        plate: 'จฉ-7890',  province: 'ปทุมธานี',      brand: 'Ford',        model: 'Ranger',     year: 2022, color: 'น้ำเงิน',
        customer: 'สุดา พรมมา',          phone: '085-678-9012',
      },
      {
        plate: 'ฉช-2345',  province: 'กรุงเทพมหานคร', brand: 'Toyota',      model: 'Fortuner',   year: 2021, color: 'ขาว',
        customer: 'ธนา รักดี',           phone: '086-789-0123',
      },
      {
        plate: 'ชซ-6789',  province: 'เชียงใหม่',     brand: 'Honda',       model: 'Civic',      year: 2023, color: 'เทา',
        customer: 'มาลี สวัสดี',         phone: '087-890-1234',
      },
      {
        plate: 'ซฌ-0123',  province: 'ขอนแก่น',       brand: 'Toyota',      model: 'Hilux',      year: 2020, color: 'เงิน',
        customer: 'วิชัย ทองดี',         phone: '088-901-2345',
      },
      {
        plate: 'ฌญ-4567',  province: 'สงขลา',         brand: 'Nissan',      model: 'Navara',     year: 2022, color: 'ดำ',
        customer: 'กนกวรรณ สุขใส',       phone: '089-012-3456',
      },
      {
        plate: 'ญฎ-8901',  province: 'ชลบุรี',        brand: 'Mazda',       model: 'CX-5',       year: 2023, color: 'น้ำตาล',
        customer: 'ประยุทธ์ มั่นคง',    phone: '090-123-4567',
      },
      // --- Extra 10 vehicles for 20 WOs total ---
      {
        plate: 'ฎฏ-2233',  province: 'กรุงเทพมหานคร', brand: 'Toyota',      model: 'Vios',       year: 2022, color: 'ขาวมุก',
        customer: 'อรุณ สีดา',           phone: '091-111-2222',
      },
      {
        plate: 'ฏฐ-4455',  province: 'นนทบุรี',       brand: 'Honda',       model: 'Jazz',       year: 2021, color: 'แดงเมทัลลิก',
        customer: 'พิมพ์ใจ ธรรมดี',     phone: '092-222-3333',
      },
      {
        plate: 'ฐฑ-6677',  province: 'สมุทรปราการ',   brand: 'Suzuki',      model: 'Ertiga',     year: 2023, color: 'เงิน',
        customer: 'ณัฐพล จันทร์แก้ว',   phone: '093-333-4444',
      },
      {
        plate: 'ฑฒ-8899',  province: 'ปทุมธานี',      brand: 'Isuzu',       model: 'MU-X',       year: 2022, color: 'ดำ',
        customer: 'รัตนา ใจงาม',         phone: '094-444-5555',
      },
      {
        plate: 'ฒณ-1122',  province: 'เชียงราย',      brand: 'Mitsubishi',  model: 'Xpander',    year: 2023, color: 'ขาว',
        customer: 'ศักดิ์ชัย พลอยงาม',  phone: '095-555-6666',
      },
      {
        plate: 'ณด-3344',  province: 'ระยอง',          brand: 'Ford',        model: 'Everest',    year: 2021, color: 'น้ำเงินเข้ม',
        customer: 'สุภาพร มะลิวัลย์',   phone: '096-666-7777',
      },
      {
        plate: 'ดต-5566',  province: 'ขอนแก่น',       brand: 'Toyota',      model: 'Yaris',      year: 2022, color: 'เหลือง',
        customer: 'วิรัตน์ คำเงิน',     phone: '097-777-8888',
      },
      {
        plate: 'ตถ-7788',  province: 'เชียงใหม่',     brand: 'Nissan',      model: 'Terra',      year: 2023, color: 'เทาเข้ม',
        customer: 'อภิชาติ ศรีวิไล',    phone: '098-888-9999',
      },
      {
        plate: 'ถท-9900',  province: 'สงขลา',         brand: 'Mazda',       model: 'BT-50',      year: 2021, color: 'แดง',
        customer: 'นภาพร เจริญสุข',     phone: '062-999-0000',
      },
      {
        plate: 'ทธ-1357',  province: 'ชลบุรี',        brand: 'Honda',       model: 'HR-V',       year: 2022, color: 'ขาวมุก',
        customer: 'เกษม บุญมี',          phone: '063-135-7900',
      },
    ];

    const vehicleIds: string[] = [];
    for (const v of vehicles) {
      const res = await client.query<{ id: string }>(
        `INSERT INTO vehicles (plate, plate_province, brand, model, year, color, customer_name, customer_phone)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (plate, plate_province) DO UPDATE
           SET brand = EXCLUDED.brand, model = EXCLUDED.model,
               customer_name = EXCLUDED.customer_name, customer_phone = EXCLUDED.customer_phone,
               updated_at = NOW()
         RETURNING id`,
        [v.plate, v.province, v.brand, v.model, v.year, v.color, v.customer, v.phone]
      );
      vehicleIds.push(res.rows[0].id);
    }
    console.log(`✔  Upserted ${vehicleIds.length} vehicles`);

    // 5. Work Orders ---------------------------------------------------------------
    //    Status values: 'Scheduled','In Service','Waiting Parts','Pending Payment','Service Finished','Closed'
    const now = new Date();
    const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();
    const daysAhead = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString().split('T')[0];

    const workOrderDefs = [
      // 0 — Scheduled, insurance_claim
      {
        vehicleIdx: 0, serviceType: 'Claim',   jobTypeCode: 'INS-001',
        description: 'เคลมประกันภัยจากอุบัติเหตุ — กระจกหน้าแตก และกันชนหน้าเสียหาย',
        status: 'Scheduled',      emergencyFlag: false,
        scheduledDate: daysAhead(2), startAt: null, finishAt: null,
      },
      // 1 — In Service, general_repair, EMERGENCY
      {
        vehicleIdx: 1, serviceType: 'Emergency', jobTypeCode: 'GEN-001',
        description: 'เบรคฉุกเฉิน — เสียงดังผิดปกติ ควันออกจากล้อหน้าซ้าย',
        status: 'In Service',     emergencyFlag: true,
        scheduledDate: daysAhead(0), startAt: daysAgo(0), finishAt: null,
      },
      // 2 — Waiting Parts, general_repair
      {
        vehicleIdx: 2, serviceType: 'General',   jobTypeCode: 'GEN-002',
        description: 'เปลี่ยนโช้คอัพหน้าทั้งคู่ — รอชิ้นส่วนจากคลังสินค้า',
        status: 'Waiting Parts',  emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(3), finishAt: null,
      },
      // 3 — In Service, Periodic, EMERGENCY
      {
        vehicleIdx: 3, serviceType: 'Emergency', jobTypeCode: 'PER-001',
        description: 'เครื่องยนต์ร้อนผิดปกติ — หม้อน้ำรั่ว น้ำหล่อเย็นหมด',
        status: 'In Service',     emergencyFlag: true,
        scheduledDate: daysAhead(0), startAt: daysAgo(1), finishAt: null,
      },
      // 4 — Service Finished, general_repair
      {
        vehicleIdx: 4, serviceType: 'General',   jobTypeCode: 'GEN-003',
        description: 'เปลี่ยนยางใหม่ทั้ง 4 เส้น และตั้งศูนย์ถ่วงล้อ',
        status: 'Service Finished', emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(5), finishAt: daysAgo(4),
      },
      // 5 — Closed, maintenance
      {
        vehicleIdx: 5, serviceType: 'Periodic',  jobTypeCode: 'PER-002',
        description: 'บำรุงรักษาตามระยะ 60,000 กม. — เปลี่ยนน้ำมันเครื่อง กรองอากาศ หัวเทียน',
        status: 'Closed',         emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(10), finishAt: daysAgo(9),
      },
      // 6 — Scheduled, insurance_claim
      {
        vehicleIdx: 6, serviceType: 'Claim',     jobTypeCode: 'INS-002',
        description: 'เคลมประกันภัย — ชนท้ายรถ ฝากระโปรงหลังบุบ กันชนหลังเสียหาย',
        status: 'Scheduled',      emergencyFlag: false,
        scheduledDate: daysAhead(5), startAt: null, finishAt: null,
      },
      // 7 — Waiting Parts, general_repair, EMERGENCY
      {
        vehicleIdx: 7, serviceType: 'Emergency', jobTypeCode: 'GEN-004',
        description: 'กระปุกเกียร์ AT มีปัญหา — รอชิ้นส่วนนำเข้าจากญี่ปุ่น',
        status: 'Waiting Parts',  emergencyFlag: true,
        scheduledDate: daysAhead(0), startAt: daysAgo(7), finishAt: null,
      },
      // 8 — Service Finished, Periodic
      {
        vehicleIdx: 8, serviceType: 'Periodic',  jobTypeCode: 'PER-003',
        description: 'บำรุงรักษาตามระยะ 30,000 กม. — เปลี่ยนน้ำมันเครื่อง กรองน้ำมัน กรองอากาศ',
        status: 'Service Finished', emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(2), finishAt: daysAgo(1),
      },
      // 9 — Closed, General
      {
        vehicleIdx: 9, serviceType: 'General',   jobTypeCode: 'GEN-005',
        description: 'เปลี่ยนแผ่นเบรคหน้า-หลัง และจานดิสเบรค พร้อมตรวจระบบเบรค',
        status: 'Closed',         emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(15), finishAt: daysAgo(14),
      },
      // 10 — In Service, General
      {
        vehicleIdx: 10, serviceType: 'General',  jobTypeCode: 'GEN-006',
        description: 'ตรวจเช็คระบบไฟฟ้า — แบตเตอรี่เสื่อม สตาร์ทไม่ติด',
        status: 'In Service',     emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(1), finishAt: null,
      },
      // 11 — Scheduled, Claim
      {
        vehicleIdx: 11, serviceType: 'Claim',    jobTypeCode: 'INS-003',
        description: 'เคลมประกันภัย — รถถูกน้ำท่วม พรมภายในเสียหาย ระบบไฟฟ้าขัดข้อง',
        status: 'Scheduled',      emergencyFlag: false,
        scheduledDate: daysAhead(3), startAt: null, finishAt: null,
      },
      // 12 — Waiting Parts, Emergency
      {
        vehicleIdx: 12, serviceType: 'Emergency', jobTypeCode: 'GEN-007',
        description: 'เพลาขับหน้าซ้ายหัก — รอชิ้นส่วนนำเข้าจากญี่ปุ่น',
        status: 'Waiting Parts',  emergencyFlag: true,
        scheduledDate: daysAhead(0), startAt: daysAgo(4), finishAt: null,
      },
      // 13 — In Service, Periodic
      {
        vehicleIdx: 13, serviceType: 'Periodic', jobTypeCode: 'PER-004',
        description: 'บำรุงรักษาตามระยะ 90,000 กม. — เปลี่ยนสายพานราวลิ้น น้ำมันเกียร์',
        status: 'In Service',     emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(2), finishAt: null,
      },
      // 14 — Service Finished, General
      {
        vehicleIdx: 14, serviceType: 'General',  jobTypeCode: 'GEN-008',
        description: 'ซ่อมระบบแอร์ — สารทำความเย็นรั่ว คอมเพรสเซอร์เสียหาย',
        status: 'Service Finished', emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(6), finishAt: daysAgo(5),
      },
      // 15 — Pending Payment, General
      {
        vehicleIdx: 15, serviceType: 'General',  jobTypeCode: 'GEN-009',
        description: 'เปลี่ยนกระจกหน้า — กระจกแตกร้าวจากอุบัติเหตุเล็กน้อย',
        status: 'Pending Payment', emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(8), finishAt: daysAgo(7),
      },
      // 16 — Scheduled, Periodic
      {
        vehicleIdx: 16, serviceType: 'Periodic', jobTypeCode: 'PER-005',
        description: 'บำรุงรักษาตามระยะ 10,000 กม. — เปลี่ยนน้ำมันเครื่อง และตรวจสอบ 20 จุด',
        status: 'Scheduled',      emergencyFlag: false,
        scheduledDate: daysAhead(7), startAt: null, finishAt: null,
      },
      // 17 — Closed, Claim
      {
        vehicleIdx: 17, serviceType: 'Claim',    jobTypeCode: 'INS-004',
        description: 'เคลมประกันภัย — ชนด้านข้าง ประตูหลังซ้ายบุบ กระจกแตก',
        status: 'Closed',         emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(20), finishAt: daysAgo(18),
      },
      // 18 — In Service, Emergency
      {
        vehicleIdx: 18, serviceType: 'Emergency', jobTypeCode: 'GEN-010',
        description: 'เบรคไม่อยู่ฉุกเฉิน — น้ำมันเบรครั่ว แม่ปั๊มเบรคเสียหาย',
        status: 'In Service',     emergencyFlag: true,
        scheduledDate: daysAhead(0), startAt: daysAgo(0), finishAt: null,
      },
      // 19 — Waiting Parts, General
      {
        vehicleIdx: 19, serviceType: 'General',  jobTypeCode: 'GEN-011',
        description: 'เปลี่ยนโช้คอัพหลัง Toyota HR-V — รอชิ้นส่วนจากตัวแทนจำหน่าย',
        status: 'Waiting Parts',  emergencyFlag: false,
        scheduledDate: daysAhead(0), startAt: daysAgo(5), finishAt: null,
      },
    ];

    const workOrderIds: string[] = [];
    for (const wo of workOrderDefs) {
      // Check if a WO already exists for this vehicle + service_center + description to keep idempotent
      const existing = await client.query<{ id: string }>(
        `SELECT id FROM work_orders
         WHERE vehicle_id = $1 AND service_center_id = $2 AND description = $3
         LIMIT 1`,
        [vehicleIds[wo.vehicleIdx], serviceCenterId, wo.description]
      );
      if (existing.rowCount! > 0) {
        workOrderIds.push(existing.rows[0].id);
        console.log(`  → WO already exists (skipped): ${existing.rows[0].id}`);
        continue;
      }

      const res = await client.query<{ id: string; wo_number: string }>(
        `INSERT INTO work_orders
           (vehicle_id, service_center_id, assigned_cs_id, service_type, job_type_code,
            description, status, emergency_flag, scheduled_date, service_start_at, service_finish_at,
            closed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING id, wo_number`,
        [
          vehicleIds[wo.vehicleIdx],
          serviceCenterId,
          csUserId,
          wo.serviceType,
          wo.jobTypeCode,
          wo.description,
          wo.status,
          wo.emergencyFlag,
          wo.scheduledDate,
          wo.startAt,
          wo.finishAt,
          wo.status === 'Closed' ? daysAgo(wo.vehicleIdx) : null,
        ]
      );
      workOrderIds.push(res.rows[0].id);
      console.log(`  ✔  Created WO ${res.rows[0].wo_number} [${wo.status}]${wo.emergencyFlag ? ' 🚨EMERGENCY' : ''}`);
    }
    console.log(`✔  Work orders ready (${workOrderIds.length})`);

    // 6. Quotations for In Service + Service Finished + Closed WOs -----------------
    // Find submitted_by user (service_center user)
    const qtUserRes = await client.query<{ id: string }>(
      `SELECT id FROM users WHERE role = 'service_center' ORDER BY created_at LIMIT 1`
    );
    const qtUserId: string = qtUserRes.rows[0].id;

    // WO indices that need quotations: 1(In Service), 3(In Service), 4(Service Finished), 5(Closed), 8(SF), 9(Closed)
    const quotationDefs = [
      // In Service — pending quotation
      {
        woIdx: 1, status: 'pending' as const, aiConfidence: 87.5,
        items: [
          { desc: 'แผ่นเบรคหน้า (คู่)',          qty: 1,   price: 3200 },
          { desc: 'จานดิสเบรคหน้าซ้าย',           qty: 1,   price: 2800 },
          { desc: 'น้ำมันเบรค DOT4',               qty: 1,   price: 350  },
          { desc: 'ค่าแรงเปลี่ยนเบรคหน้า',         qty: 2.5, price: 600  },
        ],
      },
      // In Service — pending quotation (emergency)
      {
        woIdx: 3, status: 'pending' as const, aiConfidence: 78.0,
        items: [
          { desc: 'หม้อน้ำ Toyota Fortuner',       qty: 1,   price: 8500 },
          { desc: 'น้ำหล่อเย็น (4 ลิตร)',           qty: 4,   price: 180  },
          { desc: 'สายยางหม้อน้ำบน',               qty: 1,   price: 650  },
          { desc: 'สายยางหม้อน้ำล่าง',              qty: 1,   price: 580  },
          { desc: 'ค่าแรงซ่อมระบบหล่อเย็น',         qty: 3,   price: 700  },
        ],
      },
      // Service Finished — approved quotation
      {
        woIdx: 4, status: 'approved' as const, aiConfidence: 92.3,
        items: [
          { desc: 'ยาง Bridgestone 205/55R16',     qty: 4,   price: 2800 },
          { desc: 'ค่าถอด-ใส่ยาง',                 qty: 4,   price: 200  },
          { desc: 'ค่าตั้งศูนย์ถ่วงล้อ',             qty: 1,   price: 800  },
        ],
      },
      // Closed — approved quotation
      {
        woIdx: 5, status: 'approved' as const, aiConfidence: 95.1,
        items: [
          { desc: 'น้ำมันเครื่อง 5W-30 (4 ลิตร)',  qty: 4,   price: 320  },
          { desc: 'กรองน้ำมันเครื่อง',               qty: 1,   price: 250  },
          { desc: 'กรองอากาศ Toyota Fortuner',       qty: 1,   price: 650  },
          { desc: 'หัวเทียน Denso (ชุด 6)',          qty: 6,   price: 380  },
          { desc: 'ค่าแรงบำรุงรักษา 60,000 กม.',    qty: 3,   price: 600  },
        ],
      },
      // Service Finished — approved quotation
      {
        woIdx: 8, status: 'approved' as const, aiConfidence: 91.0,
        items: [
          { desc: 'น้ำมันเครื่อง 5W-30 (4 ลิตร)',  qty: 4,   price: 310  },
          { desc: 'กรองน้ำมันเครื่อง Nissan',        qty: 1,   price: 220  },
          { desc: 'กรองอากาศ Nissan Navara',          qty: 1,   price: 580  },
          { desc: 'ค่าแรงบำรุงรักษา 30,000 กม.',    qty: 2,   price: 600  },
        ],
      },
      // Closed — approved quotation
      {
        woIdx: 9, status: 'approved' as const, aiConfidence: 88.7,
        items: [
          { desc: 'แผ่นเบรคหน้า Mazda CX-5',        qty: 1,   price: 3600 },
          { desc: 'แผ่นเบรคหลัง Mazda CX-5',         qty: 1,   price: 2900 },
          { desc: 'จานดิสเบรคหน้า (คู่)',             qty: 2,   price: 3200 },
          { desc: 'น้ำมันเบรค DOT4',                  qty: 1,   price: 350  },
          { desc: 'ค่าแรงเปลี่ยนเบรคครบชุด',          qty: 4,   price: 650  },
        ],
      },
      // In Service — pending QT (WO idx 10)
      {
        woIdx: 10, status: 'pending' as const, aiConfidence: 82.0,
        items: [
          { desc: 'แบตเตอรี่ 55Ah Toyota Vios',       qty: 1,   price: 3200 },
          { desc: 'ค่าตรวจระบบไฟฟ้า',                qty: 2,   price: 500  },
          { desc: 'ค่าแรงเปลี่ยนแบตเตอรี่',           qty: 1,   price: 350  },
        ],
      },
      // In Service — pending QT (WO idx 13)
      {
        woIdx: 13, status: 'pending' as const, aiConfidence: 74.5,
        items: [
          { desc: 'สายพานราวลิ้น Suzuki Ertiga',      qty: 1,   price: 2800 },
          { desc: 'น้ำมันเกียร์อัตโนมัติ (4 ลิตร)',   qty: 4,   price: 350  },
          { desc: 'กรองน้ำมันเกียร์',                 qty: 1,   price: 480  },
          { desc: 'ค่าแรงเปลี่ยนสายพาน',              qty: 3,   price: 700  },
        ],
      },
      // Service Finished — approved QT (WO idx 14)
      {
        woIdx: 14, status: 'approved' as const, aiConfidence: 90.2,
        items: [
          { desc: 'คอมเพรสเซอร์แอร์ Isuzu MU-X',    qty: 1,   price: 12500 },
          { desc: 'สารทำความเย็น R134a',              qty: 1,   price: 1200  },
          { desc: 'ซีลคอมเพรสเซอร์',                  qty: 1,   price: 650  },
          { desc: 'ค่าแรงซ่อมระบบแอร์',               qty: 4,   price: 800  },
        ],
      },
      // Pending Payment — approved QT (WO idx 15)
      {
        woIdx: 15, status: 'approved' as const, aiConfidence: 96.1,
        items: [
          { desc: 'กระจกหน้า Mitsubishi Xpander',    qty: 1,   price: 5800  },
          { desc: 'ยางอุดกระจก',                      qty: 2,   price: 280  },
          { desc: 'ค่าแรงเปลี่ยนกระจกหน้า',           qty: 2,   price: 1200  },
        ],
      },
      // Closed — approved QT (WO idx 17)
      {
        woIdx: 17, status: 'approved' as const, aiConfidence: 89.3,
        items: [
          { desc: 'ประตูหลังซ้าย Ford Everest',       qty: 1,   price: 18500 },
          { desc: 'กระจกประตูหลัง',                   qty: 1,   price: 3200  },
          { desc: 'ค่าพ่นสี (1 บาน)',                 qty: 1,   price: 4500  },
          { desc: 'ค่าแรงซ่อมตัวถัง',                qty: 8,   price: 700  },
        ],
      },
      // In Service Emergency — pending QT (WO idx 18)
      {
        woIdx: 18, status: 'pending' as const, aiConfidence: 68.0,
        items: [
          { desc: 'แม่ปั๊มเบรค Toyota Yaris',         qty: 1,   price: 4200  },
          { desc: 'ลูกปั๊มเบรคล้อหลัง (คู่)',         qty: 2,   price: 1800  },
          { desc: 'น้ำมันเบรค DOT4 (1 ลิตร)',          qty: 2,   price: 180  },
          { desc: 'ค่าแรงซ่อมระบบเบรค',               qty: 3,   price: 700  },
        ],
      },
    ];

    for (const qd of quotationDefs) {
      const woId = workOrderIds[qd.woIdx];
      if (!woId) {
        console.warn(`  ⚠  Skipping quotation — WO index ${qd.woIdx} not found`);
        continue;
      }

      // Idempotency check
      const existingQt = await client.query<{ id: string }>(
        `SELECT id FROM quotations WHERE work_order_id = $1 AND service_center_id = $2 LIMIT 1`,
        [woId, serviceCenterId]
      );
      if (existingQt.rowCount! > 0) {
        console.log(`  → Quotation already exists for WO index ${qd.woIdx} (skipped)`);
        continue;
      }

      const subtotal    = qd.items.reduce((s, i) => s + i.qty * i.price, 0);
      const vatAmount   = Math.round(subtotal * 0.07 * 100) / 100;
      const grandTotal  = Math.round((subtotal + vatAmount) * 100) / 100;

      const reviewedAt  = qd.status === 'approved' ? daysAgo(1) : null;
      const reviewedBy  = qd.status === 'approved' ? csUserId   : null;

      const qtRes = await client.query<{ id: string }>(
        `INSERT INTO quotations
           (work_order_id, service_center_id, submitted_by, reviewed_by,
            ai_confidence, total_amount, vat_amount, grand_total,
            status, reviewed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id`,
        [
          woId, serviceCenterId, qtUserId, reviewedBy,
          qd.aiConfidence, subtotal, vatAmount, grandTotal,
          qd.status, reviewedAt,
        ]
      );
      const quotationId = qtRes.rows[0].id;

      for (let i = 0; i < qd.items.length; i++) {
        const item = qd.items[i];
        const totalPrice = Math.round(item.qty * item.price * 100) / 100;
        await client.query(
          `INSERT INTO quotation_items
             (quotation_id, description, quantity, unit_price, total_price,
              is_within_master, ai_extracted, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [quotationId, item.desc, item.qty, item.price, totalPrice, true, true, i]
        );
      }
      console.log(
        `  ✔  Quotation [${qd.status}] for WO-idx ${qd.woIdx} — ฿${grandTotal.toLocaleString()}`
      );
    }

    await client.query('COMMIT');
    console.log('\n✅  Seed complete!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌  Seed failed — rolled back');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
