import { Badge } from './Badge.js';

const STATUS_MAP: Record<string, { label: string; variant: 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'gray' }> = {
  'Scheduled':        { label: 'นัดหมาย',        variant: 'gray'   },
  'In Service':       { label: 'กำลังซ่อม',      variant: 'blue'   },
  'Waiting Parts':    { label: 'รออะไหล่',        variant: 'purple' },
  'Pending Payment':  { label: 'รอชำระ',          variant: 'orange' },
  'Service Finished': { label: 'เสร็จแล้ว',       variant: 'green'  },
  'Closed':           { label: 'ปิดงาน',          variant: 'green'  },
};

const QT_MAP: Record<string, { label: string; variant: 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'gray' }> = {
  'pending':            { label: 'รออนุมัติ',    variant: 'orange' },
  'approved':           { label: 'อนุมัติ QT',  variant: 'green'  },
  'partially_approved': { label: 'อนุมัติบางส่วน', variant: 'teal' as 'blue' },
  'rejected':           { label: 'ปฏิเสธ',      variant: 'red'    },
  'resubmit':           { label: 'ส่งใหม่',      variant: 'purple' },
};

export function WoStatusBadge({ status }: { status: string }) {
  const m = STATUS_MAP[status] ?? { label: status, variant: 'gray' as const };
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function QtStatusBadge({ status }: { status: string }) {
  const m = QT_MAP[status] ?? { label: status, variant: 'gray' as const };
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
