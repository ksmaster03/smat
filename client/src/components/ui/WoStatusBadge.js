import { jsx as _jsx } from "react/jsx-runtime";
import { Badge } from './Badge.js';
const STATUS_MAP = {
    'Scheduled': { label: 'นัดหมาย', variant: 'gray' },
    'In Service': { label: 'กำลังซ่อม', variant: 'blue' },
    'Waiting Parts': { label: 'รออะไหล่', variant: 'purple' },
    'Pending Payment': { label: 'รอชำระ', variant: 'orange' },
    'Service Finished': { label: 'เสร็จแล้ว', variant: 'green' },
    'Closed': { label: 'ปิดงาน', variant: 'green' },
};
const QT_MAP = {
    'pending': { label: 'รออนุมัติ', variant: 'orange' },
    'approved': { label: 'อนุมัติ QT', variant: 'green' },
    'partially_approved': { label: 'อนุมัติบางส่วน', variant: 'teal' },
    'rejected': { label: 'ปฏิเสธ', variant: 'red' },
    'resubmit': { label: 'ส่งใหม่', variant: 'purple' },
};
export function WoStatusBadge({ status }) {
    const m = STATUS_MAP[status] ?? { label: status, variant: 'gray' };
    return _jsx(Badge, { variant: m.variant, children: m.label });
}
export function QtStatusBadge({ status }) {
    const m = QT_MAP[status] ?? { label: status, variant: 'gray' };
    return _jsx(Badge, { variant: m.variant, children: m.label });
}
