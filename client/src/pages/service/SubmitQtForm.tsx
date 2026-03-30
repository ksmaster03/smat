import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSubmitQuotation, useSubmitUrgentQuotation } from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { useJobTypes } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';

const itemSchema = z.object({
  description: z.string().min(1, 'กรุณากรอกรายการ'),
  quantity:    z.coerce.number().positive('ต้องมากกว่า 0'),
  unitPrice:   z.coerce.number().nonnegative('ต้องไม่ติดลบ'),
});

const normalSchema = z.object({
  workOrderId:  z.string().uuid('กรุณาเลือก WO'),
  aiConfidence: z.coerce.number().min(0).max(100).optional(),
  items:        z.array(itemSchema).min(1, 'ต้องมีอย่างน้อย 1 รายการ'),
});

const urgentSchema = z.object({
  plate:        z.string().min(1, 'กรุณากรอกทะเบียน'),
  jobTypeId:    z.string().uuid('กรุณาเลือกประเภทงาน'),
  aiConfidence: z.coerce.number().min(0).max(100).optional(),
  items:        z.array(itemSchema).min(1, 'ต้องมีอย่างน้อย 1 รายการ'),
});

type NormalForm = z.infer<typeof normalSchema>;
type UrgentForm = z.infer<typeof urgentSchema>;

const CATEGORY_LABELS: Record<string, string> = {
  General: 'ทั่วไป', Emergency: 'ฉุกเฉิน', Periodic: 'ตามระยะ', Claim: 'เคลม',
};
const CATEGORY_ICON: Record<string, string> = {
  General: '🔧', Emergency: '🚨', Periodic: '🔄', Claim: '📋',
};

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

function ItemsTable({
  fields, watchItems, errors, register, append, remove, accentColor,
}: {
  fields: { id: string }[];
  watchItems: { quantity?: number; unitPrice?: number }[];
  errors: Record<string, unknown>;
  register: (name: string) => Record<string, unknown>;
  append: (v: { description: string; quantity: number; unitPrice: number }) => void;
  remove: (i: number) => void;
  accentColor: string;
}) {
  const subtotal   = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const vat        = subtotal * 0.07;
  const grandTotal = subtotal + vat;
  const errItems   = (errors as { items?: Record<number, { description?: { message?: string } }> }).items;

  return (
    <Card className="mb-5">
      <CardHeader
        title="รายการซ่อม / อะไหล่"
        action={
          <button type="button" onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}
            className={`text-[11px] font-bold ${accentColor} hover:underline`}>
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
                      <input {...(register(`items.${i}.description`) as Record<string, unknown>)}
                        className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green"
                        placeholder="รายการซ่อม / ชื่ออะไหล่" />
                      {errItems?.[i]?.description && (
                        <p className="text-[10px] text-smat-red mt-0.5">{errItems[i]?.description?.message}</p>
                      )}
                    </td>
                    <td className="px-4 py-2 w-24">
                      <input {...(register(`items.${i}.quantity`) as Record<string, unknown>)} type="number" step="0.1" min="0.1"
                        className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" />
                    </td>
                    <td className="px-4 py-2 w-32">
                      <input {...(register(`items.${i}.unitPrice`) as Record<string, unknown>)} type="number" step="0.01" min="0"
                        className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" />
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
  );
}

