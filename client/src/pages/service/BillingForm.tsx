import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  useMyBillingDrafts, useSaveBillingDraft, useSubmitBillingDraft, useDeleteBillingDraft,
  useBillingList, useMarkPaid, useApprovedQtForBilling,
  type ApprovedQtForBilling, type BillingDraftItem,
} from '../../hooks/useBilling.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { DraftBanner } from '../../components/shared/DraftBanner.js';
import { DocPreviewModal } from '../../components/shared/DocPreviewModal.js';
import { toast } from '../../stores/toast.js';

// ── Types ──────────────────────────────────────────────────────────────────────

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

interface FormData {
  billingDate: string;
  billoneRef: string;
  notes: string;
  items: InvoiceItem[];
}

// ── Constants ──────────────────────────────────────────────────────────────────

const FLAG_STYLES: Record<string, { label: string; cls: string }> = {
  green:  { label: '✓ ชำระได้',      cls: 'text-smat-green bg-smat-green-lt border-green-200' },
  yellow: { label: '⚠ ตรวจสอบก่อน', cls: 'text-smat-orange bg-smat-orange-lt border-yellow-200' },
  red:    { label: '✗ ระงับการชำระ', cls: 'text-smat-red bg-smat-red-lt border-red-200' },
};

const QT_STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  approved:           { label: 'อนุมัติแล้ว',    cls: 'bg-green-100 text-green-700 border-green-300' },
  partially_approved: { label: 'อนุมัติบางส่วน', cls: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

type RowStatus = 'match' | 'diff' | 'missing';

function computeRowStatus(
  qtItem: ApprovedQtForBilling['items'][number],
  invoiceItem: InvoiceItem | undefined,
): RowStatus {
  if (!invoiceItem) return 'missing';
  const qty   = Number(invoiceItem.quantity) || 0;
  const price = Number(invoiceItem.unitPrice) || 0;
  if (qty === Number(qtItem.quantity) && Math.abs(price - Number(qtItem.unit_price)) < 0.01) return 'match';
  return 'diff';
}

function fmt(n: number) {
  return n.toLocaleString('th-TH', { minimumFractionDigits: 2 });
}

// ── AI Upload Card ─────────────────────────────────────────────────────────────

function AiUploadCard({
  aiFile, aiAnalyzed, aiSuccess, aiWarnings, isAiLoading, currentConfidence, docFileUrl,
  onFileChange, onAnalyze,
}: {
  aiFile: File | null; aiAnalyzed: boolean; aiSuccess: string;
  aiWarnings: string[]; isAiLoading: boolean; currentConfidence: number;
  docFileUrl: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: () => void;
}) {
  const hasFailure = aiAnalyzed && currentConfidence === 0;
  return (
    <Card>
      <CardHeader title="อัปโหลด Invoice (ไม่บังคับ)" />
      <CardBody>
        <div
          className="border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-blue hover:bg-blue-50 transition-all"
          onClick={() => !isAiLoading && document.getElementById('billing-file')?.click()}
        >
          {isAiLoading ? (
            <div className="flex flex-col items-center gap-2">
              <Icon name="smart_toy" size={32} fill={1} className="text-smat-blue animate-pulse" />
              <p className="text-[13px] font-bold text-smat-blue">AI กำลังวิเคราะห์ Invoice...</p>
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
              <Icon name="receipt_long" size={32} fill={0} className="text-smat-text3" />
              <p className="text-[13px] font-bold text-smat-text">คลิกเพื่ออัปโหลด Invoice</p>
              <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
            </div>
          )}
          <input id="billing-file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={onFileChange} />
        </div>

        {/* Analyze button */}
        {aiFile && !aiAnalyzed && !isAiLoading && (
          <button type="button" onClick={onAnalyze}
            className="mt-3 w-full py-2 flex items-center justify-center gap-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 transition-all">
            <Icon name="smart_toy" size={16} fill={1} />
            วิเคราะห์ Invoice ด้วย AI
          </button>
        )}

        {/* Retry button */}
        {hasFailure && (
          <button type="button" onClick={onAnalyze}
            className="mt-3 w-full py-2 flex items-center justify-center gap-2 border border-smat-orange text-smat-orange rounded-[8px] text-[13px] font-bold hover:bg-smat-orange-lt transition-all">
            <Icon name="refresh" size={16} />
            ลองวิเคราะห์ใหม่
          </button>
        )}

        {currentConfidence > 0 && (
          <div className="mt-3">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border ${
              currentConfidence > 80 ? 'bg-green-100 text-green-700 border-green-300'
              : currentConfidence >= 60 ? 'bg-yellow-100 text-yellow-700 border-yellow-300'
              : 'bg-red-100 text-red-700 border-red-300'
            }`}>
              AI Confidence: {currentConfidence}%
            </span>
          </div>
        )}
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

// ── Main Component ─────────────────────────────────────────────────────────────

export function BillingForm() {
  const navigate           = useNavigate();
  const saveDraftMut       = useSaveBillingDraft();
  const submitDraftMut     = useSubmitBillingDraft();
  const deleteDraftMut     = useDeleteBillingDraft();
  const markPaid           = useMarkPaid();
  const { data: billingList = [] } = useBillingList();
  const { data: myDrafts  = [] }   = useMyBillingDrafts();
  const analyzeQt          = useAnalyzeQuotation();

  // Draft state
  const [draftId,       setDraftId]       = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string | null>(null);
  const [showPreview,   setShowPreview]   = useState(false);

  // WO change confirmation
  const [pendingWoId, setPendingWoId] = useState<string | null>(null);

  // WO & QT state
  const [woId, setWoId] = useState<string>('');
  const { data: approvedQt, isLoading: isQtLoading } = useApprovedQtForBilling(woId || undefined);

  // AI state
  const [aiFile,       setAiFile]       = useState<File | null>(null);
  const [aiAnalyzed,   setAiAnalyzed]   = useState(false);
  const [aiSuccess,    setAiSuccess]    = useState('');
  const [aiWarnings,   setAiWarnings]   = useState<string[]>([]);
  const [aiConfidence, setAiConfidence] = useState(0);
  const [docFileUrl,   setDocFileUrl]   = useState<string | null>(null);
  const [aiTotalMatches, setAiTotalMatches] = useState<boolean | null>(null);

  // Form (no invoiceNumber — auto-generated by backend)
  const { register, control, watch, reset, getValues } = useForm<FormData>({
    defaultValues: {
      billingDate: new Date().toISOString().split('T')[0],
      billoneRef: '',
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');

  // When WO changes — confirm if draft exists
  const applyWoChange = (id: string) => {
    setWoId(id);
    setDraftId(null);
    setInvoiceNumber(null);
    setPendingWoId(null);
    replace([{ description: '', quantity: 1, unitPrice: 0 }]);
    reset({
      billingDate: new Date().toISOString().split('T')[0],
      billoneRef: '',
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    });
  };

  const handleWoChange = (id: string) => {
    if (draftId && id !== woId) {
      setPendingWoId(id);
    } else {
      applyWoChange(id);
    }
  };

  // Open draft from DraftBanner
  const handleOpenDraft = (d: { id: string }) => {
    const draft = myDrafts.find(x => x.id === d.id);
    if (!draft) return;
    setDraftId(draft.id);
    setInvoiceNumber(draft.invoice_number);
    setWoId(draft.work_order_id);
  };

  // Populate from approved QT when QT loads
  const [qtPopulated, setQtPopulated] = useState<string | null>(null);
  if (approvedQt && approvedQt.id !== qtPopulated) {
    setQtPopulated(approvedQt.id);
    replace(approvedQt.items.map(qi => ({
      description: qi.description,
      quantity:    Number(qi.quantity),
      unitPrice:   Number(qi.unit_price),
    })));
  }
  if (!woId && qtPopulated) setQtPopulated(null);

  // AI handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess(''); setAiWarnings([]); setAiConfidence(0);
    setAiAnalyzed(false); setDocFileUrl(null); setAiTotalMatches(null);
  };

  const handleAnalyze = async () => {
    if (!aiFile) return;
    setAiWarnings([]); setAiSuccess('');
    try {
      const result = await analyzeQt.mutateAsync(aiFile);
      setAiConfidence(result.confidence);
      setAiWarnings(result.warnings ?? []);
      setAiAnalyzed(true);
      setAiTotalMatches(result.totalMatches ?? null);
      if (result.fileUrl) setDocFileUrl(result.fileUrl);
      if (result.confidence === 0) return;
      if (result.items?.length > 0) {
        replace(result.items.map(item => ({
          description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
        })));
        setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ`);
      }
    } catch {
      setAiAnalyzed(true);
      setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
    }
  };

  // Compute totals
  const invoiceSubtotal = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const invoiceVat      = invoiceSubtotal * 0.07;
  const invoiceTotal    = invoiceSubtotal + invoiceVat;

  const qtGrandTotal    = approvedQt ? Number(approvedQt.grand_total) : 0;
  const totalDiff       = approvedQt ? Math.abs(invoiceTotal - qtGrandTotal) : 0;
  const totalsMismatch  = approvedQt ? totalDiff > 1 : false;

  const qtItemCount      = approvedQt?.items?.length ?? 0;
  const invoiceItemCount = watchItems.length;
  const missingCount     = Math.max(0, qtItemCount - invoiceItemCount);

  const buildDraftPayload = () => {
    const data = getValues();
    return {
      workOrderId:    woId,
      billingDate:    data.billingDate,
      amountExclVat:  invoiceSubtotal,
      vatAmount:      invoiceVat,
      totalInclVat:   invoiceTotal,
      billoneRef:     data.billoneRef || undefined,
      notes:          data.notes || undefined,
      qtId:           approvedQt?.id,
      invoiceItems:   data.items.map(i => ({
        description: i.description,
        quantity:    Number(i.quantity),
        unitPrice:   Number(i.unitPrice),
        totalPrice:  (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
      })),
      documentUrl:    docFileUrl ?? undefined,
    };
  };

  const canSave = !!woId && !totalsMismatch;

  const handleSaveDraft = async () => {
    if (!canSave) return;
    const result = await saveDraftMut.mutateAsync(buildDraftPayload());
    setDraftId(result.id);
    setInvoiceNumber(result.invoiceNumber);
    toast.success('บันทึก Draft แล้ว');
  };

  const handlePreview = async () => {
    if (!canSave) return;
    const result = await saveDraftMut.mutateAsync(buildDraftPayload());
    setDraftId(result.id);
    setInvoiceNumber(result.invoiceNumber);
    setShowPreview(true);
  };

  const handleConfirmSubmit = async () => {
    if (!draftId) return;
    await submitDraftMut.mutateAsync(draftId);
    toast.success('บันทึกรับวางบิลสำเร็จ');
    navigate('/service');
  };

  // Preview items
  const previewItems = watchItems.map(i => ({
    description: i.description,
    quantity:    Number(i.quantity) || 0,
    unitPrice:   Number(i.unitPrice) || 0,
    lineTotal:   (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
  }));

  return (
    <>
      <DraftBanner
        drafts={myDrafts.map((d: BillingDraftItem) => ({
          id: d.id, docNumber: d.invoice_number, woNumber: d.wo_number,
          plate: d.plate, grandTotal: Number(d.total_incl_vat),
          updatedAt: d.updated_at, docType: 'BILL' as const,
        }))}
        onOpen={handleOpenDraft}
        onDelete={id => deleteDraftMut.mutate(id)}
      />

      <h1 className="font-display text-xl font-bold text-smat-text mb-1">รับวางบิล</h1>
      <p className="text-[13px] text-smat-text2 mb-5">เปรียบเทียบ Invoice กับ QT ที่อนุมัติแล้ว และบันทึกรับวางบิล</p>

      {invoiceNumber && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider">Draft:</span>
          <span className="font-mono text-[12px] font-bold text-smat-blue bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-[5px]">
            {invoiceNumber}
          </span>
          <span className="text-[10px] text-smat-text3">· บันทึกแล้ว</span>
        </div>
      )}

      <form onSubmit={e => e.preventDefault()}>
        {/* ── Section 1: WO + AI Upload ── */}
        <div className="grid grid-cols-2 gap-5 mb-5">
          <div className="space-y-4">
            <Card>
              <CardHeader title="เลือก Work Order" />
              <CardBody>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
                <WoSearchBox value={woId} onChange={(id) => handleWoChange(id)} placeholder="ค้นหา WO, ทะเบียน, ลูกค้า..." />

                {woId && (
                  <div className="mt-4">
                    {isQtLoading ? (
                      <div className="text-[12px] text-smat-text3">กำลังโหลด QT...</div>
                    ) : approvedQt ? (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-[8px] flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">QT อ้างอิง</p>
                          <p className="font-mono text-[14px] font-bold text-smat-text">฿{fmt(Number(approvedQt.grand_total))}</p>
                          <p className="text-[10px] text-smat-text3 mt-0.5">{approvedQt.items?.length ?? 0} รายการ</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${QT_STATUS_STYLES[approvedQt.status]?.cls ?? 'bg-gray-100 text-gray-600 border-gray-300'}`}>
                          {QT_STATUS_STYLES[approvedQt.status]?.label ?? approvedQt.status}
                        </span>
                      </div>
                    ) : (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-[8px] flex items-start gap-2">
                        <Icon name="warning" size={15} fill={1} className="flex-shrink-0 mt-0.5 text-smat-red" />
                        <div>
                          <p className="text-[12px] font-semibold text-smat-red">ไม่พบ QT ที่อนุมัติแล้วสำหรับ WO นี้</p>
                          <p className="text-[11px] text-smat-text3 mt-0.5">กรุณาตรวจสอบสถานะ QT ก่อนรับวางบิล</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="บิลล่าสุด" />
              <CardBody className="p-0">
                {billingList.length === 0 ? (
                  <div className="p-4 text-center text-[12px] text-smat-text3">ยังไม่มีรายการ</div>
                ) : (
                  <div className="divide-y divide-smat-border">
                    {billingList.slice(0, 5).map(br => {
                      const flag = FLAG_STYLES[br.payment_flag];
                      return (
                        <div key={br.id} className="flex items-center gap-3 px-4 py-2.5">
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-[10px] font-semibold text-smat-blue truncate">{br.wo_number}</p>
                            <p className="text-[9px] text-smat-text3">{br.invoice_number} · {br.plate}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-[11px] font-bold">฿{Number(br.total_incl_vat).toLocaleString()}</p>
                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${flag.cls}`}>{flag.label}</span>
                          </div>
                          {!br.paid_at && br.payment_flag === 'green' && (
                            <button type="button" onClick={() => markPaid.mutate(br.id)}
                              className="text-[9px] font-bold text-white bg-smat-green px-2 py-1 rounded-[4px] hover:bg-green-700">
                              ชำระ
                            </button>
                          )}
                          {br.paid_at && <Icon name="check_circle" size={14} fill={1} className="text-smat-green flex-shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          <AiUploadCard
            aiFile={aiFile} aiAnalyzed={aiAnalyzed} aiSuccess={aiSuccess}
            aiWarnings={aiWarnings} isAiLoading={analyzeQt.isPending}
            currentConfidence={aiConfidence} docFileUrl={docFileUrl}
            onFileChange={handleFileChange} onAnalyze={handleAnalyze}
          />
        </div>

        {/* ── Section 2: Comparison Table ── */}
        {woId && approvedQt && (
          <Card className="mb-5">
            <CardHeader
              title="เปรียบเทียบ QT vs Invoice"
              action={
                <button type="button" onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}
                  className="text-[11px] font-bold text-smat-blue hover:underline">
                  + เพิ่มรายการ Invoice
                </button>
              }
            />
            <CardBody className="p-0">
              {/* AI highlight legend — shown when AI filled invoice items */}
              {aiAnalyzed && aiConfidence > 0 && (
                <div className={`flex items-center gap-2 px-4 py-2 border-b text-[11px] font-semibold ${
                  aiTotalMatches === false
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-yellow-50 border-yellow-200 text-yellow-700'
                }`}>
                  <Icon name={aiTotalMatches === false ? 'warning' : 'auto_fix_high'} size={14} fill={1} />
                  {aiTotalMatches === false
                    ? 'AI ดึง Invoice แต่ยอดรวมไม่ตรงกับ QT — ช่องสีเหลืองต้องตรวจสอบ'
                    : 'AI เติมข้อมูล Invoice ให้อัตโนมัติ — กรุณาตรวจสอบก่อนบันทึก'}
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[900px] text-[11px]">
                  <thead>
                    <tr className="bg-smat-bg border-b border-smat-border">
                      <th className="px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider w-8">#</th>
                      <th className="px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider">รายการ QT (อ้างอิง)</th>
                      <th className="px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-16">จำนวน</th>
                      <th className="px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24">ราคา/หน่วย</th>
                      <th className="px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24">รวม QT</th>
                      <th className="px-3 py-2.5 text-center font-bold text-smat-text3 uppercase tracking-wider w-16">สถานะ</th>
                      <th className="px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider">รายการ Invoice (แก้ไขได้)</th>
                      <th className="px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-16">จำนวน</th>
                      <th className="px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24">ราคา/หน่วย</th>
                      <th className="px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24">รวม Invoice</th>
                      <th className="px-3 py-2.5 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: Math.max(qtItemCount, invoiceItemCount) }).map((_, i) => {
                      const qtItem   = approvedQt.items[i];
                      const invField = fields[i];
                      const invWatch = watchItems[i];
                      const status: RowStatus = qtItem ? computeRowStatus(qtItem, invWatch) : 'diff';
                      const invTotal = (Number(invWatch?.quantity) || 0) * (Number(invWatch?.unitPrice) || 0);
                      // Input highlight: yellow for AI-filled rows, amber if diff
                      const invInputCls = status === 'diff'
                        ? 'border-amber-400 bg-amber-50 focus:border-amber-500'
                        : aiAnalyzed && aiConfidence > 0
                          ? 'border-yellow-300 bg-yellow-50 focus:border-yellow-400'
                          : 'border-smat-border2 focus:border-smat-blue';

                      return (
                        <tr key={invField?.id ?? `qt-only-${i}`} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg/50 ${status === 'diff' ? 'bg-amber-50/40' : status === 'missing' ? 'bg-red-50/30' : ''}`}>
                          <td className="px-3 py-2 text-smat-text3 font-mono">{i + 1}</td>
                          {qtItem ? (
                            <>
                              <td className="px-3 py-2 text-smat-text max-w-[160px]"><span className="line-clamp-2">{qtItem.description}</span></td>
                              <td className="px-3 py-2 text-right font-mono">{Number(qtItem.quantity)}</td>
                              <td className="px-3 py-2 text-right font-mono">฿{fmt(Number(qtItem.unit_price))}</td>
                              <td className="px-3 py-2 text-right font-mono font-semibold">฿{fmt(Number(qtItem.total_price))}</td>
                            </>
                          ) : (
                            <td colSpan={4} className="px-3 py-2 text-smat-text3 italic text-center text-[10px]">— ไม่มีใน QT —</td>
                          )}
                          <td className="px-3 py-2 text-center">
                            {status === 'match'   && <Icon name="check_circle" size={16} fill={1} className="text-smat-green mx-auto" />}
                            {status === 'diff'    && <Icon name="warning"      size={16} fill={1} className="text-smat-orange mx-auto" />}
                            {status === 'missing' && <Icon name="cancel"       size={16} fill={1} className="text-smat-red mx-auto" />}
                          </td>
                          {invField ? (
                            <>
                              <td className="px-3 py-2">
                                <input {...register(`items.${i}.description`)}
                                  className={`w-full border rounded-[6px] px-2 py-1 text-[11px] outline-none transition-colors ${invInputCls}`}
                                  placeholder="รายการ..." />
                              </td>
                              <td className="px-3 py-2">
                                <input {...register(`items.${i}.quantity`)} type="number" step="0.1" min="0"
                                  className={`w-full border rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none transition-colors text-right ${invInputCls}`} />
                              </td>
                              <td className="px-3 py-2">
                                <input {...register(`items.${i}.unitPrice`)} type="number" step="0.01" min="0"
                                  className={`w-full border rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none transition-colors text-right ${invInputCls}`} />
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold text-[11px]">฿{fmt(invTotal)}</td>
                              <td className="px-3 py-2">
                                {fields.length > 1 && (
                                  <button type="button" onClick={() => remove(i)}
                                    className="w-6 h-6 flex items-center justify-center rounded text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all">
                                    <Icon name="close" size={13} />
                                  </button>
                                )}
                              </td>
                            </>
                          ) : (
                            <td colSpan={5} className="px-3 py-2 text-smat-text3 italic text-center text-[10px]">— ไม่มีใน Invoice —</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-4 border-t border-smat-border bg-smat-bg">
                <div className="flex items-center justify-between gap-6 flex-wrap">
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-[10px] text-smat-text3 uppercase tracking-wider font-bold">QT Grand Total</p>
                      <p className="font-mono font-bold text-[16px] text-smat-text">฿{fmt(qtGrandTotal)}</p>
                    </div>
                    <div className="text-smat-text3 font-bold text-lg">vs</div>
                    <div className="text-right">
                      <p className="text-[10px] text-smat-text3 uppercase tracking-wider font-bold">Invoice Total (รวม VAT 7%)</p>
                      <p className={`font-mono font-bold text-[16px] ${totalsMismatch ? 'text-smat-red' : 'text-smat-green'}`}>
                        ฿{fmt(invoiceTotal)}
                      </p>
                    </div>
                    {!totalsMismatch && approvedQt && (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-green-100 text-green-700 border border-green-300 rounded-full text-[11px] font-bold">
                        <Icon name="check_circle" size={13} fill={1} />ยอดตรงกัน
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {totalsMismatch && (
                      <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-[8px]">
                        <Icon name="warning" size={14} fill={1} className="flex-shrink-0 text-smat-red" />
                        <span className="text-smat-red font-bold text-[12px]">ยอด Invoice ไม่ตรงกับ QT กรุณาแก้ไขก่อนบันทึก</span>
                        <span className="font-mono text-smat-red text-[11px]">(ต่างกัน ฿{fmt(totalDiff)})</span>
                      </div>
                    )}
                    {missingCount > 0 && (
                      <div className="flex items-center gap-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-[8px]">
                        <Icon name="warning" size={14} fill={1} className="flex-shrink-0 text-smat-orange" />
                        <span className="text-smat-orange font-bold text-[11px]">มีรายการใน QT ที่ไม่มีใน Invoice จำนวน {missingCount} รายการ</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* ── Section 3: Billing Metadata ── */}
        {woId && (
          <Card className="mb-5">
            <CardHeader title="ข้อมูลใบวางบิล" />
            <CardBody>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">วันที่วางบิล</label>
                  <input type="date" {...register('billingDate')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">BillOne Reference</label>
                  <input {...register('billoneRef')} placeholder="BO-XXXXXX"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">หมายเหตุ</label>
                  <input {...register('notes')} placeholder="หมายเหตุเพิ่มเติม..."
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue" />
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* ── Bottom Buttons ── */}
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg">
            ยกเลิก
          </button>

          <div className="flex items-center gap-3">
            {!woId && <p className="text-[11px] text-smat-text3">กรุณาเลือก Work Order</p>}
            {woId && !approvedQt && !isQtLoading && <p className="text-[11px] text-smat-red font-semibold">ไม่พบ QT ที่อนุมัติแล้ว</p>}
            {totalsMismatch && <p className="text-[11px] text-smat-red font-semibold">ยอดไม่ตรงกับ QT</p>}
            <button type="button" onClick={handleSaveDraft}
              disabled={!canSave || saveDraftMut.isPending}
              className="flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-50 disabled:cursor-not-allowed transition-all">
              {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="save" size={15} />บันทึก Draft</>}
            </button>
            <button type="button" onClick={handlePreview}
              disabled={!canSave || !approvedQt || saveDraftMut.isPending}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
              {saveDraftMut.isPending ? 'กำลังบันทึก...' : <><Icon name="visibility" size={15} />ดูตัวอย่าง & ส่ง</>}
            </button>
          </div>
        </div>
      </form>

      {/* WO change confirmation */}
      {pendingWoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-[14px] shadow-smat-lg border border-smat-border w-[340px] p-6">
            <div className="flex items-center gap-2 mb-3">
              <Icon name="swap_horiz" size={20} fill={1} className="text-smat-orange" />
              <p className="text-[14px] font-bold text-smat-text">เปลี่ยน Work Order?</p>
            </div>
            <p className="text-[12px] text-smat-text2 mb-5">
              การเปลี่ยน WO จะล้างข้อมูล Draft ปัจจุบันทั้งหมด ยืนยันหรือไม่?
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setPendingWoId(null)}
                className="px-4 py-2 border border-smat-border2 rounded-[7px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg transition-all">
                ยกเลิก
              </button>
              <button onClick={() => applyWoChange(pendingWoId)}
                className="px-4 py-2 bg-smat-orange text-white rounded-[7px] text-[12px] font-bold hover:bg-orange-600 transition-all">
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreview && invoiceNumber && (
        <DocPreviewModal
          docNumber={invoiceNumber}
          docType="BILL"
          woNumber={undefined}
          plate={undefined}
          items={previewItems}
          grandTotal={invoiceTotal}
          subtotal={invoiceSubtotal}
          vatAmount={invoiceVat}
          documentUrl={docFileUrl}
          notes={watch('notes') || undefined}
          onEdit={() => setShowPreview(false)}
          onClose={() => setShowPreview(false)}
          onConfirm={handleConfirmSubmit}
          isSubmitting={submitDraftMut.isPending}
        />
      )}
    </>
  );
}
