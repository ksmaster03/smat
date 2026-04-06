export const colors = {
  bg: '#f5f6fa',
  white: '#ffffff',
  border: '#e8eaf0',
  border2: '#d4d8e8',
  text: '#1a1f36',
  text2: '#5a6080',
  text3: '#9aa0be',

  blue: '#1557d0',
  blueLt: '#eef3ff',
  blueMd: '#dde8ff',
  green: '#0d9455',
  greenLt: '#edfaf3',
  red: '#d93848',
  redLt: '#fff0f1',
  orange: '#d97706',
  orangeLt: '#fffbeb',
  purple: '#6d28d9',
  purpleLt: '#f5f3ff',
  teal: '#0891b2',
  tealLt: '#ecfeff',
};

export const fonts = {
  regular: 'System',
  mono: 'Courier',
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 20,
};

export const STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  pending_inspection: { bg: colors.orangeLt, text: colors.orange, label: 'รอตรวจสอบ' },
  in_service:         { bg: colors.blueLt,   text: colors.blue,   label: 'กำลังซ่อม' },
  waiting_parts:      { bg: colors.purpleLt, text: colors.purple, label: 'รอชิ้นส่วน' },
  completed:          { bg: colors.greenLt,  text: colors.green,  label: 'เสร็จแล้ว' },
  cancelled:          { bg: '#f3f4f6',       text: colors.text3,  label: 'ยกเลิก' },
  pending_payment:    { bg: colors.tealLt,   text: colors.teal,   label: 'รอชำระ' },
  paid:               { bg: colors.greenLt,  text: colors.green,  label: 'ชำระแล้ว' },
  // Quotation statuses
  pending:  { bg: colors.orangeLt, text: colors.orange, label: 'รอพิจารณา' },
  approved: { bg: colors.greenLt,  text: colors.green,  label: 'อนุมัติ' },
  rejected: { bg: colors.redLt,    text: colors.red,    label: 'ปฏิเสธ' },
};
