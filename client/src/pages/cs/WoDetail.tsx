import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkOrder, useUpdateWorkOrder, useWoTimeline, type TimelineEvent } from '../../hooks/useWorkOrders.js';
import { useQuotations } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { Badge } from '../../components/ui/Badge.js';
import { toast } from '../../stores/toast.js';

const STEPS = ['Scheduled', 'In Service', 'Waiting Parts', 'Pending Payment', 'Service Finished', 'Closed'];

type TabId = 'info' | 'quotations' | 'timeline';

export function WoDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: wo, isLoading, refetch } = useWorkOrder(id);
  const { data: quotations = [] } = useQuotations(id);
  const { data: timeline = [] } = useWoTimeline(id);
  const updateWo = useUpdateWorkOrder();

  const [tab, setTab] = useState<TabId>('info');
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<{
    serviceType: string;
    description: string;
    scheduledDate: string;
    emergencyFlag: boolean;
  } | null>(null);

  if (isLoading) return <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>;
  if (!wo) return <div className="p-8 text-center text-smat-red">ไม่พบข้อมูล</div>;

  const currentStep = STEPS.indexOf(wo.status);

  function startEdit() {
    setForm({
      serviceType: wo!.service_type,
      description: wo!.description ?? '',
      scheduledDate: wo!.scheduled_date ?? '',
      emergencyFlag: wo!.emergency_flag,
    });
    setEditMode(true);
    setTab('info');
  }

  function cancelEdit() {
    setEditMode(false);
    setForm(null);
  }

  async function saveEdit() {
    if (!form || !id) return;
    try {
      await updateWo.mutateAsync({
        id,
        serviceType: form.serviceType as 'General' | 'Emergency' | 'Periodic' | 'Claim',
        description: form.description || undefined,
        scheduledDate: form.scheduledDate || null,
        emergencyFlag: form.emergencyFlag,
      });
      await refetch();
      setEditMode(false);
      setForm(null);
      toast.success('บันทึกการแก้ไขเรียบร้อย');
    } catch {
      toast.error('ไม่สามารถบันทึกได้');
    }
  }

  const tabs: { id: TabId; label: string; badge?: number }[] = [
    { id: 'info',       label: 'ข้อมูล WO' },
    { id: 'quotations', label: 'ใบเสนอราคา', badge: quotations.length },
    { id: 'timeline',   label: 'Timeline',   badge: timeline.length },
  ];

  return (
    <>
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-smat-blue font-semibold mb-4 hover:underline">
        ← กลับ
      </button>

      {/* Edit Mode Banner */}
      {editMode && (
        <div className="mb-4 flex items-center justify-between gap-3 p-3 bg-amber-50 border-2 border-amber-400 rounded-[10px]">
          <div className="flex items-center gap-2">
            <span className="text-amber-500 text-[15px]">✏️</span>
            <span className="text-[13px] font-bold text-amber-700">กำลังแก้ไข — กด บันทึก เพื่อยืนยันการเปลี่ยนแปลง</span>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button onClick={cancelEdit}
              className="px-3 py-1 text-[12px] text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-smat-bg">
              ยกเลิก
            </button>
            <button onClick={saveEdit} disabled={updateWo.isPending}
              className="px-4 py-1 text-[12px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700 disabled:opacity-50">
              {updateWo.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h1 className="font-display text-xl font-bold font-mono text-smat-text">{wo.wo_number}</h1>
            {wo.emergency_flag && (
              <span className="text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full">🚨 Emergency</span>
            )}
            <WoStatusBadge status={wo.status} />
          </div>
          <p className="text-[13px] text-smat-text2">{wo.customer_name} · {wo.plate} {wo.vehicle_brand} {wo.vehicle_model}</p>
        </div>
        {!editMode && (
          <button onClick={startEdit}
            className="px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg flex items-center gap-1.5 flex-shrink-0">
            ✏️ แก้ไข
          </button>
        )}
      </div>

      {/* Status Tracker */}
      <Card className="mb-5">
        <CardBody>
          <div className="overflow-x-auto">
            <div className="flex items-center relative pb-4 min-w-[480px]">
              {STEPS.map((step, i) => (
                <div key={step} className="flex-1 flex flex-col items-center relative">
                  {i < STEPS.length - 1 && (
                    <div className={`absolute top-[17px] left-1/2 w-full h-[2px] z-0 ${i < currentStep ? 'bg-smat-blue' : 'bg-smat-border'}`} />
                  )}
                  <div className={`w-[34px] h-[34px] rounded-full border-2 flex items-center justify-center z-10 relative font-bold text-[12px]
                    ${i < currentStep  ? 'bg-smat-blue border-smat-blue text-white'
                    : i === currentStep ? 'bg-white border-smat-orange shadow-[0_0_0_4px_rgba(217,119,6,0.15)]'
                    : 'bg-white border-smat-border text-smat-text3'}`}>
                    {i < currentStep ? '✓' : i + 1}
                  </div>
                  <p className={`text-[10px] font-semibold mt-1.5 text-center leading-tight
                    ${i < currentStep ? 'text-smat-blue' : i === currentStep ? 'text-smat-text' : 'text-smat-text3'}`}>
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Tab Bar */}
      <div className="flex items-center gap-0 border-b border-smat-border mb-5">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-colors
              ${tab === t.id
                ? 'border-smat-blue text-smat-blue'
                : 'border-transparent text-smat-text2 hover:text-smat-text'}`}>
            {t.label}
            {t.badge !== undefined && t.badge > 0 && (
              <span className={`ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full
                ${tab === t.id ? 'bg-smat-blue-lt text-smat-blue' : 'bg-smat-bg text-smat-text3'}`}>
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab: Info ── */}
      {tab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Vehicle & Customer — NOT editable */}
          <Card>
            <CardHeader title="ข้อมูลรถ & ลูกค้า"
              subtitle="ไม่สามารถแก้ไขได้จากหน้านี้" />
            <CardBody>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ['ทะเบียน',    `${wo.plate} ${wo.plate_province}`],
                  ['รถ',         `${wo.vehicle_brand} ${wo.vehicle_model}${wo.vehicle_year ? ` ${wo.vehicle_year}` : ''}`],
                  ['ลูกค้า',    wo.customer_name ?? '—'],
                  ['โทรศัพท์',  wo.customer_phone ?? '—'],
                  ['เลขสัญญา', wo.contract_number ?? '—'],
                ] as [string, string][]).map(([l, v]) => (
                  <div key={l}>
                    <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                    <p className="text-[13px] font-semibold text-smat-text">{v}</p>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* WO Details — editable when editMode */}
          <Card className={editMode ? 'ring-2 ring-amber-400 ring-offset-1' : ''}>
            <CardHeader title="รายละเอียดงาน"
              action={editMode ? <span className="text-[10px] font-bold text-amber-600">✏️ กำลังแก้ไข</span> : undefined} />
            <CardBody>
              <div className="grid grid-cols-2 gap-3">
                {/* Service Type */}
                <div>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ประเภทงาน</p>
                  {editMode && form ? (
                    <select value={form.serviceType}
                      onChange={e => setForm({ ...form, serviceType: e.target.value })}
                      className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] text-smat-text focus:outline-none focus:border-smat-blue">
                      {['General', 'Emergency', 'Periodic', 'Claim'].map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[13px] font-semibold text-smat-text">{wo.service_type}</p>
                  )}
                </div>

                {/* Emergency flag */}
                <div>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ฉุกเฉิน</p>
                  {editMode && form ? (
                    <label className="flex items-center gap-2 cursor-pointer mt-1">
                      <input type="checkbox" checked={form.emergencyFlag}
                        onChange={e => setForm({ ...form, emergencyFlag: e.target.checked })}
                        className="w-4 h-4 accent-red-600" />
                      <span className="text-[12px] text-smat-text">{form.emergencyFlag ? '🚨 ใช่' : 'ไม่ใช่'}</span>
                    </label>
                  ) : (
                    <p className="text-[13px] font-semibold text-smat-text">{wo.emergency_flag ? '🚨 ใช่' : '—'}</p>
                  )}
                </div>

                {/* Scheduled Date */}
                <div>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">วันนัดหมาย</p>
                  {editMode && form ? (
                    <input type="date" value={form.scheduledDate}
                      onChange={e => setForm({ ...form, scheduledDate: e.target.value })}
                      className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] text-smat-text focus:outline-none focus:border-smat-blue" />
                  ) : (
                    <p className="text-[13px] font-semibold text-smat-text">{wo.scheduled_date ?? '—'}</p>
                  )}
                </div>

                {/* CS */}
                <div>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">CS</p>
                  <p className="text-[13px] font-semibold text-smat-text">{wo.cs_name ?? '—'}</p>
                </div>
              </div>

              {/* Description */}
              <div className="mt-3">
                <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">หมายเหตุ / รายละเอียด</p>
                {editMode && form ? (
                  <textarea value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    placeholder="รายละเอียดงาน..."
                    className="w-full border border-smat-border2 rounded-[6px] px-3 py-2 text-[12px] text-smat-text focus:outline-none focus:border-smat-blue resize-none" />
                ) : (
                  <p className="text-[13px] text-smat-text whitespace-pre-wrap">{wo.description ?? '—'}</p>
                )}
              </div>
            </CardBody>
          </Card>

          {/* Service Center */}
          <Card>
            <CardHeader title="ศูนย์บริการ" />
            <CardBody>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ['ชื่อ',    wo.center_name    ?? '—'],
                  ['แบรนด์', wo.center_brand    ?? '—'],
                  ['Tier',   wo.center_tier     ?? '—'],
                  ['โทร',    wo.center_phone    ?? '—'],
                  ['ผู้ตรวจ', wo.inspector_name ?? '—'],
                ] as [string, string][]).map(([l, v]) => (
                  <div key={l}>
                    <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                    <p className="text-[13px] font-semibold text-smat-text">{v}</p>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* ── Tab: Quotations ── */}
      {tab === 'quotations' && (
        <Card>
          <CardHeader title={`ใบเสนอราคา (${quotations.length})`} />
          <CardBody className="p-0">
            {quotations.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-smat-text3">ยังไม่มีใบเสนอราคา</div>
            ) : (
              quotations.map(qt => (
                <div key={qt.id} className="p-5 border-b border-smat-border last:border-0">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <QtStatusBadge status={qt.status} />
                      {qt.ai_confidence && (
                        <span className="text-[10px] font-mono text-smat-teal font-semibold">AI {qt.ai_confidence}%</span>
                      )}
                    </div>
                    <p className="font-mono text-[13px] font-bold text-smat-text">
                      ฿{Number(qt.grand_total).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[12px] min-w-[420px]">
                      <thead>
                        <tr className="border-b border-smat-border">
                          {['รายการ', 'จำนวน', 'ราคา/หน่วย', 'รวม', 'อนุมัติ'].map(h => (
                            <th key={h} className="py-1.5 text-left text-[10px] font-bold text-smat-text3 uppercase">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {qt.items?.map(item => (
                          <tr key={item.id} className={`border-b border-smat-border last:border-0 ${!item.is_within_master ? 'bg-red-50' : ''}`}>
                            <td className="py-2">
                              {item.description}
                              {!item.is_within_master && <span className="ml-1 text-smat-red text-[9px] font-bold">⚠ เกิน Master</span>}
                            </td>
                            <td className="py-2 font-mono">{item.quantity}</td>
                            <td className="py-2 font-mono">฿{Number(item.unit_price).toLocaleString()}</td>
                            <td className="py-2 font-mono">฿{Number(item.total_price).toLocaleString()}</td>
                            <td className="py-2">
                              {item.approved === true  && <Badge variant="green">✓</Badge>}
                              {item.approved === false && <Badge variant="red">✗</Badge>}
                              {item.approved === null  && <Badge variant="gray">—</Badge>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex justify-end gap-4 mt-3 text-[12px]">
                    <span className="text-smat-text2">ก่อน VAT: <span className="font-mono font-bold">฿{Number(qt.total_amount).toLocaleString()}</span></span>
                    <span className="text-smat-text2">VAT 7%: <span className="font-mono font-bold">฿{Number(qt.vat_amount).toLocaleString()}</span></span>
                    <span className="text-smat-text font-bold">รวม: <span className="font-mono">฿{Number(qt.grand_total).toLocaleString()}</span></span>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      )}

      {/* ── Tab: Timeline ── */}
      {tab === 'timeline' && (
        <Card>
          <CardHeader title="Activity Timeline" subtitle="ประวัติการดำเนินการทั้งหมด" />
          <CardBody>
            {timeline.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-smat-text3">ยังไม่มีบันทึกกิจกรรม</div>
            ) : (
              <div className="relative">
                <div className="absolute left-[19px] top-1 bottom-1 w-[2px] bg-smat-border" />
                <div className="space-y-0">
                  {timeline.map((event, i) => (
                    <TimelineEntry key={event.id} event={event} isLast={i === timeline.length - 1} />
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </>
  );
}

const ACTION_META: Record<string, { icon: string; bgClass: string }> = {
  create:  { icon: '📋', bgClass: 'bg-smat-blue-lt'   },
  update:  { icon: '✏️', bgClass: 'bg-smat-orange-lt' },
  approve: { icon: '✅', bgClass: 'bg-smat-green-lt'  },
  reject:  { icon: '❌', bgClass: 'bg-smat-red-lt'    },
  upload:  { icon: '📤', bgClass: 'bg-smat-purple-lt' },
  status:  { icon: '🔄', bgClass: 'bg-smat-teal-lt'   },
};

function TimelineEntry({ event, isLast }: { event: TimelineEvent; isLast: boolean }) {
  const meta = ACTION_META[event.action] ?? { icon: '📌', bgClass: 'bg-smat-bg' };
  const d = new Date(event.created_at);
  const dateStr = d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={`relative flex gap-4 ${isLast ? '' : 'pb-5'}`}>
      <div className={`relative z-10 w-[38px] h-[38px] rounded-full ${meta.bgClass} border border-smat-border flex items-center justify-center flex-shrink-0 text-[16px]`}>
        {meta.icon}
      </div>
      <div className="flex-1 pt-1 min-w-0">
        <p className="text-[13px] font-semibold text-smat-text leading-snug">
          {event.description ?? event.action}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {event.user_name && (
            <span className="text-[11px] text-smat-text3 font-medium">{event.user_name}</span>
          )}
          <span className="text-[11px] text-smat-text3">{dateStr} {timeStr}</span>
        </div>
      </div>
    </div>
  );
}
