import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSubmitQuotation } from '../../hooks/useQuotations.js';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

const itemSchema = z.object({
  description: z.string().min(1, 'กรุณากรอกรายการ'),
  quantity:    z.coerce.number().positive('ต้องมากกว่า 0'),
  unitPrice:   z.coerce.number().nonnegative('ต้องไม่ติดลบ'),
});

const schema = z.object({
  workOrderId:  z.string().uuid('กรุณาเลือก WO'),
  aiConfidence: z.coerce.number().min(0).max(100).optional(),
  items:        z.array(itemSchema).min(1, 'ต้องมีอย่างน้อย 1 รายการ'),
});

type FormData = z.infer<typeof schema>;

function ConfidenceBadge({ confidence }: { confidence: number }) {
  if (confidence <= 0) return null;
  const color =
    confidence > 80
      ? 'bg-green-100 text-green-700 border-green-300'
      : confidence >= 60
      ? 'bg-yellow-100 text-yellow-700 border-yellow-300'
      : 'bg-red-100 text-red-700 border-red-300';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border ${color}`}>
      AI Confidence: {confidence}%
    </span>
  );
}

export function SubmitQtForm() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const submit = useSubmitQuotation();
  const analyze = useAnalyzeQuotation();
  const { data: woData } = useWorkOrders({ status: 'Scheduled', limit: 50 });
  const woList = woData?.items ?? [];

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      workOrderId: searchParams.get('woId') ?? '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');

  const subtotal  = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const vat       = subtotal * 0.07;
  const grandTotal = subtotal + vat;

  const [aiFile,       setAiFile]       = useState<File | null>(null);
  const [aiWarnings,   setAiWarnings]   = useState<string[]>([]);
  const [aiSuccess,    setAiSuccess]    = useState<string>('');
  const [aiConfidence, setAiConfidence] = useState<number>(0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess('');
    setAiWarnings([]);
    setAiConfidence(0);

    if (!file) return;

    try {
      const result = await analyze.mutateAsync(file);

      setAiConfidence(result.confidence);
      setAiWarnings(result.warnings ?? []);

      if (result.confidence === 0) {
        // Mock / API key not set
        setAiSuccess('');
        return;
      }

      if (result.items && result.items.length > 0) {
        replace(
          result.items.map((item) => ({
            description: item.description,
            quantity:    item.quantity,
            unitPrice:   item.unitPrice,
          }))
        );
        setValue('aiConfidence', result.confidence);
        setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ`);
      }
    } catch {
      setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
    }
  };

  const onSubmit = (data: FormData) => {
    submit.mutate(
      {
        workOrderId:  data.workOrderId,
        aiConfidence: data.aiConfidence,
        items: data.items.map((item, i) => ({
          description: item.description,
          quantity:    item.quantity,
          unitPrice:   item.unitPrice,
          aiExtracted: aiFile !== null && aiConfidence > 0,
          sortOrder:   i,
        })),
      },
      { onSuccess: () => navigate('/service') }
    );
  };

  const isAiLoading = analyze.isPending;
  const currentConfidence = watch('aiConfidence') ?? aiConfidence;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ส่งใบเสนอราคา (QT)</h1>
      <p className="text-[13px] text-smat-text2 mb-5">กรอกรายการซ่อมและราคา แล้วส่งให้ Inspector ตรวจสอบ</p>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-5 mb-5">
          {/* WO Selection */}
          <Card>
            <CardHeader title="เลือก Work Order" />
            <CardBody>
              <div className="mb-4">
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
                <select
                  {...register('workOrderId')}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] bg-white outline-none focus:border-smat-green"
                >
                  <option value="">— เลือก WO —</option>
                  {woList.map(wo => (
                    <option key={wo.id} value={wo.id}>
                      {wo.wo_number} · {wo.plate} · {wo.vehicle_brand} {wo.vehicle_model}
                    </option>
                  ))}
                </select>
                {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
              </div>
            </CardBody>
          </Card>

          {/* Document Upload + AI */}
          <Card>
            <CardHeader title="อัปโหลดเอกสาร (ไม่บังคับ)" />
            <CardBody>
              <div
                className="border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-green hover:bg-smat-green-lt transition-all"
                onClick={() => document.getElementById('qt-file')?.click()}
              >
                {isAiLoading ? (
                  <div>
                    <p className="text-2xl mb-2 animate-pulse">🤖</p>
                    <p className="text-[13px] font-bold text-smat-green">AI กำลังวิเคราะห์เอกสาร...</p>
                  </div>
                ) : aiFile ? (
                  <div>
                    <p className="text-2xl mb-2">{aiSuccess ? '✅' : '📄'}</p>
                    <p className="text-[12px] font-semibold text-smat-text">{aiFile.name}</p>
                    {aiSuccess && (
                      <p className="text-[10px] text-smat-green mt-1">{aiSuccess}</p>
                    )}
                    {aiConfidence === 0 && aiFile && !isAiLoading && (
                      <p className="text-[10px] text-smat-text3 mt-1">AI ไม่พร้อมใช้งาน — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl mb-2">📄</p>
                    <p className="text-[13px] font-bold text-smat-text mb-1">คลิกเพื่ออัปโหลด</p>
                    <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
                  </div>
                )}
                <input
                  id="qt-file"
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileChange}
                />
              </div>

              {/* Confidence badge */}
              {currentConfidence > 0 && (
                <div className="mt-3 flex items-center gap-2">
                  <ConfidenceBadge confidence={currentConfidence} />
                </div>
              )}

              {/* Warnings */}
              {aiWarnings.length > 0 && (
                <div className="mt-3 space-y-1">
                  {aiWarnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[11px] text-smat-orange font-semibold">
                      <span>⚠️</span><span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Line Items */}
        <Card className="mb-5">
          <CardHeader
            title="รายการซ่อม / อะไหล่"
            action={
              <button type="button" onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}
                className="text-[11px] font-bold text-smat-green hover:underline">
                + เพิ่มรายการ
              </button>
            }
          />
          <CardBody className="p-0">
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[480px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['รายการ','จำนวน','ราคา/หน่วย','รวม',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {fields.map((field, i) => {
                  const q = Number(watchItems[i]?.quantity) || 0;
                  const p = Number(watchItems[i]?.unitPrice) || 0;
                  return (
                    <tr key={field.id} className="border-b border-smat-border last:border-0">
                      <td className="px-4 py-2">
                        <input {...register(`items.${i}.description`)}
                          className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green"
                          placeholder="รายการซ่อม / ชื่ออะไหล่" />
                        {errors.items?.[i]?.description && (
                          <p className="text-[10px] text-smat-red mt-0.5">{errors.items[i]?.description?.message}</p>
                        )}
                      </td>
                      <td className="px-4 py-2 w-24">
                        <input {...register(`items.${i}.quantity`)} type="number" step="0.1" min="0.1"
                          className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" />
                      </td>
                      <td className="px-4 py-2 w-32">
                        <input {...register(`items.${i}.unitPrice`)} type="number" step="0.01" min="0"
                          className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" />
                      </td>
                      <td className="px-4 py-2 font-mono text-[12px] font-semibold w-28">
                        ฿{(q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2 w-10">
                        {fields.length > 1 && (
                          <button type="button" onClick={() => remove(i)}
                            className="text-smat-text3 hover:text-smat-red text-[14px]">✕</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end gap-6 px-4 py-4 border-t border-smat-border bg-smat-bg">
              <div className="text-right">
                <p className="text-[11px] text-smat-text3">ก่อน VAT</p>
                <p className="font-mono font-bold text-[14px]">฿{subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-smat-text3">VAT 7%</p>
                <p className="font-mono font-bold text-[14px]">฿{vat.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-smat-text3">รวมทั้งสิ้น</p>
                <p className={`font-mono font-bold text-[16px] ${grandTotal > 5000 ? 'text-smat-orange' : 'text-smat-green'}`}>
                  ฿{grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        {grandTotal > 5000 && (
          <div className="flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold mb-4">
            <span>⚠️</span>
            <span>ยอดเกิน ฿5,000 — Inspector จะตรวจสอบ Master Price ก่อนอนุมัติ</span>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
            ยกเลิก
          </button>
          <button type="submit" disabled={submit.isPending}
            className="px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
            {submit.isPending ? 'กำลังส่ง...' : '📤 ส่งใบเสนอราคา'}
          </button>
        </div>
      </form>
    </>
  );
}
