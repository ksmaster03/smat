import { useParams, useNavigate } from 'react-router-dom';
import { useWorkOrder } from '../../hooks/useWorkOrders.js';
import { useQuotations } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { Badge } from '../../components/ui/Badge.js';

const STEPS = ['Scheduled','In Service','Waiting Parts','Pending Payment','Service Finished','Closed'];

export function WoDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: wo, isLoading } = useWorkOrder(id);
  const { data: quotations = [] } = useQuotations(id);

  if (isLoading) return <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>;
  if (!wo) return <div className="p-8 text-center text-smat-red">ไม่พบข้อมูล</div>;

  const currentStep = STEPS.indexOf(wo.status);

  return (
    <>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-smat-blue font-semibold mb-4 hover:underline">
        ← กลับ
      </button>

      <div className="flex items-start justify-between mb-5">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-display text-xl font-bold font-mono text-smat-text">{wo.wo_number}</h1>
            {wo.emergency_flag && <span className="text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full">🚨 Emergency</span>}
            <WoStatusBadge status={wo.status} />
          </div>
          <p className="text-[13px] text-smat-text2">{wo.customer_name} · {wo.plate} {wo.vehicle_brand} {wo.vehicle_model}</p>
        </div>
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
                  {step.replace(' ', '\n')}
                </p>
              </div>
            ))}
          </div>
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
        {/* Vehicle Info */}
        <Card>
          <CardHeader title="ข้อมูลรถ & ลูกค้า" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['ทะเบียน', `${wo.plate} ${wo.plate_province}`],
                ['รถ', `${wo.vehicle_brand} ${wo.vehicle_model} ${wo.vehicle_year ?? ''}`],
                ['ลูกค้า', wo.customer_name],
                ['โทรศัพท์', wo.customer_phone ?? '—'],
                ['เลขสัญญา', wo.contract_number ?? '—'],
                ['ประเภทงาน', wo.service_type],
              ].map(([l, v]) => (
                <div key={l}>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                  <p className="text-[13px] font-semibold text-smat-text">{v}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Service Center Info */}
        <Card>
          <CardHeader title="ศูนย์บริการ" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['ชื่อ', wo.center_name ?? '—'],
                ['แบรนด์', wo.center_brand ?? '—'],
                ['Tier', wo.center_tier ?? '—'],
                ['โทร', wo.center_phone ?? '—'],
                ['CS', wo.cs_name ?? '—'],
                ['ผู้ตรวจ', wo.inspector_name ?? '—'],
              ].map(([l, v]) => (
                <div key={l}>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                  <p className="text-[13px] font-semibold text-smat-text">{v}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Quotations */}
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
                      {['รายการ','จำนวน','ราคา/หน่วย','รวม','ราคา'].map(h => (
                        <th key={h} className="py-1.5 text-left text-[10px] font-bold text-smat-text3 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {qt.items?.map(item => (
                      <tr key={item.id} className={`border-b border-smat-border last:border-0 ${!item.is_within_master ? 'bg-red-50' : ''}`}>
                        <td className="py-2">{item.description} {!item.is_within_master && <span className="text-smat-red text-[9px] font-bold ml-1">⚠ เกิน Master</span>}</td>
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
    </>
  );
}
