-- Migration: 017_seed_job_types.sql
-- Comprehensive job types seed for SMAT Mobile Service Platform

BEGIN;

INSERT INTO master_job_types (code, name_th, name_en, category, symptoms, avg_amount, requires_qt)
VALUES

-- ===== PERIODIC (ตามระยะ) =====
('JT-001','เปลี่ยนถ่ายน้ำมันเครื่อง','Engine Oil Change','Periodic',
  'เปลี่ยนน้ำมันเครื่อง + ไส้กรองน้ำมัน', 1500, 'above_5000'),
('JT-002','ตรวจเช็คระยะ 10,000 กม.','10,000 km Periodic Service','Periodic',
  'ตรวจเช็คตามระยะ เปลี่ยนน้ำมัน + ไส้กรอง + ตรวจช่วงล่าง', 3500, 'above_5000'),
('JT-P01','ตรวจเช็คระยะ 20,000 กม.','20,000 km Periodic Service','Periodic',
  'ตรวจเช็คระยะ 20,000 กม. รวมเปลี่ยนน้ำมันเกียร์ + ไส้กรองแอร์', 5500, 'above_5000'),
('JT-P02','ตรวจเช็คระยะ 40,000 กม.','40,000 km Major Service','Periodic',
  'บิ๊กเซอร์วิส เปลี่ยนสายพาน + หัวเทียน + น้ำมันเกียร์ + ตรวจระบบเบรก', 9000, 'always'),
('JT-P03','เปลี่ยนไส้กรองอากาศ','Air Filter Replacement','Periodic',
  'เปลี่ยนไส้กรองอากาศ / ไส้กรองห้องโดยสาร', 800, 'never'),
('JT-P04','เปลี่ยนน้ำมันเกียร์อัตโนมัติ','ATF / CVT Fluid Change','Periodic',
  'เปลี่ยนน้ำมันเกียร์อัตโนมัติ ATF หรือ CVT', 2800, 'above_5000'),
('JT-P05','เปลี่ยนน้ำมันเบรก','Brake Fluid Change','Periodic',
  'เปลี่ยนน้ำมันเบรกตามระยะ DOT3/DOT4', 1200, 'never'),
('JT-P06','เปลี่ยนหัวเทียน','Spark Plug Replacement','Periodic',
  'เปลี่ยนหัวเทียน Iridium / Platinum', 2200, 'above_5000'),
('JT-P07','เปลี่ยนสายพานราวลิ้น','Timing Belt/Chain Service','Periodic',
  'เปลี่ยนสายพานราวลิ้น + ลูกรอก ตามระยะ 80,000–100,000 กม.', 8000, 'always'),
('JT-P08','ถ่ายน้ำยาหม้อน้ำ','Coolant Flush','Periodic',
  'ถ่ายน้ำยาหล่อเย็น / น้ำยาหม้อน้ำ ตามระยะ', 1500, 'never'),

-- ===== GENERAL (ทั่วไป — ซ่อมบำรุงทั่วไป) =====
('JT-003','ซ่อมเครื่องยนต์','Engine Repair','General',
  'เครื่องยนต์มีเสียงผิดปกติ กำลังตก สตาร์ทไม่ติด', 18000, 'always'),
('JT-G01','ซ่อมระบบเบรก','Brake System Repair','General',
  'เบรกจม เบรกลึก ผ้าเบรกหมด จานเบรกสึก', 4500, 'above_5000'),
('JT-G02','ซ่อมระบบปรับอากาศ','AC System Repair','General',
  'แอร์ไม่เย็น คอมแอร์ไม่ทำงาน น้ำยาแอร์รั่ว ลมไม่ออก', 5500, 'always'),
('JT-G03','ซ่อมระบบไฟฟ้า','Electrical System Repair','General',
  'ไฟขัดข้อง ชาร์จแบตไม่เข้า ฟิวส์ขาด ระบบเซ็นเซอร์บกพร่อง', 6000, 'always'),
('JT-G04','ซ่อมระบบกันสะเทือน','Suspension & Steering Repair','General',
  'โช้คอัพรั่ว พวงมาลัยหนัก เบี้ยว ช่วงล่างมีเสียง', 7500, 'always'),
('JT-G05','เปลี่ยนยางรถยนต์','Tire Replacement','General',
  'ยางสึก ยางแตก ยางเสื่อมสภาพ', 8000, 'above_5000'),
('JT-G06','ซ่อมตัวถัง / พ่นสี','Body & Paint Repair','General',
  'บุบ บิ่น รอยขีดข่วน สีลอก ตัวถังเสียหาย', 15000, 'always'),
('JT-G07','ซ่อม / เปลี่ยนกระจก','Glass Repair & Replacement','General',
  'กระจกหน้าแตก กระจกมีรอย กระจกข้างแตก', 5000, 'above_5000'),
('JT-G08','ซ่อมระบบเกียร์อัตโนมัติ','Automatic Transmission Repair','General',
  'เกียร์กระตุก เกียร์ไม่เข้า เกียร์ร้อน เกียร์หลุด', 22000, 'always'),
('JT-G09','เปลี่ยน / ชาร์จแบตเตอรี่','Battery Replacement / Charging','General',
  'แบตเตอรี่เสื่อม สตาร์ทอืด ไฟดับ', 3000, 'above_5000'),
('JT-G10','ซ่อมระบบท่อไอเสีย','Exhaust System Repair','General',
  'ท่อไอเสียรั่ว เสียงดังผิดปกติ มีควันดำ/ขาวผิดปกติ', 6500, 'always'),
