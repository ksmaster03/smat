import { useState, useEffect, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  useQuotations, useMyQtDrafts, useSaveQtDraft, useSubmitQtDraft, useDeleteQtDraft,
  useQuotationDetail, type QtDraftItem,
} from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { Badge } from '../../components/ui/Badge.js';
import { DraftBanner } from '../../components/shared/DraftBanner.js';
import { DocPreviewModal } from '../../components/shared/DocPreviewModal.js';
import type { WoListItem } from '../../hooks/useWorkOrders.js';
import { toast } from '../../stores/toast.js';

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
  const analyze  = useAnalyzeQuotation();

  const saveDraftMut   = useSaveQtDraft();
  const submitDraftMut = useSubmitQtDraft();
  const deleteDraftMut = useDeleteQtDraft();
  const { data: allDrafts = [] } = useMyQtDrafts();
  const sumDrafts = allDrafts.filter(d => d.qt_type === 'summary');

  const [draftId,     setDraftId]     = useState<string | null>(null);
  const [sumNumber,   setSumNumber]   = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedWo,  setSelectedWo]  = useState<WoListItem | null>(null);
  const [openDraftId, setOpenDraftId] = useState<string | null>(null);

  // AI state
  const [aiFile,       setAiFile]       = useState<File | null>(null);
  const [aiWarnings,   setAiWarnings]   = useState<string[]>([]);
  const [aiSuccess,    setAiSuccess]    = useState<string>('');
  const [aiConfidence, setAiConfidence] = useState<number>(0);
  const [aiAnalyzed,   setAiAnalyzed]   = useState<boolean>(false);
  const [docFileUrl,   setDocFileUrl]   = useState<string | null>(null);
  const [totalMatches, setTotalMatches] = useState<boolean | null>(null);

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      workOrderId: searchParams.get('woId') ?? '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');
  const watchWoId  = watch('workOrderId');

  // Load existing QTs for this WO to check if approved QT exists
  const { data: existingQts = [] } = useQuotations(watchWoId || undefined);
  const hasApprovedQt     = existingQts.some(q => q.qt_type === 'quotation' && (q.status === 'approved' || q.status === 'partially_approved'));
  const hasPendingSummary = existingQts.some(q => q.qt_type === 'summary' && q.status === 'pending');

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
      if (draftDetail.document_url) setDocFileUrl(draftDetail.document_url);
    }
  }, [draftDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenDraft = (d: { id: string }) => {
    const draft = sumDrafts.find(x => x.id === d.id);
    if (!draft) return;
    setDraftId(draft.id);
    setSumNumber(draft.qt_number);
    setOpenDraftId(draft.id);
  };

  // AI handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess(''); setAiWarnings([]); setAiConfidence(0);
    setAiAnalyzed(false); setDocFileUrl(null); setTotalMatches(null);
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
      setTotalMatches(result.totalMatches ?? null);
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

  const buildPayload = (data: FormData) => ({
    workOrderId:  data.workOrderId,
    aiConfidence: data.aiConfidence,
    documentUrl:  docFileUrl ?? undefined,
    qtType:       'summary' as const,
    items: data.items.map((item, i) => ({
      description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
      aiExtracted: aiFile !== null && aiConfidence > 0, sortOrder: i,
    })),
  });

  const handleSaveDraft = handleSubmit(async (data) => {
    const result = await saveDraftMut.mutateAsync(buildPayload(data));
    setDraftId(result.id);
    setSumNumber(result.qtNumber);
    toast.success('บันทึก Draft แล้ว');
  });

  const handlePreview = handleSubmit(async (data) => {
    const result = await saveDraftMut.mutateAsync(buildPayload(data));
    setDraftId(result.id);
    setSumNumber(result.qtNumber);
    setShowPreview(true);
  });

  const handleConfirmSubmit = async () => {
    if (!draftId) return;
    await submitDraftMut.mutateAsync(draftId);
    toast.success('ส่งใบสรุปยอดสำเร็จ');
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

  const isAiLoading   = analyze.isPending;
  const currentConf   = watch('aiConfidence') ?? aiConfidence;
  const submitBlocked = !!aiFile && !aiAnalyzed;
  const hasFailure    = aiAnalyzed && aiConfidence === 0;

  const aiHighlight: 'none' | 'extracted' | 'mismatch' =
    !aiAnalyzed || aiConfidence === 0 ? 'none' :
    totalMatches === false            ? 'mismatch' :
                                        'extracted';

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
        drafts={sumDrafts.map((d: QtDraftItem) => ({
          id: d.id, docNumber: d.qt_number, woNumber: d.wo_number,
          plate: d.plate, grandTotal: Number(d.grand_total),
          updatedAt: d.updated_at, docType: 'SUM' as const,
        }))}
        onOpen={handleOpenDraft}
        onDelete={id => deleteDraftMut.mutate(id)}
      />

      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ส่งใบสรุปยอด</h1>
      <p className="text-[13px] text-smat-text2 mb-1">ใบเสนอราคาสรุปยอดจริงหลังซ่อมเสร็จ — Inspector จะอนุมัติอีกครั้ง</p>

      <div className="flex items-center gap-2 mb-5">
        <Badge variant="purple">ใบสรุปยอด</Badge>
        {sumNumber && (
          <span className="font-mono text-[12px] font-bold text-purple-600 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-[5px]">
            {sumNumber}
          </span>
        )}
        {!sumNumber && <span className="text-[11px] text-smat-text3">ต้องมี QT ที่อนุมัติแล้วก่อน จึงจะส่งใบสรุปยอดได้</span>}
      </div>

      <form onSubmit={e => e.preventDefault()}>
        <div className="grid grid-cols-2 gap-5 mb-5">
          {/* WO Selection */}
          <Card>
            <CardHeader title="เลือก Work Order" />
            <CardBody>
              <div className="mb-3">
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
                <WoSearchBox
                  value={watch('workOrderId') ?? ''}
                  onChange={(id, wo) => { setValue('workOrderId', id, { shouldValidate: true }); setSelectedWo(wo); }}
                  statusFilter="In Service"
                  placeholder="ค้นหา WO ที่กำลังซ่อม..."
                />
                {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
              </div>

              {/* QT Status Check */}
              {watchWoId && (
                <div className="mt-3">
                  {hasPendingSummary ? (
                    <div className="flex items-center gap-2 p-2.5 bg-yellow-50 border border-yellow-200 rounded-[8px] text-smat-orange text-[11px] font-semibold">
                      <Icon name="hourglass_empty" size={14} fill={1} className="flex-shrink-0" />
                      <span>มีใบสรุปยอดรออนุมัติอยู่แล้ว</span>
                    </div>
                  ) : hasApprovedQt ? (
                    <div className="flex items-center gap-2 p-2.5 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[11px] font-semibold">
                      <Icon name="check_circle" size={14} fill={1} className="flex-shrink-0" />
                      <span>มี QT ที่อนุมัติแล้ว — สามารถส่งใบสรุปยอดได้</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[11px] font-semibold">
                      <Icon name="cancel" size={14} fill={1} className="flex-shrink-0" />
                      <span>ยังไม่มี QT ที่อนุมัติสำหรับ WO นี้</span>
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
                  <div className="flex flex-col items-center gap-2">
                    <Icon name="smart_toy" size={32} fill={1} className="text-purple-600 animate-pulse" />
                    <p className="text-[13px] font-bold text-purple-600">AI กำลังวิเคราะห์เอกสาร...</p>
                  </div>
                ) : aiFile ? (
                  <div className="flex flex-col items-center gap-1">
                    <Icon name={aiAnalyzed && aiSuccess ? 'check_circle' : 'description'} size={32} fill={1}
                      className={aiAnalyzed && aiSuccess ? 'text-smat-green' : 'text-smat-text3'} />
                    <p className="text-[12px] font-semibold text-smat-text">{aiFile.name}</p>
                    {aiAnalyzed && aiSuccess && <p className="text-[10px] text-smat-green mt-1">{aiSuccess}</p>}
                    {!aiAnalyzed && <p className="text-[10px] text-smat-text3 mt-1">คลิกที่นี่เพื่อเปลี่ยนไฟล์</p>}
                  </div>
                ) : docFileUrl ? (
                  <div className="flex flex-col items-center gap-1">
                    <Icon name="description" size={32} fill={1} className="text-smat-green" />
                    <p className="text-[12px] font-semibold text-smat-green">เอกสารจาก Draft</p>
                    <p className="text-[10px] text-smat-text3 mt-1">คลิกเพื่อเปลี่ยนไฟล์</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Icon name="upload_file" size={32} fill={0} className="text-smat-text3" />
                    <p className="text-[13px] font-bold text-smat-text">คลิกเพื่ออัปโหลดใบสรุปยอด</p>
                    <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
                  </div>
                )}
                <input id="summary-file" type="file" className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFileChange} />
              </div>

              {/* Analyze button */}
              {aiFile && !aiAnalyzed && !isAiLoading && (
                <button type="button" onClick={handleAnalyze}
                  className="mt-3 w-full py-2 flex items-center justify-center gap-2 bg-purple-600 text-white rounded-[8px] text-[13px] font-bold hover:bg-purple-700 transition-all">
                  <Icon name="smart_toy" size={16} fill={1} />
                  วิเคราะห์ด้วย AI
                </button>
              )}

              {/* Retry button */}
              {hasFailure && (
                <button type="button" onClick={handleAnalyze}
                  className="mt-3 w-full py-2 flex items-center justify-center gap-2 border border-smat-orange text-smat-orange rounded-[8px] text-[13px] font-bold hover:bg-smat-orange-lt transition-all">
                  <Icon name="refresh" size={16} />
                  ลองวิเคราะห์ใหม่
                </button>
              )}

              {currentConf > 0 && <div className="mt-3"><ConfidenceBadge confidence={currentConf} /></div>}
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
                    const inputCls =
                      aiHighlight === 'mismatch'  ? 'border-amber-400 bg-amber-50 focus:border-amber-500' :
                      aiHighlight === 'extracted' ? 'border-yellow-300 bg-yellow-50 focus:border-yellow-400' :
                      'border-smat-border2 focus:border-purple-400';
                    return (
                      <tr key={field.id} className={`border-b border-smat-border last:border-0 ${aiHighlight !== 'none' ? 'bg-yellow-50/30' : ''}`}>
                        <td className="px-4 py-2">
                          <input {...register(`items.${i}.description`)}
                            className={`w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none transition-colors ${inputCls}`}
                            placeholder="รายการซ่อม / ชื่ออะไหล่" />
                          {errors.items?.[i]?.description && (
                            <p className="text-[10px] text-smat-red mt-0.5">{errors.items[i]?.description?.message}</p>
                          )}
                        </td>
                        <td className="px-4 py-2 w-24">
                          <input {...register(`items.${i}.quantity`)} type="number" step="0.1" min="0.1"
                            className={`w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}`} />
                        </td>
                        <td className="px-4 py-2 w-32">
                          <input {...register(`items.${i}.unitPrice`)} type="number" step="0.01" min="0"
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
                <p className="font-mono font-bold text-[14px]">฿{vatAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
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
          {submitBlocked && <p className="text-[11px] text-smat-orange font-semibold self-center">กรุณากด "วิเคราะห์ด้วย AI" ก่อนส่ง</p>}
          <button type="button" onClick={handleSaveDraft}
            disabled={saveDraftMut.isPending}
            className="flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-60 transition-all">
            {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="save" size={15} />บันทึก Draft</>}
          </button>
          <button type="button" onClick={handlePreview}
            disabled={saveDraftMut.isPending || submitBlocked || !watchWoId || !hasApprovedQt || hasPendingSummary}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-purple-600 text-white rounded-[8px] text-[13px] font-bold hover:bg-purple-700 disabled:opacity-60 transition-all">
            {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="visibility" size={15} />ดูตัวอย่าง & ส่ง</>}
          </button>
        </div>
      </form>

      {showPreview && sumNumber && (
        <DocPreviewModal
          docNumber={sumNumber}
          docType="SUM"
          woNumber={selectedWo?.wo_number}
          plate={selectedWo?.plate}
          customerName={selectedWo?.customer_name ?? undefined}
          items={previewItems}
          grandTotal={grandTotal}
          subtotal={subtotal}
          vatAmount={vatAmount}
          documentUrl={docFileUrl}
          onEdit={() => setShowPreview(false)}
          onClose={() => setShowPreview(false)}
          onConfirm={handleConfirmSubmit}
          isSubmitting={submitDraftMut.isPending}
        />
      )}
    </>
  );
}
