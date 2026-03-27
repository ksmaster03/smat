import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useCreateBilling, useBillingList, useMarkPaid } from '../../hooks/useBilling.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

const schema = z.object({
  workOrderId:   z.string().uuid('กรุณาระบุ WO'),
  invoiceNumber: z.string().min(1, 'กรุณากรอกเลขที่ใบแจ้งหนี้'),
  billingDate:   z.string().min(1, 'กรุณาระบุวันที่'),
  amountExclVat: z.coerce.number().nonnegative(),
  vatAmount:     z.coerce.number().nonnegative(),
  totalInclVat:  z.coerce.number().nonnegative(),
  billoneRef:    z.string().optional(),
  notes:         z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const FLAG_STYLES: Record<string, { label: string; cls: string }> = {
  green:  { label: '✓ ชำระได้',      cls: 'text-smat-green bg-smat-green-lt border-green-200' },
  yellow: { label: '⚠ ตรวจสอบก่อน', cls: 'text-smat-orange bg-smat-orange-lt border-yellow-200' },
  red:    { label: '✗ ระงับการชำระ', cls: 'text-smat-red bg-smat-red-lt border-red-200' },
};

export function BillingForm() {
  const navigate = useNavigate();
  const createBilling = useCreateBilling();
  const markPaid = useMarkPaid();
  const { data: billingList = [] } = useBillingList();

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { billingDate: new Date().toISOString().split('T')[0] },
  });

  const exclVat = Number(watch('amountExclVat')) || 0;

  // Auto-calculate VAT
  const handleAmtChange = (val: string) => {
    const amt = Number(val) || 0;
    const vat = Number((amt * 0.07).toFixed(2));
    setValue('vatAmount', vat);
    setValue('totalInclVat', Number((amt + vat).toFixed(2)));
  };

  const onSubmit = (data: FormData) => {
    createBilling.mutate(data, { onSuccess: () => navigate('/service') });
  };

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">รับวางบิล</h1>
      <p className="text-[13px] text-smat-text2 mb-5">กรอกข้อมูลใบวางบิลและตรวจสอบ Payment Flag</p>

      <div className="grid grid-cols-2 gap-5 mb-5">
        <Card>
          <CardHeader title="กรอกข้อมูลใบวางบิล" />
          <CardBody>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">WO ID</label>
                <input {...register('workOrderId')} placeholder="ระบุ UUID ของ WO"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" />
                {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">เลขที่ใบแจ้งหนี้</label>
                  <input {...register('invoiceNumber')} placeholder="INV-2026-XXXX"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" />
                  {errors.invoiceNumber && <p className="text-[11px] text-smat-red mt-1">{errors.invoiceNumber.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">วันที่วางบิล</label>
                  <input type="date" {...register('billingDate')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">ก่อน VAT (฿)</label>
                  <input type="number" step="0.01" {...register('amountExclVat')}
                    onChange={e => handleAmtChange(e.target.value)}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">VAT 7% (฿)</label>
                  <input type="number" step="0.01" {...register('vatAmount')} readOnly
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono bg-smat-bg outline-none" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">รวม VAT (฿)</label>
                  <input type="number" step="0.01" {...register('totalInclVat')} readOnly
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono bg-smat-bg font-bold text-smat-text outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">BillOne Reference (ถ้ามี)</label>
                <input {...register('billoneRef')} placeholder="BO-XXXXXX"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">หมายเหตุ</label>
                <textarea {...register('notes')} rows={2}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green resize-none" />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => navigate(-1)}
                  className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                  ยกเลิก
                </button>
                <button type="submit" disabled={createBilling.isPending}
                  className="px-5 py-2 bg-smat-green text-white rounded-[8px] text-[12px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
                  {createBilling.isPending ? 'กำลังบันทึก...' : '🧾 บันทึกใบวางบิล'}
                </button>
              </div>
            </form>
          </CardBody>
        </Card>

        {/* Billing List */}
        <Card>
          <CardHeader title="รายการบิลล่าสุด" />
          <CardBody className="p-0">
            {billingList.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-smat-text3">ยังไม่มีรายการ</div>
            ) : (
              <div className="divide-y divide-smat-border">
                {billingList.slice(0, 8).map(br => {
                  const flag = FLAG_STYLES[br.payment_flag];
                  return (
                    <div key={br.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-[11px] font-semibold text-smat-blue truncate">{br.wo_number}</p>
                        <p className="text-[10px] text-smat-text3">{br.invoice_number} · {br.plate}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[12px] font-bold">฿{Number(br.total_incl_vat).toLocaleString()}</p>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${flag.cls}`}>{flag.label}</span>
                      </div>
                      {!br.paid_at && br.payment_flag === 'green' && (
                        <button
                          onClick={() => markPaid.mutate(br.id)}
                          className="text-[10px] font-bold text-white bg-smat-green px-2 py-1 rounded-[5px] hover:bg-green-700">
                          ชำระ
                        </button>
                      )}
                      {br.paid_at && <span className="text-[10px] font-bold text-smat-green">✓ ชำระแล้ว</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
