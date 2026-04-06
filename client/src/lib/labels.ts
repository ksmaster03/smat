// Centralized Thai label translations for roles, statuses, doc types

export const ROLE_LABELS: Record<string, string> = {
  admin:          'ผู้ดูแลระบบ',
  service_center: 'ศูนย์บริการ',
  inspector:      'ผู้ตรวจสอบ',
  cs_officer:     'เจ้าหน้าที่ CS',
  payment:        'ฝ่ายการเงิน',
};

export const WO_STATUS_LABELS: Record<string, string> = {
  Scheduled:        'กำหนดการ',
  'In Service':     'กำลังซ่อม',
  'Waiting Parts':  'รออะไหล่',
  'Pending Payment':'รอชำระ',
  'Service Finished':'เสร็จสิ้น',
  Closed:           'ปิดงาน',
};

export const QT_STATUS_LABELS: Record<string, string> = {
  draft:              'แบบร่าง',
  pending:            'รออนุมัติ',
  approved:           'อนุมัติแล้ว',
  partially_approved: 'อนุมัติบางส่วน',
  rejected:           'ปฏิเสธ',
  resubmit:           'ส่งใหม่',
};

export const DOC_TYPE_LABELS: Record<string, string> = {
  QT:   'ใบเสนอราคา',
  SUM:  'ใบสรุปยอด',
  BILL: 'ใบวางบิล',
};

export function roleLabel(role: string) {
  return ROLE_LABELS[role] ?? role;
}

export function woStatusLabel(status: string) {
  return WO_STATUS_LABELS[status] ?? status;
}

export function qtStatusLabel(status: string) {
  return QT_STATUS_LABELS[status] ?? status;
}