function AiUploadCard({
  aiFile, aiAnalyzed, aiSuccess, aiWarnings, aiConfidence, isAiLoading,
  currentConfidence, onFileChange, onAnalyze,
}: {
  aiFile: File | null; aiAnalyzed: boolean; aiSuccess: string;
  aiWarnings: string[]; aiConfidence: number; isAiLoading: boolean;
  currentConfidence: number;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: () => void;
}) {
  return (
    <Card>
      <CardHeader title="อัปโหลดเอกสาร (ไม่บังคับ)" />
      <CardBody>
        <div className="border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-green hover:bg-smat-green-lt transition-all"
          onClick={() => !isAiLoading && document.getElementById('qt-file')?.click()}>
          {isAiLoading ? (
            <div><p className="text-2xl mb-2 animate-pulse">🤖</p><p className="text-[13px] font-bold text-smat-green">AI กำลังวิเคราะห์เอกสาร...</p></div>
          ) : aiFile ? (
            <div>
              <p className="text-2xl mb-2">{aiAnalyzed && aiSuccess ? '✅' : '📄'}</p>
              <p className="text-[12px] font-semibold text-smat-text">{aiFile.name}</p>
              {aiAnalyzed && aiSuccess && <p className="text-[10px] text-smat-green mt-1">{aiSuccess}</p>}
              {!aiAnalyzed && <p className="text-[10px] text-smat-text3 mt-1">คลิกที่นี่เพื่อเปลี่ยนไฟล์</p>}
            </div>
          ) : (
            <div>
              <p className="text-3xl mb-2">📄</p>
              <p className="text-[13px] font-bold text-smat-text mb-1">คลิกเพื่ออัปโหลด</p>
              <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
            </div>
          )}
          <input id="qt-file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={onFileChange} />
        </div>
        {aiFile && !aiAnalyzed && !isAiLoading && (
          <button type="button" onClick={onAnalyze}
            className="mt-3 w-full py-2 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 transition-all">
            🤖 วิเคราะห์ด้วย AI
          </button>
        )}
        {currentConfidence > 0 && <div className="mt-3"><ConfidenceBadge confidence={currentConfidence} /></div>}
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
  );
}

function useAiState(setValue: (key: string, val: unknown) => void) {
  const [aiFile,       setAiFile]       = useState<File | null>(null);
  const [aiWarnings,   setAiWarnings]   = useState<string[]>([]);
  const [aiSuccess,    setAiSuccess]    = useState('');
  const [aiConfidence, setAiConfidence] = useState(0);
  const [aiAnalyzed,   setAiAnalyzed]   = useState(false);
  const [docFileUrl,   setDocFileUrl]   = useState<string | null>(null);
  const analyze = useAnalyzeQuotation();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess(''); setAiWarnings([]); setAiConfidence(0); setAiAnalyzed(false); setDocFileUrl(null);
    setValue('aiConfidence', undefined);
  };

  const handleAnalyze = async (replace: (items: { description: string; quantity: number; unitPrice: number }[]) => void) => {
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

  return { aiFile, aiWarnings, aiSuccess, aiConfidence, aiAnalyzed, docFileUrl,
    isAiLoading: analyze.isPending, handleFileChange, handleAnalyze };
}

