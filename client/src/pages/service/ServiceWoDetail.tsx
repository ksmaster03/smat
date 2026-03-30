import { useParams, useNavigate } from 'react-router-dom';
import { useWorkOrder, useWoTimeline, type TimelineEvent } from '../../hooks/useWorkOrders.js';
import { useQuotations } from '../../hooks/useQuotations.js';
import { useWaitingParts } from '../../hooks/useWaitingParts.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';

const STEPS = ['Scheduled', 'In Service', 'Waiting Parts', 'Pending Payment', 'Service Finished', 'Closed'];

function daysSince(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
}

export function ServiceWoDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: wo, isLoading } = useWorkOrder(id);
  const { data: quotations = [] } = useQuotations(id);
  const { data: timeline = [] } = useWoTimeline(id);
  const { data: allParts = [] } = useWaitingParts();

  if (isLoading) return <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>;
  if (!wo)       return <div className="p-8 text-center text-smat-red">ไม่พบข้อมูล WO</div>;

  const currentStep = STEPS.indexOf(wo.status);
  const woParts = allParts.filter((p: { work_order_id: string }) => p.work_order_id === id);

  // QT can only be submitted when WO is still Scheduled
  const canSendQt = wo.status === 'Scheduled';

  return (
    <>
      {/* Back */}
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-[12px] text-smat-blue font-semibold mb-4 hover:underline">
        ← กลับ
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <h1 className="font-display text-xl font-bold font-mono text-smat-text">{wo.wo_number}</h1>
            {wo.emergency_flag && (
              <span className="text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full">🚨 Emergency</span>
            )}
            <WoStatusBadge status={wo.status} />
          </div>
          <p className="text-[13px] text-smat-text2">{wo.customer_name} · {wo.plate} {wo.vehicle_brand} {wo.vehicle_model}</p>
        </div>
      </div>

      {/* Process Flow Bar */}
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

      {/* Contextual Action Bar */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button
          onClick={() => canSendQt && navigate(`/service/submit-qt?woId=${id}`)}
          disabled={!canSendQt}
          title={!canSendQt ? `ไม่สามารถส่ง QT ได้ เนื่องจากสถานะใบงานเป็น "${wo.status}"` : undefined}
          className={`px-4 py-2 text-[12px] font-bold rounded-[8px] transition-all ${
            canSendQt
              ? 'bg-smat-green text-white hover:bg-green-700'
              : 'bg-smat-border text-smat-text3 cursor-not-allowed opacity-60'
          }`}>
          📤 ส่ง QT
        </button>
        <button onClick={() => navigate('/service/status')}
          className="px-4 py-2 text-[12px] font-bold bg-smat-blue text-white rounded-[8px] hover:bg-blue-700">
          🔄 อัปเดตสถานะ
        </button>
        <button onClick={() => navigate(`/service/chat/${id}`)}
          className="px-4 py-2 text-[12px] font-bold bg-smat-purple text-white rounded-[8px] hover:bg-purple-700">
          💬 Chat
        </button>
        <button onClick={() => navigate('/service/waiting')}
          className="px-4 py-2 text-[12px] font-bold border border-smat-border2 text-smat-text2 rounded-[8px] hover:bg-smat-bg">
          ⏳ แจ้งรออะไหล่
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
        {/* WO Info */}
        <Card>
          <CardHeader title="ข้อมูลใบงาน" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              {([
                ['ทะเบียน', `${wo.plate} ${wo.plate_province ?? ''}`],
                ['รถ', `${wo.vehicle_brand} ${wo.vehicle_model}${wo.vehicle_year ? ` ${wo.vehicle_year}` : ''}`],
                ['ลูกค้า', wo.customer_name ?? '—'],
                ['โทรศัพท์', wo.customer_phone ?? '—'],
                ['ประเภทงาน', wo.service_type],
                ['ศูนย์บริการ', wo.center_name ?? '—'],
                ['วันนัดหมาย', wo.scheduled_date ?? '—'],
                ['เลขสัญญา', wo.contract_number ?? '—'],
              ] as [string, string][]).map(([l, v]) => (
                <div key={l}>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                  <p className="text-[12px] font-semibold text-smat-text">{v}</p>
                </div>
              ))}
            </div>
            {wo.description && (
              <div className="mt-3">
                <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">หมายเหตุ</p>
                <p className="text-[12px] text-smat-text whitespace-pre-wrap">{wo.description}</p>
              </div>
            )}
          </CardBody>
        </Card>

        {/* QT Status Card */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="สถานะ QT" subtitle={`${quotations.length} รายการ`}
              action={canSendQt ? (
                <button onClick={() => navigate(`/service/submit-qt?woId=${id}`)}
                  className="text-[11px] text-smat-green font-semibold hover:underline">
                  + ส่ง QT
                </button>
              ) : undefined}
            />
            <CardBody className="p-0">
              {(quotations as { id: string; status: string; grand_total: number; created_at: string }[]).length === 0 ? (
                <div className="p-6 text-center text-[12px] text-smat-text3">ยังไม่มีใบเสนอราคา</div>
              ) : (
                <div className="divide-y divide-smat-border">
                  {(quotations as { id: string; status: string; grand_total: number; created_at: string }[]).map(qt => (
                    <div key={qt.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <QtStatusBadge status={qt.status} />
                        <p className="text-[10px] text-smat-text3 mt-1">
                          {new Date(qt.created_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' })}
                        </p>
                      </div>
                      <p className="font-mono text-[13px] font-bold text-smat-text">
                        ฿{Number(qt.grand_total).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Waiting Parts */}
          {woParts.length > 0 && (
            <Card>
              <CardHeader title="รออะไหล่" subtitle={`${woParts.length} รายการ`} />
              <CardBody className="p-0">
                <div className="divide-y divide-smat-border">
                  {(woParts as { id: string; part_description: string; part_number?: string; waiting_since: string; expected_receipt?: string }[]).map(p => {
                    const days = daysSince(p.waiting_since);
                    return (
                      <div key={p.id} className={`px-4 py-3 ${days > 3 ? 'bg-red-50' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[12px] font-semibold text-smat-text">{p.part_description}</p>
                            {p.part_number && <p className="text-[10px] text-smat-text3 font-mono">{p.part_number}</p>}
                          </div>
                          <span className={`font-mono text-[12px] font-bold flex-shrink-0 ${days > 3 ? 'text-smat-red' : 'text-smat-text'}`}>
                            {days} วัน
                            {days > 3 && <span className="ml-1 text-[9px] bg-smat-red text-white px-1 py-0.5 rounded">เกิน</span>}
                          </span>
                        </div>
                        {p.expected_receipt && (
                          <p className="text-[10px] text-smat-text3 mt-1">
                            คาดว่าได้: {new Date(p.expected_receipt).toLocaleDateString('th-TH', { day: '2-digit', month: 'short' })}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      {/* Activity Timeline */}
      {(timeline as TimelineEvent[]).length > 0 && (
        <Card>
          <CardHeader title="Activity Timeline" />
          <CardBody>
            <div className="space-y-3">
              {(timeline as TimelineEvent[]).map((item, i) => (
                <div key={item.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full bg-smat-blue mt-1.5 flex-shrink-0" />
                    {i < timeline.length - 1 && <div className="w-px flex-1 bg-smat-border mt-1" />}
                  </div>
                  <div className="pb-3 min-w-0">
                    <p className="text-[12px] font-semibold text-smat-text">{item.description ?? item.action}</p>
                    <p className="text-[10px] text-smat-text3 mt-0.5">
                      {item.user_name && `${item.user_name} · `}
                      {new Date(item.created_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}
    </>
  );
}
