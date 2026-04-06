import { useState, useEffect, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  useMyQtDrafts, useSaveQtDraft, useSubmitQtDraft, useDeleteQtDraft,
  useSaveUrgentQtDraft, useQuotationDetail, type QtDraftItem,
} from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { useJobTypes } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { DraftBanner } from '../../components/shared/DraftBanner.js';
import { DocPreviewModal } from '../../components/shared/DocPreviewModal.js';
import type { WoListItem } from '../../hooks/useWorkOrders.js';
import { toast } from '../../stores/toast.js';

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
// Material icon names for categories
const CATEGORY_MAT_ICON: Record<string, string> = {
  General: 'build', Emergency: 'emergency', Periodic: 'autorenew', Claim: 'description',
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

type AiHighlight = 'none' | 'extracted' | 'mismatch';

function ItemsTable({
  fields, watchItems, errors, register, append, remove, accentColor, aiHighlight = 'none',
}: {
  fields: { id: string }[];
  watchItems: { quantity?: number; unitPrice?: number }[];
  errors: Record<string, unknown>;
  register: (name: string) => Record<string, unknown>;
  append: (v: { description: string; quantity: number; unitPrice: number }) => void;
  remove: (i: number) => void;
  accentColor: string;
  aiHighlight?: AiHighlight;
}) {
  const subtotal   = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const vat        = subtotal * 0.07;
  const grandTotal = subtotal + vat;
  const errItems   = (errors as { items?: Record<number, { description?: { message?: string } }> }).items;

  const inputCls =
    aiHighlight === 'mismatch'  ? 'border-amber-400 bg-amber-50 focus:border-amber-500' :
    aiHighlight === 'extracted' ? 'border-yellow-300 bg-yellow-50 focus:border-yellow-400' :
    'border-smat-border2 focus:border-smat-green';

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
        {/* AI highlight legend */}
        {aiHighlight !== 'none' && (
          <div className={`flex items-center gap-2 px-4 py-2 border-b text-[11px] font-semibold ${
            aiHighlight === 'mismatch'
              ? 'bg-amber-50 border-amber-200 text-amber-700'
              : 'bg-yellow-50 border-yellow-200 text-yellow-700'
          }`}>
            <Icon name={aiHighlight === 'mismatch' ? 'warning' : 'auto_fix_high'} size={14} fill={1} />
            {aiHighlight === 'mismatch'
              ? 'AI ดึงข้อมูลแต่ยอดรวมไม่ตรงกับเอกสาร — กรุณาตรวจสอบทุกช่อง'
              : 'AI เติมข้อมูลให้อัตโนมัติ — กรุณาตรวจสอบก่อนส่ง'}
          </div>
        )}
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
                  <tr key={field.id} className={`border-b border-smat-border last:border-0 ${aiHighlight !== 'none' ? 'bg-yellow-50/30' : ''}`}>
                    <td className="px-4 py-2">
                      <input {...(register(`items.${i}.description`) as Record<string, unknown>)}
                        className={`w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none transition-colors ${inputCls}`}
                        placeholder="รายการซ่อม / ชื่ออะไหล่" />
                      {errItems?.[i]?.description && (
                        <p className="text-[10px] text-smat-red mt-0.5">{errItems[i]?.description?.message}</p>
                      )}
                    </td>
                    <td className="px-4 py-2 w-24">
                      <input {...(register(`items.${i}.quantity`) as Record<string, unknown>)} type="number" step="0.1" min="0.1"
                        className={`w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}`} />
                    </td>
                    <td className="px-4 py-2 w-32">
                      <input {...(register(`items.${i}.unitPrice`) as Record<string, unknown>)} type="number" step="0.01" min="0"
                        className={`w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}`} />
                    </td>
                    <td className="px-4 py-2 font-mono text-[12px] font-semibold w-28">
                      ฿{(q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-2 w-10">
                      {fields.length > 1 && (
                        <button type="button" onClick={() => remove(i)}
                          className="w-6 h-6 flex items-center justify-center rounded text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all">
                          <Icon name="close" size={14} />
                        </button>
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
  aiFile, aiAnalyzed, aiSuccess, aiWarnings, isAiLoading,
  currentConfidence, onFileChange, onAnalyze,
}: {
  aiFile: File | null; aiAnalyzed: boolean; aiSuccess: string;
  aiWarnings: string[]; isAiLoading: boolean;
  currentConfidence: number;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: () => void;
}) {
  const hasFailure = aiAnalyzed && currentConfidence === 0;
  return (
    <Card>
      <CardHeader title="อัปโหลดเอกสาร (ไม่บังคับ)" />
      <CardBody>
        <div className="border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-green hover:bg-smat-green-lt transition-all"
          onClick={() => !isAiLoading && document.getElementById('qt-file')?.click()}>
          {isAiLoading ? (
            <div className="flex flex-col items-center gap-2">
              <Icon name="smart_toy" size={32} fill={1} className="text-smat-green animate-pulse" />
              <p className="text-[13px] font-bold text-smat-green">AI กำลังวิเคราะห์เอกสาร...</p>
            </div>
          ) : aiFile ? (
            <div className="flex flex-col items-center gap-1">
              <Icon name={aiAnalyzed && aiSuccess ? 'check_circle' : 'description'} size={32} fill={1}
                className={aiAnalyzed && aiSuccess ? 'text-smat-green' : 'text-smat-text3'} />
              <p className="text-[12px] font-semibold text-smat-text">{aiFile.name}</p>
              {aiAnalyzed && aiSuccess && <p className="text-[10px] text-smat-green mt-1">{aiSuccess}</p>}
              {!aiAnalyzed && <p className="text-[10px] text-smat-text3 mt-1">คลิกที่นี่เพื่อเปลี่ยนไฟล์</p>}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Icon name="upload_file" size={32} fill={0} className="text-smat-text3" />
              <p className="text-[13px] font-bold text-smat-text">คลิกเพื่ออัปโหลด</p>
              <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
            </div>
          )}
          <input id="qt-file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={onFileChange} />
        </div>

        {/* Analyze button — shown before analysis */}
        {aiFile && !aiAnalyzed && !isAiLoading && (
          <button type="button" onClick={onAnalyze}
            className="mt-3 w-full py-2 flex items-center justify-center gap-2 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 transition-all">
            <Icon name="smart_toy" size={16} fill={1} />
            วิเคราะห์ด้วย AI
          </button>
        )}

        {/* Retry button — shown after failure */}
        {hasFailure && (
          <button type="button" onClick={onAnalyze}
            className="mt-3 w-full py-2 flex items-center justify-center gap-2 border border-smat-orange text-smat-orange rounded-[8px] text-[13px] font-bold hover:bg-smat-orange-lt transition-all">
            <Icon name="refresh" size={16} />
            ลองวิเคราะห์ใหม่
          </button>
        )}

        {currentConfidence > 0 && <div className="mt-3"><ConfidenceBadge confidence={currentConfidence} /></div>}
        {aiWarnings.length > 0 && (
          <div className="mt-3 space-y-1">
            {aiWarnings.map((w, i) => (
              <div key={i} className="flex items-start gap-1.5 p-2 bg-yellow-50 border border-yellow-200 rounded-[6px] text-[11px] text-smat-orange font-semibold">
                <Icon name="warning" size={14} fill={1} className="flex-shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function useAiState(setValue: (key: string, val: unknown) => void) {
  const [aiFile,        setAiFile]        = useState<File | null>(null);
  const [aiWarnings,    setAiWarnings]    = useState<string[]>([]);
  const [aiSuccess,     setAiSuccess]     = useState('');
  const [aiConfidence,  setAiConfidence]  = useState(0);
  const [aiAnalyzed,    setAiAnalyzed]    = useState(false);
  const [docFileUrl,    setDocFileUrl]    = useState<string | null>(null);
  const [totalMatches,  setTotalMatches]  = useState<boolean | null>(null);
  const analyze = useAnalyzeQuotation();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess(''); setAiWarnings([]); setAiConfidence(0);
    setAiAnalyzed(false); setDocFileUrl(null); setTotalMatches(null);
    setValue('aiConfidence', undefined);
  };

  const handleAnalyze = async (replace: (items: { description: string; quantity: number; unitPrice: number }[]) => void) => {
    if (!aiFile) return;
    setAiWarnings([]); setAiSuccess('');
    try {
      const result = await analyze.mutateAsync(aiFile);
      setAiConfidence(result.confidence);
      setAiAnalyzed(true);
      setTotalMatches(result.totalMatches ?? null);
      if (result.fileUrl) setDocFileUrl(result.fileUrl);
      if (result.confidence === 0) {
        setAiWarnings(result.warnings ?? []);
        return;
      }
      if (result.items?.length > 0) {
        replace(result.items.map(item => ({ description: item.description, quantity: item.quantity, unitPrice: item.unitPrice })));
        setValue('aiConfidence', result.confidence);
        const verifyLine = result.totalMatches === true
          ? `ยอดรวม ฿${(result.grandTotal ?? result.calculatedTotal).toLocaleString()} ตรงกับเอกสาร`
          : result.totalMatches === false
            ? `ยอดรวมไม่ตรง (เอกสาร ฿${result.grandTotal?.toLocaleString()} / คำนวณ ฿${result.calculatedTotal.toLocaleString()})`
            : `ยอดรวมจากรายการ ฿${result.calculatedTotal.toLocaleString()}`;
        setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ — ${verifyLine}`);
        setAiWarnings(result.warnings ?? []);
      }
    } catch {
      setAiAnalyzed(true);
      setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
    }
  };

  // Derive highlight level for ItemsTable
  const aiHighlight: AiHighlight =
    !aiAnalyzed || aiConfidence === 0 ? 'none' :
    totalMatches === false            ? 'mismatch' :
                                        'extracted';

  return { aiFile, aiWarnings, aiSuccess, aiConfidence, aiAnalyzed, docFileUrl, setDocFileUrl,
    totalMatches, aiHighlight, isAiLoading: analyze.isPending, handleFileChange, handleAnalyze };
}

// ── Normal Form (with WO) ──────────────────────────────────────────────────────
function NormalQtForm({ defaultWoId }: { defaultWoId: string }) {
  const navigate      = useNavigate();
  const saveDraftMut  = useSaveQtDraft();
  const submitDraftMut = useSubmitQtDraft();
  const deleteDraftMut = useDeleteQtDraft();
  const { data: allDrafts = [] } = useMyQtDrafts();
  const qtDrafts = allDrafts.filter(d => d.qt_type === 'quotation');

  const [draftId,     setDraftId]     = useState<string | null>(null);
  const [qtNumber,    setQtNumber]    = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedWo,  setSelectedWo]  = useState<WoListItem | null>(null);
  const [openDraftId, setOpenDraftId] = useState<string | null>(null);

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<NormalForm>({
    resolver: zodResolver(normalSchema),
    defaultValues: { workOrderId: defaultWoId, items: [{ description: '', quantity: 1, unitPrice: 0 }] },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');

  const ai = useAiState((k, v) => setValue(k as keyof NormalForm, v as never));
  const submitBlocked = !!ai.aiFile && !ai.aiAnalyzed;
  const currentConf   = watch('aiConfidence') ?? ai.aiConfidence;

  // Load draft detail when opening from DraftBanner
  const { data: draftDetail } = useQuotationDetail(openDraftId ?? undefined);
  const populatedRef = useRef<string | null>(null);
  useEffect(() => {
    if (draftDetail && draftDetail.id !== populatedRef.current && (draftDetail.status as string) === 'draft') {
      populatedRef.current = draftDetail.id;
      setValue('workOrderId', draftDetail.wo_id, { shouldValidate: true });
      if (draftDetail.items?.length > 0) {
        replace(draftDetail.items.map(i => ({
          description: i.description,
          quantity:    Number(i.quantity),
          unitPrice:   Number(i.unit_price),
        })));
      }
      if (draftDetail.document_url) ai.setDocFileUrl(draftDetail.document_url);
    }
  }, [draftDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenDraft = (d: { id: string }) => {
    const draft = qtDrafts.find(x => x.id === d.id);
    if (!draft) return;
    setDraftId(draft.id);
    setQtNumber(draft.qt_number);
    setOpenDraftId(draft.id);
  };

  const buildPayload = (data: NormalForm) => ({
    workOrderId:  data.workOrderId,
    aiConfidence: data.aiConfidence,
    documentUrl:  ai.docFileUrl ?? undefined,
    qtType:       'quotation' as const,
    items: data.items.map((item, i) => ({
      description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
      aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
    })),
  });

  const handleSaveDraft = handleSubmit(async (data) => {
    const result = await saveDraftMut.mutateAsync(buildPayload(data));
    setDraftId(result.id);
    setQtNumber(result.qtNumber);
    toast.success('บันทึก Draft แล้ว');
  });

  const handlePreview = handleSubmit(async (data) => {
    const result = await saveDraftMut.mutateAsync(buildPayload(data));
    setDraftId(result.id);
    setQtNumber(result.qtNumber);
    setShowPreview(true);
  });

  const handleConfirmSubmit = async () => {
    if (!draftId) return;
    await submitDraftMut.mutateAsync(draftId);
    toast.success('ส่งใบเสนอราคาสำเร็จ');
    navigate('/service');
  };

  // Keyboard shortcut: Ctrl+S → save draft
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSaveDraft();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Compute preview data
  const previewItems = watchItems.map(i => ({
    description: i.description,
    quantity:    Number(i.quantity) || 0,
    unitPrice:   Number(i.unitPrice) || 0,
    lineTotal:   (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
  }));
  const subtotal   = previewItems.reduce((s, i) => s + i.lineTotal, 0);
  const vatAmount  = subtotal * 0.07;
  const grandTotal = subtotal + vatAmount;

  return (
    <>
      <DraftBanner
        drafts={qtDrafts.map((d: QtDraftItem) => ({
          id: d.id, docNumber: d.qt_number, woNumber: d.wo_number,
          plate: d.plate, grandTotal: Number(d.grand_total),
          updatedAt: d.updated_at, docType: 'QT' as const,
        }))}
        onOpen={handleOpenDraft}
        onDelete={id => deleteDraftMut.mutate(id)}
      />

      <form onSubmit={e => e.preventDefault()}>
        {/* Draft number badge */}
        {qtNumber && (
          <div className="mb-3 flex items-center gap-2 px-1">
            <span className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider">Draft:</span>
            <span className="font-mono text-[12px] font-bold text-smat-green bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-[5px]">
              {qtNumber}
            </span>
            <span className="text-[10px] text-smat-text3">· บันทึกแล้ว</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-5 mb-5">
          <Card>
            <CardHeader title="เลือก Work Order" />
            <CardBody>
              <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
              <WoSearchBox
                value={watch('workOrderId') ?? ''}
                onChange={(id, wo) => { setValue('workOrderId', id, { shouldValidate: true }); setSelectedWo(wo); }}
                statusFilter="Scheduled"
                placeholder="🔍  ค้นหา WO, ทะเบียน, ลูกค้า..."
              />
              {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
            </CardBody>
          </Card>
          <AiUploadCard
            aiFile={ai.aiFile} aiAnalyzed={ai.aiAnalyzed} aiSuccess={ai.aiSuccess}
            aiWarnings={ai.aiWarnings}
            isAiLoading={ai.isAiLoading} currentConfidence={currentConf}
            onFileChange={ai.handleFileChange}
            onAnalyze={() => ai.handleAnalyze(replace)}
          />
        </div>

        <ItemsTable fields={fields} watchItems={watchItems} errors={errors}
          register={register as (name: string) => Record<string, unknown>}
          append={append} remove={remove} accentColor="text-smat-green"
          aiHighlight={ai.aiHighlight} />

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
            ยกเลิก
          </button>
          {submitBlocked && <p className="text-[11px] text-smat-orange font-semibold self-center">กรุณากด "วิเคราะห์ด้วย AI" ก่อนส่ง</p>}
          <button type="button" onClick={handleSaveDraft}
            disabled={saveDraftMut.isPending}
            className="flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-60 transition-all">
              {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="save" size={15} />บันทึก Draft</>}
          </button>
          <button type="button" onClick={handlePreview}
            disabled={saveDraftMut.isPending || submitBlocked}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
            {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="visibility" size={15} />ดูตัวอย่าง & ส่ง</>}
          </button>
        </div>
      </form>

      {showPreview && qtNumber && (
        <DocPreviewModal
          docNumber={qtNumber}
          docType="QT"
          woNumber={selectedWo?.wo_number}
          plate={selectedWo?.plate}
          customerName={selectedWo?.customer_name ?? undefined}
          items={previewItems}
          grandTotal={grandTotal}
          subtotal={subtotal}
          vatAmount={vatAmount}
          documentUrl={ai.docFileUrl}
          onEdit={() => setShowPreview(false)}
          onClose={() => setShowPreview(false)}
          onConfirm={handleConfirmSubmit}
          isSubmitting={submitDraftMut.isPending}
        />
      )}
    </>
  );
}

// ── Urgent Form (no WO) ────────────────────────────────────────────────────────
function UrgentQtForm() {
  const navigate        = useNavigate();
  const saveDraftMut    = useSaveUrgentQtDraft();
  const submitDraftMut  = useSubmitQtDraft();
  const deleteDraftMut  = useDeleteQtDraft();
  const { data: jobTypes = [] } = useJobTypes();
  const { data: allDrafts = [] } = useMyQtDrafts();
  const urgentDrafts = allDrafts.filter(d => d.is_urgent);

  const [draftId,     setDraftId]     = useState<string | null>(null);
  const [qtNumber,    setQtNumber]    = useState<string | null>(null);
  const [woNumber,    setWoNumber]    = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [errorMsg,    setErrorMsg]    = useState<string | null>(null);
  const [openDraftId, setOpenDraftId] = useState<string | null>(null);

  const grouped = jobTypes.reduce<Record<string, typeof jobTypes>>((acc, jt) => {
    (acc[jt.category] ??= []).push(jt);
    return acc;
  }, {});

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<UrgentForm>({
    resolver: zodResolver(urgentSchema),
    defaultValues: { plate: '', jobTypeId: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems   = watch('items');
  const watchJobType = watch('jobTypeId');
  const watchPlate   = watch('plate');
  const selectedJt   = jobTypes.find(jt => jt.id === watchJobType);

  const ai = useAiState((k, v) => setValue(k as keyof UrgentForm, v as never));
  const submitBlocked = !!ai.aiFile && !ai.aiAnalyzed;
  const currentConf   = watch('aiConfidence') ?? ai.aiConfidence;

  // Load draft detail when opening from DraftBanner
  const { data: draftDetail } = useQuotationDetail(openDraftId ?? undefined);
  const populatedRef = useRef<string | null>(null);
  useEffect(() => {
    if (draftDetail && draftDetail.id !== populatedRef.current && (draftDetail.status as string) === 'draft' && draftDetail.is_urgent) {
      populatedRef.current = draftDetail.id;
      setValue('plate', draftDetail.plate, { shouldValidate: true });
      if (draftDetail.job_type_id) setValue('jobTypeId', draftDetail.job_type_id, { shouldValidate: true });
      if (draftDetail.items?.length > 0) {
        replace(draftDetail.items.map(i => ({
          description: i.description,
          quantity:    Number(i.quantity),
          unitPrice:   Number(i.unit_price),
        })));
      }
      if (draftDetail.document_url) ai.setDocFileUrl(draftDetail.document_url);
    }
  }, [draftDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenDraft = (d: { id: string }) => {
    const draft = urgentDrafts.find(x => x.id === d.id);
    if (!draft) return;
    setDraftId(draft.id);
    setQtNumber(draft.qt_number);
    setOpenDraftId(draft.id);
  };

  const buildPayload = (data: UrgentForm) => ({
    plate:        data.plate.toUpperCase(),
    jobTypeId:    data.jobTypeId,
    aiConfidence: data.aiConfidence,
    documentUrl:  ai.docFileUrl ?? undefined,
    draftId:      draftId ?? undefined,
    items: data.items.map((item, i) => ({
      description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
      aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
    })),
  });

  const handleSaveDraft = handleSubmit(async (data) => {
    try {
      const result = await saveDraftMut.mutateAsync(buildPayload(data));
      setDraftId(result.id);
      setQtNumber(result.qtNumber);
      setWoNumber(result.woNumber);
      toast.success('บันทึก Draft แล้ว');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg ?? 'บันทึกไม่สำเร็จ กรุณาลองใหม่');
    }
  });

  const handlePreview = handleSubmit(async (data) => {
    try {
      const result = await saveDraftMut.mutateAsync(buildPayload(data));
      setDraftId(result.id);
      setQtNumber(result.qtNumber);
      setWoNumber(result.woNumber);
      setShowPreview(true);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg ?? 'บันทึกไม่สำเร็จ กรุณาลองใหม่');
    }
  });

  const handleConfirmSubmit = async () => {
    if (!draftId) return;
    try {
      await submitDraftMut.mutateAsync(draftId);
      toast.success('ส่ง QT เร่งด่วนสำเร็จ');
      navigate('/service');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg ?? 'ส่งไม่สำเร็จ กรุณาลองใหม่');
      setShowPreview(false);
    }
  };

  // Ctrl+S → save draft
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); handleSaveDraft(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Preview data
  const previewItems = watchItems.map(i => ({
    description: i.description,
    quantity:    Number(i.quantity) || 0,
    unitPrice:   Number(i.unitPrice) || 0,
    lineTotal:   (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
  }));
  const subtotal   = previewItems.reduce((s, i) => s + i.lineTotal, 0);
  const vatAmount  = subtotal * 0.07;
  const grandTotal = subtotal + vatAmount;

  return (
    <>
      <DraftBanner
        drafts={urgentDrafts.map((d: QtDraftItem) => ({
          id: d.id, docNumber: d.qt_number, woNumber: d.wo_number,
          plate: d.plate, grandTotal: Number(d.grand_total),
          updatedAt: d.updated_at, docType: 'QT' as const,
        }))}
        onOpen={handleOpenDraft}
        onDelete={id => deleteDraftMut.mutate(id)}
      />

      <form onSubmit={e => e.preventDefault()}>
        <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-[8px] flex items-start gap-2 text-smat-red text-[12px] font-semibold">
          <Icon name="emergency" size={16} fill={1} className="flex-shrink-0 mt-0.5" />
          <span>โหมดเร่งด่วน — WO จะถูกสร้างอัตโนมัติ และรอ CS ยืนยันข้อมูลรถในภายหลัง</span>
        </div>

        {/* Draft number badge */}
        {qtNumber && (
          <div className="mb-3 flex items-center gap-2 px-1">
            <span className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider">Draft:</span>
            <span className="font-mono text-[12px] font-bold text-smat-red bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-[5px]">
              {qtNumber}
            </span>
            <span className="text-[10px] text-smat-text3">· บันทึกแล้ว</span>
          </div>
        )}

        {/* Inline error banner */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-300 rounded-[8px] flex items-start gap-2">
            <Icon name="error" size={16} fill={1} className="flex-shrink-0 mt-0.5 text-smat-red" />
            <p className="flex-1 text-[12px] text-smat-red font-semibold">{errorMsg}</p>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-smat-red hover:text-red-700">
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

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
                    <optgroup key={cat} label={CATEGORY_LABELS[cat] ?? cat}>
                      {items.map(jt => (
                        <option key={jt.id} value={jt.id}>{jt.name_th}{jt.avg_amount ? ` (เฉลี่ย ฿${Number(jt.avg_amount).toLocaleString()})` : ''}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {errors.jobTypeId && <p className="text-[11px] text-smat-red mt-1">{errors.jobTypeId.message}</p>}
                {selectedJt && (
                  <div className="mt-2 px-3 py-2 bg-smat-bg rounded-[6px] border border-smat-border">
                    <p className="text-[11px] font-semibold text-smat-text flex items-center gap-1">
                      <Icon name={CATEGORY_MAT_ICON[selectedJt.category] ?? 'build'} size={13} fill={1} className="text-smat-text3" />
                      {selectedJt.name_th}
                    </p>
                    {selectedJt.symptoms && <p className="text-[10px] text-smat-text3 mt-0.5">{selectedJt.symptoms}</p>}
                    {selectedJt.category === 'Emergency' && (
                      <p className="text-[10px] font-bold text-smat-red mt-1 flex items-center gap-1">
                        <Icon name="emergency" size={12} fill={1} />
                        งานฉุกเฉิน — Inspector จะตรวจสอบด่วน
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

          <AiUploadCard
            aiFile={ai.aiFile} aiAnalyzed={ai.aiAnalyzed} aiSuccess={ai.aiSuccess}
            aiWarnings={ai.aiWarnings}
            isAiLoading={ai.isAiLoading} currentConfidence={currentConf}
            onFileChange={ai.handleFileChange}
            onAnalyze={() => ai.handleAnalyze(replace)}
          />
        </div>

        <ItemsTable fields={fields} watchItems={watchItems} errors={errors}
          register={register as (name: string) => Record<string, unknown>}
          append={append} remove={remove} accentColor="text-smat-red"
          aiHighlight={ai.aiHighlight} />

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
          <button type="button" onClick={handleSaveDraft}
            disabled={saveDraftMut.isPending}
            className="flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-60 transition-all">
            {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="save" size={15} />บันทึก Draft</>}
          </button>
          <button type="button" onClick={handlePreview}
            disabled={saveDraftMut.isPending || submitBlocked}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-smat-red text-white rounded-[8px] text-[13px] font-bold hover:bg-red-700 disabled:opacity-60 transition-all">
            {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="visibility" size={15} />ดูตัวอย่าง & ส่ง</>}
          </button>
        </div>
      </form>

      {showPreview && qtNumber && (
        <DocPreviewModal
          docNumber={qtNumber}
          docType="QT"
          woNumber={woNumber ?? undefined}
          plate={watchPlate || undefined}
          items={previewItems}
          grandTotal={grandTotal}
          subtotal={subtotal}
          vatAmount={vatAmount}
          documentUrl={ai.docFileUrl}
          onEdit={() => setShowPreview(false)}
          onClose={() => setShowPreview(false)}
          onConfirm={handleConfirmSubmit}
          isSubmitting={submitDraftMut.isPending}
        />
      )}
    </>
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
            className={`flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold transition-all ${
              !isUrgent ? 'bg-smat-green text-white' : 'text-smat-text2 hover:bg-smat-bg'
            }`}
          >
            <Icon name="assignment" size={14} fill={!isUrgent ? 1 : 0} />
            ปกติ (มี WO)
          </button>
          <button
            type="button"
            onClick={() => setIsUrgent(true)}
            className={`flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold transition-all ${
              isUrgent ? 'bg-smat-red text-white' : 'text-smat-text2 hover:bg-smat-bg'
            }`}
          >
            <Icon name="emergency" size={14} fill={isUrgent ? 1 : 0} />
            เร่งด่วน (ไม่มี WO)
          </button>
        </div>
      </div>

      <div className="mb-5" />

      {isUrgent ? <UrgentQtForm /> : <NormalQtForm defaultWoId={defaultWoId} />}
    </>
  );
}
