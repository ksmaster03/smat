import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSubmitQuotation, useQuotations } from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { Badge } from '../../components/ui/Badge.js';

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
  const color = confidence > 80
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

export function JobSummaryForm() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const submit  = useSubmitQuotation();
  const analyze = useAnalyzeQuotation();

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      workOrderId: searchParams.get('woId') ?? '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems    = watch('items');
  const watchWoId     = watch('workOrderId');

  // Load existing QTs for this WO to check if approved QT exists
  const { data: existingQts = [] } = useQuotations(watchWoId || undefined);
  const hasApprovedQt = existingQts.some(q =>
    q.qt_type === 'quotation' && (q.status === 'approved' || q.status === 'partially_approved')
  );
  const hasPendingSummary = existingQts.some(q => q.qt_type === 'summary' && q.status === 'pending');

  const subtotal   = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const vat        = subtotal * 0.07;
  const grandTotal = subtotal + vat;

  const [aiFile,       setAiFile]       = useState<File | null>(null);
  const [aiWarnings,   setAiWarnings]   = useState<string[]>([]);
  const [aiSuccess,    setAiSuccess]    = useState<string>('');
  const [aiConfidence, setAiConfidence] = useState<number>(0);
  const [aiAnalyzed,   setAiAnalyzed]   = useState<boolean>(false);
  const [docFileUrl,   setDocFileUrl]   = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess(''); setAiWarnings([]); setAiConfidence(0); setAiAnalyzed(false); setDocFileUrl(null);
    setValue('aiConfidence', undefined);
  };

  const handleAnalyze = async () => {
    if (!aiFile) return;
    setAiWarnings([]); setAiSuccess('');
    try {
      const result = await analyze.mutateAsync(aiFile);
      setAiConfidence(result.confidence);
      setAiWarnings(result.warnings ?? []);
      setAiAnalyzed(true);
      if (result.fileUrl) setDocFileUrl(result.fileUrl);
      if (result.confidence === 0) return;
      if (result.items?.length > 0) {
        replace(result.items.map(item => ({ description: item.description, quantity: item.quantity, unitPrice: item.unitPrice })));
        setValue('aiConfidence', result.confidence);
        setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ`);
      }
    } catch {
      setAiAnalyzed(true);
      setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
    }
  };

  const onSubmit = (data: FormData) => {
    submit.mutate(
      {
        workOrderId:  data.workOrderId,
        aiConfidence: data.aiConfidence,
        documentUrl:  docFileUrl ?? undefined,
        qtType:       'summary',
        items: data.items.map((item, i) => ({
          description: item.description,
          quantity:    item.quantity,
          unitPrice:   item.unitPrice,
          aiExtracted: aiFile !== null && aiConfidence > 0,
          sortOrder:   i,
        })),
      },
      { onSuccess: () => navigate('/service') },
    );
  };

  const isAiLoading    = analyze.isPending;
  const currentConf    = watch('aiConfidence') ?? aiConfidence;
  const submitBlocked  = !!aiFile && !aiAnalyzed;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ส่งใบสรุปยอด</h1>
      <p className="text-[13px] text-smat-text2 mb-1">ใบเสนอราคาสรุปยอดจริงหลังซ่อมเสร็จ — Inspector จะอนุมัติอีกครั้ง</p>

      <div className="flex items-center gap-2 mb-5">
        <Badge variant="purple">ใบสรุปยอด</Badge>
        <span className="text-[11px] text-smat-text3">ต้องมี QT ที่อนุมัติแล้วก่อน จึงจะส่งใบสรุปยอดได้</span>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-5 mb-5">
          {/* WO Selection */}
          <Card>
            <CardHeader title="เลือก Work Order" />
            <CardBody>
              <div className="mb-3">
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
                <WoSearchBox
                  value={watch('workOrderId') ?? ''}
                  onChange={(id) => setValue('workOrderId', id, { shouldValidate: true })}
                  statusFilter="In Service"
                  placeholder="🔍  ค้นหา WO ที่กำลังซ่อม..."
                />
                {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
              </div>

              {/* QT Status Check */}
              {watchWoId && (
                <div className="mt-3">
                  {hasPendingSummary ? (
                    <div className="flex items-start gap-2 p-2.5 bg-yellow-50 border border-yellow-200 rounded-[8px] text-smat-orange text-[11px] font-semibold">
                      <span>⏳</span><span>มีใบสรุปยอดรออนุมัติอยู่แล้ว</span>
                    </div>
                  ) : hasApprovedQt ? (
                    <div className="flex items-start gap-2 p-2.5 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[11px] font-semibold">
                      <span>✓</span><span>มี QT ที่อนุมัติแล้ว — สามารถส่งใบสรุปยอดได้</span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 p-2.5 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[11px] font-semibold">
                      <span>✗</span><span>ยังไม่มี QT ที่อนุมัติสำหรับ WO นี้</span>
                    </div>
                  )}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Document Upload + AI */}
          <Card>
            <CardHeader title="อัปโหลดเอกสารสรุปยอด (ไม่บังคับ)" />
            <CardBody>
              <div
                className="border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-purple-400 hover:bg-purple-50 transition-all"
                onClick={() => !isAiLoading && document.getElementById('summary-file')?.click()}
              >
                {isAiLoading ? (
                  <div>
                    <p className="text-2xl mb-2 animate-pulse">🤖</p>
                    <p className="text-[13px] font-bold text-purple-600">AI กำลังวิเคราะห์เอกสาร...</p>
                  </div>
                ) : aiFile ? (
                  <div>
                    <p className="text-2xl mb-2">{aiAnalyzed && aiSuccess ? '✅' : '📄'}</p>
                    <p className="text-[12px] font-semibold text-smat-text">{aiFile.name}</p>
                    {aiAnalyzed && aiSuccess && <p className="text-[10px] text-smat-green mt-1">{aiSuccess}</p>}
                    {!aiAnalyzed && <p className="text-[10px] text-smat-text3 mt-1">คลิกที่นี่เพื่อเปลี่ยนไฟล์</p>}
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl mb-2">📋</p>
                    <p className="text-[13px] font-bold text-smat-text mb-1">คลิกเพื่ออัปโหลดใบสรุปยอด</p>
                    <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
                  </div>
                )}
                <input id="summary-file" type="file" className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFileChange} />
              </div>

              {aiFile && !aiAnalyzed && !isAiLoading && (
                <button type="button" onClick={handleAnalyze}
                  className="mt-3 w-full py-2 bg-purple-600 text-white rounded-[8px] text-[13px] font-bold hover:bg-purple-700 transition-all">
                  🤖 วิเคราะห์ด้วย AI
                </button>
              )}
              {currentConf > 0 && (
                <div className="mt-3"><ConfidenceBadge confidence={currentConf} /></div>
              )}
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
            title="รายการซ่อม / อะไหล่ (สรุปยอดจริง)"
            action={
              <button type="button" onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}
                className="text-[11px] font-bold text-purple-600 hover:underline">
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
                            className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-purple-400"
                            placeholder="รายการซ่อม / ชื่ออะไหล่" />
                          {errors.items?.[i]?.description && (
                            <p className="text-[10px] text-smat-red mt-0.5">{errors.items[i]?.description?.message}</p>
                          )}
                        </td>
                        <td className="px-4 py-2 w-24">
                          <input {...register(`items.${i}.quantity`)} type="number" step="0.1" min="0.1"
                            className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-purple-400" />
                        </td>
                        <td className="px-4 py-2 w-32">
                          <input {...register(`items.${i}.unitPrice`)} type="number" step="0.01" min="0"
                            className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-purple-400" />
                        </td>
                        <td className="px-4 py-2 font-mono text-[12px] font-semibold w-28">
                          ฿{(q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-2 w-10">
                          {fields.length > 1 && (
                            <button type="button" onClick={() => remove(i)} className="text-smat-text3 hover:text-smat-red text-[14px]">✕</button>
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
                <p className="font-mono font-bold text-[16px] text-purple-600">
                  ฿{grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
            ยกเลิก
          </button>
          {submitBlocked && (
            <p className="text-[11px] text-smat-orange font-semibold self-center">กรุณากด "วิเคราะห์ด้วย AI" ก่อนส่ง</p>
          )}
          <button type="submit"
            disabled={submit.isPending || submitBlocked || !watchWoId || !hasApprovedQt || hasPendingSummary}
            className="px-6 py-2.5 bg-purple-600 text-white rounded-[8px] text-[13px] font-bold hover:bg-purple-700 disabled:opacity-60 transition-all">
            {submit.isPending ? 'กำลังส่ง...' : '📋 ส่งใบสรุปยอด'}
          </button>
        </div>
      </form>
    </>
  );
}
