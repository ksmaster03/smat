import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCreateJobSummary } from '../../hooks/useJobSummaries.js';
import { useQuotations } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

const extraItemSchema = z.object({
  description: z.string().min(1, 'กรุณากรอกรายการ'),
  amount:      z.coerce.number().nonnegative(),
  reason:      z.string().min(1, 'กรุณาระบุเหตุผล'),
});

const schema = z.object({
  workOrderId:     z.string().uuid(),
  quotationId:     z.string().uuid(),
  mileageAtFinish: z.coerce.number().int().nonnegative().optional(),
  serviceDate:     z.string().min(1),
  extraItems:      z.array(extraItemSchema).default([]),
  notes:           z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function JobSummaryForm() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const woId = searchParams.get('woId') ?? '';
  const createSummary = useCreateJobSummary();
  const { data: quotations = [] } = useQuotations(woId || undefined);
  const approvedQt = quotations.find(q => q.status === 'approved' || q.status === 'partially_approved');

  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      workOrderId:  woId,
      quotationId:  approvedQt?.id ?? '',
      serviceDate:  new Date().toISOString().split('T')[0],
      extraItems:   [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'extraItems' });
  const watchExtras = watch('extraItems');
  const extraTotal = watchExtras.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const baseTotal = Number(approvedQt?.total_amount ?? 0) + extraTotal;
  const vat = baseTotal * 0.07;
  const grandTotal = baseTotal + vat;
  const hasRedFlag = watchExtras.length > 0;

  const onSubmit = (data: FormData) => {
    createSummary.mutate(data, { onSuccess: () => navigate('/service') });
  };

  if (!woId) return (
    <div className="p-6 text-center text-smat-text3 text-[13px]">
      กรุณาเลือก WO ก่อน — กลับไปที่หน้าภาพรวม
    </div>
  );

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">สร้างใบสรุปยอด</h1>
      <p className="text-[13px] text-smat-text2 mb-5">สรุปงานซ่อมหลังจากเสร็จสิ้น</p>

      {!approvedQt ? (
        <div className="p-4 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold">
          ⚠️ ยังไม่มี QT ที่อนุมัติสำหรับ WO นี้ กรุณารออนุมัติก่อน
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          <input type="hidden" {...register('workOrderId')} />
          <input type="hidden" {...register('quotationId')} value={approvedQt.id} />

          <div className="grid grid-cols-2 gap-5 mb-5">
            <Card>
              <CardHeader title="ข้อมูลการซ่อม" />
              <CardBody>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">วันที่เสร็จ</label>
                    <input type="date" {...register('serviceDate')}
                      className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-green" />
                    {errors.serviceDate && <p className="text-[11px] text-smat-red mt-1">{errors.serviceDate.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">เลขไมล์</label>
                    <input type="number" {...register('mileageAtFinish')}
                      className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] font-mono outline-none focus:border-smat-green"
                      placeholder="เช่น 85000" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">หมายเหตุ</label>
                  <textarea {...register('notes')} rows={3}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green resize-none"
                    placeholder="หมายเหตุเพิ่มเติม..." />
                </div>
              </CardBody>
            </Card>

            {/* QT Summary */}
            <Card>
              <CardHeader title="ยอดจาก QT ที่อนุมัติ" />
              <CardBody>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="green">อนุมัติแล้ว</Badge>
                  {approvedQt.ai_confidence && (
                    <span className="text-[10px] font-mono text-smat-teal">AI {approvedQt.ai_confidence}%</span>
                  )}
                </div>
                {approvedQt.items?.map(item => (
                  <div key={item.id} className="flex justify-between py-1.5 border-b border-smat-border last:border-0 text-[12px]">
                    <span className="text-smat-text2">{item.description}</span>
                    <span className="font-mono font-semibold">฿{Number(item.total_price).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 text-[13px] font-bold">
                  <span>ยอด QT (ก่อน VAT)</span>
                  <span className="font-mono">฿{Number(approvedQt.total_amount).toLocaleString()}</span>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Extra Items */}
          <Card className="mb-5">
            <CardHeader
              title="รายการนอก QT (ถ้ามี)"
              action={
                <button type="button" onClick={() => append({ description: '', amount: 0, reason: '' })}
                  className="text-[11px] font-bold text-smat-orange hover:underline">
                  + เพิ่มรายการ
                </button>
              }
            />
            <CardBody>
              {fields.length === 0 ? (
                <p className="text-[12px] text-smat-text3 text-center py-2">ไม่มีรายการเพิ่มเติม</p>
              ) : (
                <>
                  <div className="flex items-start gap-2 p-3 bg-smat-red-lt border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-3">
                    <span>🚩</span>
                    <span>รายการนอก QT จะถูกทำเครื่องหมาย Red Flag — Payment team จะตรวจสอบก่อนชำระ</span>
                  </div>
                  {fields.map((field, i) => (
                    <div key={field.id} className="grid grid-cols-3 gap-3 mb-3 items-start">
                      <div>
                        <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">รายการ</label>
                        <input {...register(`extraItems.${i}.description`)}
                          className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-orange"
                          placeholder="ชื่อรายการ" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ยอด (฿)</label>
                        <input type="number" {...register(`extraItems.${i}.amount`)}
                          className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-orange" />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">เหตุผล</label>
                          <input {...register(`extraItems.${i}.reason`)}
                            className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-orange"
                            placeholder="เหตุผล" />
                        </div>
                        <button type="button" onClick={() => remove(i)}
                          className="mt-5 text-smat-text3 hover:text-smat-red">✕</button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </CardBody>
          </Card>

          {/* Final Total */}
          <Card className="mb-5">
            <CardBody>
              <div className="flex justify-end gap-8">
                <div className="text-right">
                  <p className="text-[11px] text-smat-text3">ยอด QT</p>
                  <p className="font-mono font-bold">฿{Number(approvedQt.total_amount).toLocaleString()}</p>
                </div>
                {extraTotal > 0 && (
                  <div className="text-right">
                    <p className="text-[11px] text-smat-red">รายการนอก QT</p>
                    <p className="font-mono font-bold text-smat-red">+฿{extraTotal.toLocaleString()}</p>
                  </div>
                )}
                <div className="text-right">
                  <p className="text-[11px] text-smat-text3">VAT 7%</p>
                  <p className="font-mono font-bold">฿{vat.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-smat-text3">รวมทั้งสิ้น</p>
                  <p className="font-mono font-bold text-[18px] text-smat-text">฿{grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>
              {hasRedFlag && (
                <p className="text-right text-[11px] font-bold text-smat-red mt-1">🚩 Red Flag — ต้องผ่านการตรวจสอบจาก Payment team</p>
              )}
            </CardBody>
          </Card>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate(-1)}
              className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
              ยกเลิก
            </button>
            <button type="submit" disabled={createSummary.isPending}
              className="px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
              {createSummary.isPending ? 'กำลังบันทึก...' : '📋 สร้างใบสรุปยอด'}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
