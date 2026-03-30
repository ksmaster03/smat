-- Migration: 019_seed_master_parts.sql
-- Created: 2026-03-30
-- Seed comprehensive master price list with ~35 realistic Thai auto parts & labor

BEGIN;

-- น้ำมันและของเหลว (Fluids)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-F001', 'น้ำมันเครื่อง 5W-30',           'Engine Oil 5W-30',            'All', 'OEM',         180,  320, 'ลิตร'),
  ('MP-F002', 'น้ำมันเกียร์อัตโนมัติ (ATF)',    'Automatic Transmission Fluid', 'All', 'OEM',         150,  280, 'ลิตร'),
  ('MP-F003', 'น้ำมันเบรค DOT3/DOT4',           'Brake Fluid DOT3/DOT4',       'All', 'OEM',          80,  180, 'ลิตร'),
  ('MP-F004', 'น้ำมันพวงมาลัยพาวเวอร์',         'Power Steering Fluid',        'All', 'OEM',         120,  220, 'ลิตร'),
  ('MP-F005', 'น้ำยาหม้อน้ำ (Coolant)',          'Engine Coolant',              'All', 'OEM',          90,  200, 'ลิตร'),
  ('MP-F006', 'น้ำมันเฟืองท้าย',                'Gear Oil',                    'All', 'OEM',         160,  300, 'ลิตร')
ON CONFLICT (code) DO NOTHING;

-- ไส้กรอง (Filters)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-L001', 'ไส้กรองน้ำมันเครื่อง',           'Oil Filter',                  'All', 'OEM',          80,  350, 'ชิ้น'),
  ('MP-L002', 'ไส้กรองอากาศ',                   'Air Filter',                  'All', 'OEM',         200,  800, 'ชิ้น'),
  ('MP-L003', 'ไส้กรองน้ำมันเชื้อเพลิง',        'Fuel Filter',                 'All', 'OEM',         250,  900, 'ชิ้น'),
  ('MP-L004', 'ไส้กรองแอร์ (Cabin Filter)',      'Cabin Air Filter',            'All', 'OEM',         250,  700, 'ชิ้น'),
  ('MP-L005', 'ไส้กรองแอร์ PM2.5 คาร์บอน',     'PM2.5 Carbon Cabin Filter',   'All', 'OEM',         350,  950, 'ชิ้น'),
  ('MP-L006', 'น็อตถ่ายน้ำมัน (Oil Drain Plug)', 'Oil Drain Plug',             'All', 'OEM',          30,  120, 'ชิ้น')
ON CONFLICT (code) DO NOTHING;

-- ระบบเบรก (Brake System)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-B001', 'ผ้าเบรคหน้า',                    'Front Brake Pad',             'All', 'OEM',         800, 4800, 'ชุด'),
  ('MP-B002', 'ผ้าเบรคหลัง',                    'Rear Brake Pad',              'All', 'OEM',         600, 3500, 'ชุด'),
  ('MP-B003', 'จานเบรคหน้า',                    'Front Brake Rotor',           'All', 'OEM',        1200, 5500, 'ชิ้น'),
  ('MP-B004', 'จานเบรคหลัง',                    'Rear Brake Rotor',            'All', 'OEM',        1000, 4500, 'ชิ้น')
ON CONFLICT (code) DO NOTHING;

-- สายพาน/ปั๊ม (Belts & Pumps)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-P001', 'สายพานไทม์มิ่ง',                 'Timing Belt',                 'All', 'OEM',        1200, 4500, 'ชิ้น'),
  ('MP-P002', 'สายพานหน้าเครื่อง',              'Serpentine Belt',             'All', 'OEM',         400, 1800, 'ชิ้น'),
  ('MP-P003', 'ปั๊มน้ำ (Water Pump)',            'Water Pump',                  'All', 'OEM',        1500, 5500, 'ชิ้น'),
  ('MP-P004', 'ปั๊มพวงมาลัยพาวเวอร์',           'Power Steering Pump',         'All', 'OEM',        3500,12000, 'ชิ้น')
ON CONFLICT (code) DO NOTHING;

-- ไฟฟ้า (Electrical)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-E001', 'หัวเทียนมาตรฐาน',                'Spark Plug Standard',         'All', 'OEM',         100,  350, 'ชิ้น'),
  ('MP-E002', 'หัวเทียนอิริเดียม',              'Spark Plug Iridium',          'All', 'Genuine',     250,  900, 'ชิ้น'),
  ('MP-E003', 'แบตเตอรี่ 55Ah',                 'Battery 55Ah',                'All', 'OEM',        1800, 3500, 'ชิ้น'),
  ('MP-E004', 'แบตเตอรี่ 80Ah',                 'Battery 80Ah',                'All', 'OEM',        2500, 5000, 'ชิ้น')
ON CONFLICT (code) DO NOTHING;

-- ยาง (Tyres)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-T001', 'ยาง 195/65R15',                  'Tyre 195/65R15',              'All', 'Aftermarket', 1800, 3500, 'เส้น'),
  ('MP-T002', 'ยาง 205/55R16',                  'Tyre 205/55R16',              'All', 'Aftermarket', 2200, 4500, 'เส้น'),
  ('MP-T003', 'ยาง 225/45R17',                  'Tyre 225/45R17',              'All', 'Aftermarket', 2800, 5500, 'เส้น')
ON CONFLICT (code) DO NOTHING;

-- ช่วงล่าง (Suspension)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-S001', 'โช้คอัพหน้า',                    'Front Shock Absorber',        'All', 'OEM',        2500, 8500, 'ชิ้น'),
  ('MP-S002', 'โช้คอัพหลัง',                    'Rear Shock Absorber',         'All', 'OEM',        2000, 7000, 'ชิ้น'),
  ('MP-S003', 'ลูกหมากล่าง',                    'Lower Ball Joint',            'All', 'OEM',         800, 3500, 'ชิ้น'),
  ('MP-S004', 'ยางบูชช่วงล่าง',                 'Rubber Bush',                 'All', 'OEM',         200, 1200, 'ชิ้น')
ON CONFLICT (code) DO NOTHING;

-- ค่าแรง (Labor)
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit) VALUES
  ('MP-LB001', 'ค่าแรงเปลี่ยนถ่ายน้ำมัน',      'Oil Change Labor',            'All', 'Labor',       150,  150, 'ครั้ง'),
  ('MP-LB002', 'ค่าแรงระบบเบรค',               'Brake Service Labor',         'All', 'Labor',       350,  350, 'ครั้ง'),
  ('MP-LB003', 'ค่าแรงเปลี่ยนสายพาน',          'Belt Change Labor',           'All', 'Labor',       500,  500, 'ครั้ง'),
  ('MP-LB004', 'ค่าแรงตรวจเช็คระยะ',            'General Inspection',          'All', 'Labor',       400,  400, 'ครั้ง'),
  ('MP-LB005', 'ค่าแรงทั่วไป (ต่อชั่วโมง)',    'General Labor per Hour',      'All', 'Labor',       300,  300, 'ชั่วโมง'),
  ('MP-LB006', 'ค่าแรงบริการแอร์',             'A/C Service Labor',           'All', 'Labor',       600,  600, 'ครั้ง')
ON CONFLICT (code) DO NOTHING;

COMMIT;