// ── Normal Form (with WO) ──────────────────────────────────────────────────────
function NormalQtForm({ defaultWoId }: { defaultWoId: string }) {
  const navigate = useNavigate();
  const submit   = useSubmitQuotation();

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<NormalForm>({
    resolver: zodResolver(normalSchema),
    defaultValues: { workOrderId: defaultWoId, items: [{ description: '', quantity: 1, unitPrice: 0 }] },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');

  const ai = useAiState((k, v) => setValue(k as keyof NormalForm, v as never));
  const submitBlocked  = !!ai.aiFile && !ai.aiAnalyzed;
  const currentConf    = watch('aiConfidence') ?? ai.aiConfidence;

  const onSubmit = (data: NormalForm) => {
    submit.mutate(
      { workOrderId: data.workOrderId, aiConfidence: data.aiConfidence,
        documentUrl: ai.docFileUrl ?? undefined, qtType: 'quotation',
        items: data.items.map((item, i) => ({
          description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
          aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
        })),
      },
      {
        onSuccess: () => navigate('/service'),
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          alert(msg ?? 'ส่งไม่สำเร็จ กรุณาลองใหม่');
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid grid-cols-2 gap-5 mb-5">
        <Card>
          <CardHeader title="เลือก Work Order" />
          <CardBody>
            <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
            <WoSearchBox
              value={watch('workOrderId') ?? ''}
              onChange={(id) => setValue('workOrderId', id, { shouldValidate: true })}
              statusFilter="Scheduled"
              placeholder="🔍  ค้นหา WO, ทะเบียน, ลูกค้า..."
            />
            {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
          </CardBody>
        </Card>
        <AiUploadCard
          aiFile={ai.aiFile} aiAnalyzed={ai.aiAnalyzed} aiSuccess={ai.aiSuccess}
          aiWarnings={ai.aiWarnings} aiConfidence={ai.aiConfidence}
          isAiLoading={ai.isAiLoading} currentConfidence={currentConf}
          onFileChange={ai.handleFileChange}
          onAnalyze={() => ai.handleAnalyze(replace)}
        />
      </div>

      <ItemsTable fields={fields} watchItems={watchItems} errors={errors}
        register={register as (name: string) => Record<string, unknown>}
        append={append} remove={remove} accentColor="text-smat-green" />

      <div className="flex justify-end gap-3">
        <button type="button" onClick={() => navigate(-1)}
          className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
          ยกเลิก
        </button>
        {submitBlocked && <p className="text-[11px] text-smat-orange font-semibold self-center">กรุณากด "วิเคราะห์ด้วย AI" ก่อนส่ง</p>}
        <button type="submit" disabled={submit.isPending || submitBlocked}
          className="px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
          {submit.isPending ? 'กำลังส่ง...' : '📤 ส่งใบเสนอราคา'}
        </button>
      </div>
    </form>
  );
}

// ── Urgent Form (no WO) ────────────────────────────────────────────────────────
function UrgentQtForm() {
  const navigate  = useNavigate();
  const submit    = useSubmitUrgentQuotation();
  const { data: jobTypes = [] } = useJobTypes();

  const grouped = jobTypes.reduce<Record<string, typeof jobTypes>>((acc, jt) => {
    (acc[jt.category] ??= []).push(jt);
    return acc;
  }, {});

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<UrgentForm>({
    resolver: zodResolver(urgentSchema),
    defaultValues: { plate: '', jobTypeId: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems    = watch('items');
  const watchJobType  = watch('jobTypeId');
  const selectedJt    = jobTypes.find(jt => jt.id === watchJobType);

  const ai = useAiState((k, v) => setValue(k as keyof UrgentForm, v as never));
  const submitBlocked  = !!ai.aiFile && !ai.aiAnalyzed;
  const currentConf    = watch('aiConfidence') ?? ai.aiConfidence;

  const onSubmit = (data: UrgentForm) => {
    submit.mutate(
      { plate: data.plate.toUpperCase(), jobTypeId: data.jobTypeId,
        aiConfidence: data.aiConfidence, documentUrl: ai.docFileUrl ?? undefined,
        items: data.items.map((item, i) => ({
          description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
          aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
        })),
      },
      {
        onSuccess: () => navigate('/service'),
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          console.error('[UrgentQT] submit error:', err);
          alert(`ส่งไม่สำเร็จ: ${msg ?? 'เกิดข้อผิดพลาด กรุณาลองใหม่'}`);
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-[8px] flex items-start gap-2 text-smat-red text-[12px] font-semibold">
        <span>🚨</span>
        <span>โหมดเร่งด่วน — WO จะถูกสร้างอัตโนมัติ และรอ CS ยืนยันข้อมูลรถในภายหลัง</span>
      </div>

      <div className="grid grid-cols-2 gap-5 mb-5">
        {/* Plate + Job Type */}
        <Card>
          <CardHeader title="ข้อมูลเร่งด่วน" />
          <CardBody>
            <div className="mb-4">
              <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">ทะเบียนรถ *</label>
              <input
                {...register('plate', {
                  onChange: e => setValue('plate', e.target.value.toUpperCase(), { shouldValidate: true }),
                })}
                placeholder="เช่น กข 1234"
                className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] font-mono outline-none focus:border-smat-red uppercase"
              />
              {errors.plate && <p className="text-[11px] text-smat-red mt-1">{errors.plate.message}</p>}
            </div>
            <div>
              <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">ประเภทงาน *</label>
              <select {...register('jobTypeId')}
                className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] bg-white outline-none focus:border-smat-red">
                <option value="">— เลือกประเภทงาน —</option>
                {Object.entries(grouped).map(([cat, items]) => (
                  <optgroup key={cat} label={`${CATEGORY_ICON[cat] ?? ''} ${CATEGORY_LABELS[cat] ?? cat}`}>
                    {items.map(jt => (
                      <option key={jt.id} value={jt.id}>{jt.name_th}{jt.avg_amount ? ` (เฉลี่ย ฿${Number(jt.avg_amount).toLocaleString()})` : ''}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {errors.jobTypeId && <p className="text-[11px] text-smat-red mt-1">{errors.jobTypeId.message}</p>}
              {selectedJt && (
                <div className="mt-2 px-3 py-2 bg-smat-bg rounded-[6px] border border-smat-border">
                  <p className="text-[11px] font-semibold text-smat-text">{CATEGORY_ICON[selectedJt.category]} {selectedJt.name_th}</p>
                  {selectedJt.symptoms && <p className="text-[10px] text-smat-text3 mt-0.5">{selectedJt.symptoms}</p>}
                  {selectedJt.category === 'Emergency' && (
                    <p className="text-[10px] font-bold text-smat-red mt-1">🚨 งานฉุกเฉิน — Inspector จะตรวจสอบด่วน</p>
                  )}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        <AiUploadCard
          aiFile={ai.aiFile} aiAnalyzed={ai.aiAnalyzed} aiSuccess={ai.aiSuccess}
          aiWarnings={ai.aiWarnings} aiConfidence={ai.aiConfidence}
          isAiLoading={ai.isAiLoading} currentConfidence={currentConf}
          onFileChange={ai.handleFileChange}
          onAnalyze={() => ai.handleAnalyze(replace)}
        />
      </div>

      <ItemsTable fields={fields} watchItems={watchItems} errors={errors}
        register={register as (name: string) => Record<string, unknown>}
        append={append} remove={remove} accentColor="text-smat-red" />

      {/* Validation error summary */}
      {Object.keys(errors).length > 0 && (
        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-[8px] text-[11px] text-smat-red font-semibold space-y-0.5">
          {errors.plate     && <p>• {errors.plate.message}</p>}
          {errors.jobTypeId && <p>• {errors.jobTypeId.message}</p>}
          {errors.items     && <p>• ตรวจสอบรายการซ่อม/อะไหล่</p>}
        </div>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={() => navigate(-1)}
          className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
          ยกเลิก
        </button>
        {submitBlocked && <p className="text-[11px] text-smat-orange font-semibold self-center">กรุณากด "วิเคราะห์ด้วย AI" ก่อนส่ง</p>}
        <button type="submit" disabled={submit.isPending || submitBlocked}
          className="px-6 py-2.5 bg-smat-red text-white rounded-[8px] text-[13px] font-bold hover:bg-red-700 disabled:opacity-60 transition-all">
          {submit.isPending ? 'กำลังส่ง...' : '🚨 ส่ง QT เร่งด่วน'}
        </button>
      </div>
    </form>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function SubmitQtForm() {
  const [searchParams] = useSearchParams();
  const [isUrgent, setIsUrgent] = useState(false);
  const defaultWoId = searchParams.get('woId') ?? '';

  return (
    <>
      <div className="flex items-start justify-between mb-1 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text">ส่งใบเสนอราคา (QT)</h1>
          <p className="text-[13px] text-smat-text2">
            {isUrgent ? 'โหมดเร่งด่วน — ส่ง QT โดยไม่ต้องมี WO ล่วงหน้า' : 'กรอกรายการซ่อมและราคา แล้วส่งให้ Inspector ตรวจสอบ'}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center rounded-[8px] border border-smat-border2 overflow-hidden flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsUrgent(false)}
            className={`px-4 py-2 text-[12px] font-bold transition-all ${
              !isUrgent ? 'bg-smat-green text-white' : 'text-smat-text2 hover:bg-smat-bg'
            }`}
          >
            📋 ปกติ (มี WO)
          </button>
          <button
            type="button"
            onClick={() => setIsUrgent(true)}
            className={`px-4 py-2 text-[12px] font-bold transition-all ${
              isUrgent ? 'bg-smat-red text-white' : 'text-smat-text2 hover:bg-smat-bg'
            }`}
          >
            🚨 เร่งด่วน (ไม่มี WO)
          </button>
        </div>
      </div>

      <div className="mb-5" />

      {isUrgent ? <UrgentQtForm /> : <NormalQtForm defaultWoId={defaultWoId} />}
    </>
  );
}
