import { useBillingList, useMarkPaid } from '../../hooks/useBilling.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { useState } from 'react';

const FLAG_CONFIG = {
  green:  { label: '✓ ชำระได้',      bg: 'bg-smat-green-lt',   text: 'text-smat-green',  border: 'border-green-200' },
  yellow: { label: '⚠ ตรวจสอบก่อน', bg: 'bg-smat-orange-lt',  text: 'text-smat-orange', border: 'border-yellow-200' },
  red:    { label: '✗ ระงับการชำระ', bg: 'bg-smat-red-lt',     text: 'text-smat-red',    border: 'border-red-200' },
};

export function PaymentFlagging() {
  const [filter, setFilter] = useState<string>('');
  const { data: list = [], isLoading } = useBillingList(filter || undefined);
  const markPaid = useMarkPaid();

  const greenCount  = list.filter(b => b.payment_flag === 'green').length;
  const yellowCount = list.filter(b => b.payment_flag === 'yellow').length;
  const redCount    = list.filter(b => b.payment_flag === 'red').length;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Payment Flagging</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ตรวจสอบและชำระเงินตาม Flag สถานะ</p>

      <div className="grid grid-cols-3 gap-3.5 mb-5">
        <button onClick={() => setFilter(filter === 'green' ? '' : 'green')}
          className={`p-4 rounded-smat border-2 text-left transition-all ${filter === 'green' ? 'border-smat-green bg-smat-green-lt' : 'border-smat-border bg-white hover:border-smat-green'}`}>
          <p className="text-2xl mb-1">✓</p>
          <p className="font-display font-bold text-smat-green text-[28px] font-mono leading-none mb-0.5">{greenCount}</p>
          <p className="text-[11px] font-bold text-smat-text2">ชำระได้ทันที</p>
        </button>
        <button onClick={() => setFilter(filter === 'yellow' ? '' : 'yellow')}
          className={`p-4 rounded-smat border-2 text-left transition-all ${filter === 'yellow' ? 'border-smat-orange bg-smat-orange-lt' : 'border-smat-border bg-white hover:border-smat-orange'}`}>
          <p className="text-2xl mb-1">⚠️</p>
          <p className="font-display font-bold text-smat-orange text-[28px] font-mono leading-none mb-0.5">{yellowCount}</p>
          <p className="text-[11px] font-bold text-smat-text2">ตรวจสอบก่อนชำระ</p>
        </button>
        <button onClick={() => setFilter(filter === 'red' ? '' : 'red')}
          className={`p-4 rounded-smat border-2 text-left transition-all ${filter === 'red' ? 'border-smat-red bg-smat-red-lt' : 'border-smat-border bg-white hover:border-smat-red'}`}>
          <p className="text-2xl mb-1">✗</p>
          <p className="font-display font-bold text-smat-red text-[28px] font-mono leading-none mb-0.5">{redCount}</p>
          <p className="text-[11px] font-bold text-smat-text2">ระงับการชำระ</p>
        </button>
      </div>

      <Card>
        <CardHeader title={`รายการบิล${filter ? ` — ${FLAG_CONFIG[filter as keyof typeof FLAG_CONFIG].label}` : 'ทั้งหมด'}`}
          action={filter && (
            <button onClick={() => setFilter('')} className="text-[11px] text-smat-blue font-semibold hover:underline">
              ล้างตัวกรอง
            </button>
          )}
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : list.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">ไม่มีรายการ</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[620px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['WO','ทะเบียน','ลูกค้า','Invoice','วันที่','ยอด VAT','Flag',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map(br => {
                  const f = FLAG_CONFIG[br.payment_flag];
                  return (
                    <tr key={br.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${br.payment_flag === 'red' ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3 font-mono text-[11px] text-smat-blue font-semibold">{br.wo_number}</td>
                      <td className="px-4 py-3 text-[12px] font-semibold">{br.plate}</td>
                      <td className="px-4 py-3 text-[12px] text-smat-text2">{br.customer_name}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{br.invoice_number}</td>
                      <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                        {new Date(br.billing_date).toLocaleDateString('th-TH')}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] font-bold">
                        ฿{Number(br.total_incl_vat).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${f.bg} ${f.text} ${f.border}`}>
                            {f.label}
                          </span>
                          {br.flag_reason && (
                            <p className="text-[9px] text-smat-text3 mt-0.5 max-w-[120px] truncate">{br.flag_reason}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {br.paid_at ? (
                          <span className="text-[10px] font-bold text-smat-green">✓ ชำระแล้ว</span>
                        ) : br.payment_flag === 'green' ? (
                          <button onClick={() => markPaid.mutate(br.id)}
                            className="px-3 py-1.5 text-[11px] font-bold bg-smat-green text-white rounded-[6px] hover:bg-green-700 transition-all">
                            ชำระ ✓
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-smat-text3">รอตรวจสอบ</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