('JT-G11','ตรวจเช็คก่อนซื้อ-ขาย','Pre-Purchase Inspection','General',
  'ตรวจสภาพรถก่อนตัดสินใจซื้อ-ขาย', 1500, 'never'),

-- ===== EMERGENCY (ฉุกเฉิน) =====
('JT-004','ซ่อมฉุกเฉิน','Emergency Repair','Emergency',
  'รถเสีย ไม่สามารถขับได้ ต้องการความช่วยเหลือด่วน', 8000, 'always'),
('JT-E01','รถเสียกลางทาง','Roadside Breakdown Assistance','Emergency',
  'รถดับ สตาร์ทไม่ติด ไม่สามารถขับต่อได้', 3000, 'above_5000'),
('JT-E02','ยางแตก / ยางแบนฉุกเฉิน','Emergency Flat Tire Service','Emergency',
  'ยางแตกกลางทาง ต้องการเปลี่ยนยางอะไหล่', 1000, 'never'),
('JT-E03','แบตเตอรี่หมด / กระโดดสตาร์ท','Dead Battery / Jump Start','Emergency',
  'แบตหมด ไม่สามารถสตาร์ทรถได้', 500, 'never'),
('JT-E04','เครื่องยนต์ร้อนจัด / น้ำเดือด','Engine Overheating','Emergency',
  'ไฟแดงเตือนอุณหภูมิ น้ำในหม้อน้ำเดือด ควันขาวออกจากฝากระโปรง', 5000, 'above_5000'),
('JT-E05','ลากรถ / รถสไลด์','Vehicle Towing / Flatbed','Emergency',
  'รถไม่สามารถแล่นได้ ต้องลากเข้าศูนย์', 2500, 'never'),

-- ===== CLAIM (เคลมประกัน) =====
('JT-C01','เคลมตัวเอง (ประกันชั้น 1)','Own Damage Claim – Class 1','Claim',
  'อุบัติเหตุ เฉี่ยว ชน รถพลิกคว่ำ ประกันชั้น 1 คุ้มครองรถเราฝ่ายเดียว', 15000, 'always'),
('JT-C02','เคลมคู่กรณี (เราเป็นฝ่ายถูก)','Third-Party Claim (Victim)','Claim',
  'อีกฝ่ายชนรถเรา ใช้ประกันคู่กรณีจ่ายค่าซ่อม', 12000, 'always'),
('JT-C03','เคลมประกันชั้น 2+ / ชั้น 3','Class 2+ / Class 3 Insurance Claim','Claim',
  'ประกันชั้น 2+ หรือ 3 คุ้มครองเฉพาะกรณีชนกับรถยนต์คันอื่น', 9000, 'always'),
('JT-C04','เคลมภัยธรรมชาติ','Natural Disaster Claim','Claim',
  'น้ำท่วม ลูกเห็บ ไฟไหม้จากภัยธรรมชาติ ต้นไม้ล้มทับ', 20000, 'always'),
('JT-C05','เคลมขโมย / ไฟไหม้','Theft / Fire Claim','Claim',
  'รถถูกโจรกรรม ไฟไหม้ ประกันชั้น 1 คุ้มครอง', 50000, 'always'),
('JT-C06','เคลมกระจกแตก','Glass Claim','Claim',
  'กระจกหน้า/หลังแตก มีประกันภัยกระจก ไม่ต้องรอคิว', 5000, 'always'),

-- ===== ACCESSORIES / ตกแต่ง (General) =====
('JT-A01','ติดฟิล์มกรองแสง','Window Film Installation','General',
  'ฟิล์มกรองแสงหน้าต่าง ฟิล์มหน้าหรือรอบคัน', 5500, 'above_5000'),
('JT-A02','ติดตั้งเครื่องเสียง','Audio System Installation','General',
  'ลำโพง วิทยุ เครื่องเสียง ซับวูฟเฟอร์ เพาเวอร์แอมป์', 8000, 'above_5000'),
('JT-A03','ตกแต่งชุดแต่ง / สเกิร์ต','Body Kit Installation','General',
  'สเกิร์ตหน้าหลัง กันชน สปอยเลอร์ ชุดแต่งรอบคัน', 15000, 'always'),
('JT-A04','เคลือบสี / เคลือบแก้ว (Ceramic)','Paint & Ceramic Coating','General',
  'เคลือบแก้วนาโน Ceramic Coating ปกป้องสีรถ', 12000, 'always'),
('JT-A05','ติดตั้งกล้องติดรถ / ระบบนำทาง','Dashcam & GPS Installation','General',
  'กล้องหน้า-หลัง GPS ติดตาม จอแสดงผล', 3500, 'above_5000'),
('JT-A06','ติดตั้งจอ Android / มัลติมีเดีย','Android Headunit / Multimedia','General',
  'จอ Android CarPlay จอมัลติมีเดีย จอแอนดรอยด์สำหรับรถ', 7000, 'above_5000'),
('JT-A07','ติดตั้งระบบกันขโมย','Anti-Theft / Alarm System','General',
  'สัญญาณกันขโมย GPS Tracker กันขโมยเครื่องยนต์', 4500, 'above_5000'),
('JT-A08','แต่งสีรถ / Wrap Film','Full Body Wrap / Color Change','General',
  'เปลี่ยนสีรถด้วยฟิล์ม Vinyl Wrap หรือสีแบบ PPF', 25000, 'always')

ON CONFLICT (code) DO NOTHING;

COMMIT;
