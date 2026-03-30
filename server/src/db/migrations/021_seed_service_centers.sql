-- Seed: 20 mock service centers across Bangkok, Chiang Mai, Khon Kaen, Phuket

-- BKK Toyota (5) — Tier A/B
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota รามอินทรา (ออโต้วิลล์)',
  'BKK-TOY-001',
  'Toyota', 'A',
  '02-510-1234',
  'ramindra@toyotabkk.co.th',
  '99/9 ถ.รามอินทรา แขวงอนุสาวรีย์ เขตบางเขน กรุงเทพฯ 10220',
  'https://maps.google.com/?q=@13.8856100,100.6132700',
  13.8856100, 100.6132700,
  'จ-ศ 07:30-18:00, ส 08:00-17:00',
  4.7,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota ลาดพร้าว',
  'BKK-TOY-002',
  'Toyota', 'A',
  '02-541-5678',
  'ladprao@toyotabkk.co.th',
  '1788 ถ.ลาดพร้าว แขวงลาดพร้าว เขตลาดพร้าว กรุงเทพฯ 10230',
  'https://maps.google.com/?q=@13.8157200,100.5694100',
  13.8157200, 100.5694100,
  'จ-ศ 07:30-18:00, ส 08:00-17:00',
  4.5,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota บางนา (ไทยยนต์)',
  'BKK-TOY-003',
  'Toyota', 'B',
  '02-748-9900',
  'bangna@thaiyont.co.th',
  '55/2 ถ.บางนา-ตราด กม.3 แขวงบางนา เขตบางนา กรุงเทพฯ 10260',
  'https://maps.google.com/?q=@13.6726300,100.6081200',
  13.6726300, 100.6081200,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.4,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota เพชรบุรีตัดใหม่',
  'BKK-TOY-004',
  'Toyota', 'B',
  '02-652-3300',
  'phetchaburi@toyotabkk.co.th',
  '1031 ถ.เพชรบุรีตัดใหม่ แขวงมักกะสัน เขตราษฎร์บูรณะ กรุงเทพฯ 10400',
  'https://maps.google.com/?q=@13.7478500,100.5601200',
  13.7478500, 100.5601200,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.2,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota มีนบุรี',
  'BKK-TOY-005',
  'Toyota', 'B',
  '02-543-7700',
  'minburi@toyotabkk.co.th',
  '145 ถ.เสรีไทย แขวงมีนบุรี เขตมีนบุรี กรุงเทพฯ 10510',
  'https://maps.google.com/?q=@13.8058200,100.7387100',
  13.8058200, 100.7387100,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.3,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- BKK Honda (3) — Tier B
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Honda วิภาวดี (พาวเวอร์มอเตอร์)',
  'BKK-HON-001',
  'Honda', 'B',
  '02-936-1100',
  'vibhavadi@powermotors.co.th',
  '789 ถ.วิภาวดีรังสิต แขวงลาดยาว เขตจตุจักร กรุงเทพฯ 10900',
  'https://maps.google.com/?q=@13.8252300,100.5609400',
  13.8252300, 100.5609400,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.5,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Honda รัชดาภิเษก',
  'BKK-HON-002',
  'Honda', 'B',
  '02-274-8800',
  'ratchada@hondabkk.co.th',
  '200 ถ.รัชดาภิเษก แขวงดินแดง เขตดินแดง กรุงเทพฯ 10400',
  'https://maps.google.com/?q=@13.7701500,100.5611200',
  13.7701500, 100.5611200,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.1,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Honda ปิ่นเกล้า',
  'BKK-HON-003',
  'Honda', 'B',
  '02-882-5500',
  'pinklao@hondabkk.co.th',
  '333 ถ.บรมราชชนนี แขวงบางบำหรุ เขตบางพลัด กรุงเทพฯ 10700',
  'https://maps.google.com/?q=@13.7737800,100.4714900',
  13.7737800, 100.4714900,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.0,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- BKK Isuzu (2) — Tier B/C
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Isuzu พระราม 2 (ตรีเพชร)',
  'BKK-ISZ-001',
  'Isuzu', 'B',
  '02-451-2200',
  'rama2@tripetchisuzu.co.th',
  '1555 ถ.พระราม 2 แขวงแสมดำ เขตบางขุนเทียน กรุงเทพฯ 10150',
  'https://maps.google.com/?q=@13.6312100,100.4537800',
  13.6312100, 100.4537800,
  'จ-ศ 08:00-17:30, ส 08:00-16:00',
  4.2,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Isuzu ลาดกระบัง',
  'BKK-ISZ-002',
  'Isuzu', 'C',
  '02-327-4400',
  'ladkrabang@isuzubkk.co.th',
  '23 ถ.ลาดกระบัง แขวงลาดกระบัง เขตลาดกระบัง กรุงเทพฯ 10520',
  'https://maps.google.com/?q=@13.7291400,100.7734500',
  13.7291400, 100.7734500,
  'จ-ศ 08:00-17:30, ส 08:00-16:00',
  3.9,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- Chiang Mai Toyota (3) — Tier B/C
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota เชียงใหม่ (นิมมานฯ)',
  'CNX-TOY-001',
  'Toyota', 'B',
  '053-217-800',
  'nimman@toyotacnx.co.th',
  '88 ถ.นิมมานเหมินทร์ ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200',
  'https://maps.google.com/?q=@18.8008700,98.9665300',
  18.8008700, 98.9665300,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.6,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota เชียงใหม่ (ซูเปอร์ไฮเวย์)',
  'CNX-TOY-002',
  'Toyota', 'B',
  '053-110-200',
  'superhighway@toyotacnx.co.th',
  '275 ถ.ซูเปอร์ไฮเวย์ เชียงใหม่-ลำปาง ต.ช้างเผือก อ.เมือง จ.เชียงใหม่ 50300',
  'https://maps.google.com/?q=@18.8226500,98.9849300',
  18.8226500, 98.9849300,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.3,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota สันทราย',
  'CNX-TOY-003',
  'Toyota', 'C',
  '053-492-100',
  'sansai@toyotacnx.co.th',
  '52/3 ถ.เชียงใหม่-พร้าว ต.สันทรายน้อย อ.สันทราย จ.เชียงใหม่ 50210',
  'https://maps.google.com/?q=@18.8647200,99.0214100',
  18.8647200, 99.0214100,
  'จ-ศ 08:00-17:30, ส 08:00-16:00',
  4.1,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- Chiang Mai Honda (2) — Tier C
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Honda เชียงใหม่ (วงแหวนรอบใน)',
  'CNX-HON-001',
  'Honda', 'C',
  '053-841-700',
  'ringroad@hondacnx.co.th',
  '99/1 ถ.วงแหวนรอบในด้านตะวันออก ต.ท่าศาลา อ.เมือง จ.เชียงใหม่ 50000',
  'https://maps.google.com/?q=@18.7892300,99.0147600',
  18.7892300, 99.0147600,
  'จ-ศ 08:00-17:30, ส 08:00-16:00',
  4.0,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Honda หางดง',
  'CNX-HON-002',
  'Honda', 'C',
  '053-443-300',
  'hangdong@hondacnx.co.th',
  '199 ถ.หางดง-สะเมิง ต.หางดง อ.หางดง จ.เชียงใหม่ 50230',
  'https://maps.google.com/?q=@18.6781200,98.9289400',
  18.6781200, 98.9289400,
  'จ-ศ 08:00-17:30, ส 08:00-15:00',
  3.9,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- Khon Kaen Toyota (2) — Tier B/C
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota ขอนแก่น (มิตรภาพ)',
  'KKN-TOY-001',
  'Toyota', 'B',
  '043-237-800',
  'mittraphap@toyotakkn.co.th',
  '222 ถ.มิตรภาพ ต.ในเมือง อ.เมือง จ.ขอนแก่น 40000',
  'https://maps.google.com/?q=@16.4321500,102.8357100',
  16.4321500, 102.8357100,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.4,
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota น้ำพอง',
  'KKN-TOY-002',
  'Toyota', 'C',
  '043-431-200',
  'nampong@toyotakkn.co.th',
  '45 ถ.น้ำพอง-อุดร ต.น้ำพอง อ.น้ำพอง จ.ขอนแก่น 40140',
  'https://maps.google.com/?q=@16.6234700,102.8271300',
  16.6234700, 102.8271300,
  'จ-ศ 08:00-17:30, ส 08:00-16:00',
  4.0,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- Khon Kaen Isuzu (1) — Tier C
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Isuzu ขอนแก่น (บ้านทุ่ม)',
  'KKN-ISZ-001',
  'Isuzu', 'C',
  '043-246-500',
  'bantoom@isuzukkn.co.th',
  '300 ถ.บ้านทุ่ม-ชนบท ต.บ้านทุ่ม อ.เมือง จ.ขอนแก่น 40000',
  'https://maps.google.com/?q=@16.4512300,102.7918600',
  16.4512300, 102.7918600,
  'จ-ศ 08:00-17:30, ส 08:00-16:00',
  4.1,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- Phuket Honda (1) — Tier B
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Honda ภูเก็ต (บายพาส)',
  'HKT-HON-001',
  'Honda', 'B',
  '076-610-200',
  'bypass@hondahkt.co.th',
  '123/4 ถ.เทพกระษัตรี (บายพาส) ต.รัษฎา อ.เมือง จ.ภูเก็ต 83000',
  'https://maps.google.com/?q=@7.9028300,98.3841200',
  7.9028300, 98.3841200,
  'จ-ศ 08:00-18:00, ส-อา 08:00-17:00',
  4.5,
  TRUE
) ON CONFLICT (code) DO NOTHING;

-- Phuket Toyota (1) — Tier B
INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, maps_url, lat, lng, open_hours, google_rating, is_active) VALUES
(
  'Toyota ภูเก็ต (เชิงทะเล)',
  'HKT-TOY-001',
  'Toyota', 'B',
  '076-528-400',
  'cherngtalay@toyotahkt.co.th',
  '88/2 ถ.เชิงทะเล ต.เชิงทะเล อ.ถลาง จ.ภูเก็ต 83110',
  'https://maps.google.com/?q=@7.9876500,98.2912300',
  7.9876500, 98.2912300,
  'จ-ศ 08:00-18:00, ส 08:00-17:00',
  4.8,
  TRUE
) ON CONFLICT (code) DO NOTHING;
