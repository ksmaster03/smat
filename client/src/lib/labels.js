// Centralized Thai label translations for roles, statuses, doc types
export const ROLE_LABELS = {
    admin: 'ผู้ดูแลระบบ',
    service_center: 'ศูนย์บริการ',
    inspector: 'ผู้ตรวจสอบ',
    cs_officer: 'เจ้าหน้าที่ CS',
    payment: 'ฝ่ายการเงิน',
};
export const WO_STATUS_LABELS = {
    Scheduled: 'กำหนดการ',
    'In Service': 'กำลังซ่อม',
    'Waiting Parts': 'รออะไหล่',
    'Pending Payment': 'รอชำระ',
    'Service Finished': 'เสร็จสิ้น',
    Closed: 'ปิดงาน',
};
export const QT_STATUS_LABELS = {
    draft: 'แบบร่าง',
    pending: 'รออนุมัติ',
    approved: 'อนุมัติแล้ว',
    partially_approved: 'อนุมัติบางส่วน',
    rejected: 'ปฏิเสธ',
    resubmit: 'ส่งใหม่',
};
export const DOC_TYPE_LABELS = {
    QT: 'ใบเสนอราคา',
    SUM: 'ใบสรุปยอด',
    BILL: 'ใบวางบิล',
};
export function roleLabel(role) {
    return ROLE_LABELS[role] ?? role;
}
export function woStatusLabel(status) {
    return WO_STATUS_LABELS[status] ?? status;
}
export function qtStatusLabel(status) {
    return QT_STATUS_LABELS[status] ?? status;
}
