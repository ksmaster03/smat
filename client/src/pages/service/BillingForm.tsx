import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  useCreateBilling,
  useBillingList,
  useMarkPaid,
  useApprovedQtForBilling,
  type ApprovedQtForBilling,
} from '../../hooks/useBilling.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';

// ── Types ──────────────────────────────────────────────────────────────────────

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

interface FormData {
  invoiceNumber: string;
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
  approved:           { label: 'อนุมัติแล้ว',          cls: 'bg-green-100 text-green-700 border-green-300' },
  partially_approved: { label: 'อนุมัติบางส่วน',       cls: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

type RowStatus = 'match' | 'diff' | 'missing';

function computeRowStatus(
  qtItem: ApprovedQtForBilling['items'][number],
  invoiceItem: InvoiceItem | undefined,
): RowStatus {
  if (!invoiceItem) return 'missing';
  const qty = Number(invoiceItem.quantity) || 0;
  const price = Number(invoiceItem.unitPrice) || 0;
  if (qty === Number(qtItem.quantity) && Math.abs(price - Number(qtItem.unit_price)) < 0.01) {
    return 'match';
  }
  return 'diff';
}

function fmt(n: number) {
  return n.toLocaleString('th-TH', { minimumFractionDigits: 2 });
}

// ── AI Upload Card ─────────────────────────────────────────────────────────────

function AiUploadCard({
  aiFile, aiAnalyzed, aiSuccess, aiWarnings, isAiLoading, currentConfidence,
  onFileChange, onAnalyze,
}: {
  aiFile: File | null;
  aiAnalyzed: boolean;
  aiSuccess: string;
  aiWarnings: string[];
  isAiLoading: boolean;
  currentConfidence: number;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: () => void;
}) {
  return (
    <Card>
      <CardHeader title="อัปโหลด Invoice (ไม่บังคับ)" />
      <CardBody>
        <div
          className="border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-blue hover:bg-blue-50 transition-all"
          onClick={() => !isAiLoading && document.getElementById('billing-file')?.click()}
        >
          {isAiLoading ? (
            <div>
              <p className="text-2xl mb-2 animate-pulse">🤖</p>
              <p className="text-[13px] font-bold text-smat-blue">AI กำลังวิเคราะห์ Invoice...</p>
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
              <p className="text-3xl mb-2">🧾</p>
              <p className="text-[13px] font-bold text-smat-text mb-1">คลิกเพื่ออัปโหลด Invoice</p>
              <p className="text-[11px] text-smat-text3">PDF หรือ JPEG / PNG / WebP (สูงสุด 10MB)</p>
            </div>
          )}
          <input id="billing-file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={onFileChange} />
        </div>
        {aiFile && !aiAnalyzed && !isAiLoading && (
          <button
            type="button"
            onClick={onAnalyze}
            className="mt-3 w-full py-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 transition-all"
          >
            🤖 วิเคราะห์ Invoice ด้วย AI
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

// ── Main Component ─────────────────────────────────────────────────────────────

export function BillingForm() {
  const navigate = useNavigate();
  const createBilling = useCreateBilling();
  const markPaid = useMarkPaid();
  const { data: billingList = [] } = useBillingList();
  const analyzeQt = useAnalyzeQuotation();

  // WO & QT state
  const [woId, setWoId] = useState<string>('');
  const { data: approvedQt, isLoading: isQtLoading } = useApprovedQtForBilling(woId || undefined);

  // AI state
  const [aiFile, setAiFile] = useState<File | null>(null);
  const [aiAnalyzed, setAiAnalyzed] = useState(false);
  const [aiSuccess, setAiSuccess] = useState('');
  const [aiWarnings, setAiWarnings] = useState<string[]>([]);
  const [aiConfidence, setAiConfidence] = useState(0);
  const [docFileUrl, setDocFileUrl] = useState<string | null>(null);

  // Form
  const { register, control, handleSubmit, watch, setValue, reset } = useForm<FormData>({
    defaultValues: {
      invoiceNumber: '',
      billingDate: new Date().toISOString().split('T')[0],
      billoneRef: '',
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');
  const watchInvoiceNumber = watch('invoiceNumber');

  // When WO changes, reset items to QT template if QT is loaded
  const handleWoChange = (id: string) => {
    setWoId(id);
    // Reset items when WO changes - will be populated after QT loads
    replace([{ description: '', quantity: 1, unitPrice: 0 }]);
    reset({
      invoiceNumber: '',
      billingDate: new Date().toISOString().split('T')[0],
      billoneRef: '',
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
    });
  };

  // When QT loads, populate invoice items from QT items
  const [qtPopulated, setQtPopulated] = useState<string | null>(null);
  if (approvedQt && approvedQt.id !== qtPopulated) {
    setQtPopulated(approvedQt.id);
    replace(
      approvedQt.items.map(qi => ({
        description: qi.description,
        quantity: Number(qi.quantity),
        unitPrice: Number(qi.unit_price),
      }))
    );
  }

  // Reset qtPopulated when WO changes
  if (!woId && qtPopulated) {
    setQtPopulated(null);
  }

  // AI handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAiFile(file);
    setAiSuccess(''); setAiWarnings([]); setAiConfidence(0); setAiAnalyzed(false); setDocFileUrl(null);
  };

  const handleAnalyze = async () => {
    if (!aiFile) return;
    setAiWarnings([]); setAiSuccess('');
    try {
      const result = await analyzeQt.mutateAsync(aiFile);
      setAiConfidence(result.confidence);
      setAiWarnings(result.warnings ?? []);
      setAiAnalyzed(true);
      if (result.fileUrl) setDocFileUrl(result.fileUrl);
      if (result.confidence === 0) return;
      if (result.items?.length > 0) {
        replace(result.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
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
  const invoiceVat = invoiceSubtotal * 0.07;
  const invoiceTotal = invoiceSubtotal + invoiceVat;

  const qtGrandTotal = approvedQt ? Number(approvedQt.grand_total) : 0;
  const totalDiff = approvedQt ? Math.abs(invoiceTotal - qtGrandTotal) : 0;
  const totalsMismatch = approvedQt ? totalDiff > 1 : false;

  // Missing items count
  const qtItemCount = approvedQt?.items?.length ?? 0;
  const invoiceItemCount = watchItems.length;
  const missingCount = Math.max(0, qtItemCount - invoiceItemCount);

  // Submit disabled conditions
  const isDisabled =
    !woId ||
    !approvedQt ||
    totalsMismatch ||
    !watchInvoiceNumber ||
    createBilling.isPending;

  const onSubmit = (data: FormData) => {
    const amountExclVat = data.items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
    const vatAmount = amountExclVat * 0.07;
    const totalInclVat = amountExclVat + vatAmount;

    createBilling.mutate(
      {
        workOrderId: woId,
        invoiceNumber: data.invoiceNumber,
        billingDate: data.billingDate,
        billoneRef: data.billoneRef || undefined,
        notes: data.notes || undefined,
        amountExclVat,
        vatAmount,
        totalInclVat,
        qtId: approvedQt?.id,
        invoiceItems: data.items.map(i => ({
          description: i.description,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
          totalPrice: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
        })),
        documentUrl: docFileUrl ?? undefined,
      },
      {
        onSuccess: () => navigate('/service'),
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          alert(`บันทึกไม่สำเร็จ: ${msg ?? 'เกิดข้อผิดพลาด กรุณาลองใหม่'}`);
        },
      }
    );
  };

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">รับวางบิล</h1>
      <p className="text-[13px] text-smat-text2 mb-5">เปรียบเทียบ Invoice กับ QT ที่อนุมัติแล้ว และบันทึกรับวางบิล</p>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* ── Section 1: WO + AI Upload ── */}
        <div className="grid grid-cols-2 gap-5 mb-5">
          {/* Left: WO selector + QT preview + Billing list */}
          <div className="space-y-4">
            <Card>
              <CardHeader title="เลือก Work Order" />
              <CardBody>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
                <WoSearchBox
                  value={woId}
                  onChange={handleWoChange}
                  placeholder="🔍  ค้นหา WO, ทะเบียน, ลูกค้า..."
                />

                {/* QT Preview */}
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
                      <div className="p-3 bg-red-50 border border-red-200 rounded-[8px]">
                        <p className="text-[12px] font-semibold text-smat-red">⚠ ไม่พบ QT ที่อนุมัติแล้วสำหรับ WO นี้</p>
                        <p className="text-[11px] text-smat-text3 mt-0.5">กรุณาตรวจสอบสถานะ QT ก่อนรับวางบิล</p>
                      </div>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>

            {/* Billing List (smaller) */}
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
                            <button
                              type="button"
                              onClick={() => markPaid.mutate(br.id)}
                              className="text-[9px] font-bold text-white bg-smat-green px-2 py-1 rounded-[4px] hover:bg-green-700"
                            >
                              ชำระ
                            </button>
                          )}
                          {br.paid_at && <span className="text-[9px] font-bold text-smat-green">✓</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          {/* Right: AI Upload */}
          <AiUploadCard
            aiFile={aiFile}
            aiAnalyzed={aiAnalyzed}
            aiSuccess={aiSuccess}
            aiWarnings={aiWarnings}
            isAiLoading={analyzeQt.isPending}
            currentConfidence={aiConfidence}
            onFileChange={handleFileChange}
            onAnalyze={handleAnalyze}
          />
        </div>

        {/* ── Section 2: Comparison Table ── */}
        {woId && approvedQt && (
          <Card className="mb-5">
            <CardHeader
              title="เปรียบเทียบ QT vs Invoice"
              action={
                <button
                  type="button"
                  onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}
                  className="text-[11px] font-bold text-smat-blue hover:underline"
                >
                  + เพิ่มรายการ Invoice
                </button>
              }
            />
            <CardBody className="p-0">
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
                    {/* Render rows based on max(qtItems, invoiceItems) */}
                    {Array.from({ length: Math.max(qtItemCount, invoiceItemCount) }).map((_, i) => {
                      const qtItem = approvedQt.items[i];
                      const invField = fields[i];
                      const invWatch = watchItems[i];
                      const status: RowStatus = qtItem ? computeRowStatus(qtItem, invWatch) : 'diff';
                      const invTotal = (Number(invWatch?.quantity) || 0) * (Number(invWatch?.unitPrice) || 0);

                      return (
                        <tr key={invField?.id ?? `qt-only-${i}`} className="border-b border-smat-border last:border-0 hover:bg-smat-bg/50">
                          <td className="px-3 py-2 text-smat-text3 font-mono">{i + 1}</td>

                          {/* QT side */}
                          {qtItem ? (
                            <>
                              <td className="px-3 py-2 text-smat-text max-w-[160px]">
                                <span className="line-clamp-2">{qtItem.description}</span>
                              </td>
                              <td className="px-3 py-2 text-right font-mono">{Number(qtItem.quantity)}</td>
                              <td className="px-3 py-2 text-right font-mono">฿{fmt(Number(qtItem.unit_price))}</td>
                              <td className="px-3 py-2 text-right font-mono font-semibold">฿{fmt(Number(qtItem.total_price))}</td>
                            </>
                          ) : (
                            <>
                              <td colSpan={4} className="px-3 py-2 text-smat-text3 italic text-center text-[10px]">— ไม่มีใน QT —</td>
                            </>
                          )}

                          {/* Status badge */}
                          <td className="px-3 py-2 text-center">
                            {status === 'match' && (
                              <span className="inline-block px-1.5 py-0.5 bg-green-100 text-green-700 border border-green-300 rounded-full text-[10px] font-bold">✓</span>
                            )}
                            {status === 'diff' && (
                              <span className="inline-block px-1.5 py-0.5 bg-orange-100 text-smat-orange border border-orange-300 rounded-full text-[10px] font-bold">⚠</span>
                            )}
                            {status === 'missing' && (
                              <span className="inline-block px-1.5 py-0.5 bg-red-100 text-smat-red border border-red-300 rounded-full text-[10px] font-bold">✗</span>
                            )}
                          </td>

                          {/* Invoice editable side */}
                          {invField ? (
                            <>
                              <td className="px-3 py-2">
                                <input
                                  {...register(`items.${i}.description`)}
                                  className="w-full border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] outline-none focus:border-smat-blue"
                                  placeholder="รายการ..."
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  {...register(`items.${i}.quantity`)}
                                  type="number" step="0.1" min="0"
                                  className="w-full border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none focus:border-smat-blue text-right"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  {...register(`items.${i}.unitPrice`)}
                                  type="number" step="0.01" min="0"
                                  className="w-full border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none focus:border-smat-blue text-right"
                                />
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold text-[11px]">
                                ฿{fmt(invTotal)}
                              </td>
                              <td className="px-3 py-2">
                                {fields.length > 1 && (
                                  <button type="button" onClick={() => remove(i)} className="text-smat-text3 hover:text-smat-red text-[12px]">✕</button>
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

              {/* Totals comparison */}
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
                      <span className="px-3 py-1 bg-green-100 text-green-700 border border-green-300 rounded-full text-[11px] font-bold">✓ ยอดตรงกัน</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {totalsMismatch && (
                      <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-[8px]">
                        <span className="text-smat-red font-bold text-[12px]">⚠ ยอด Invoice ไม่ตรงกับ QT กรุณาแก้ไขก่อนบันทึก</span>
                        <span className="font-mono text-smat-red text-[11px]">(ต่างกัน ฿{fmt(totalDiff)})</span>
                      </div>
                    )}
                    {missingCount > 0 && (
                      <div className="flex items-center gap-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-[8px]">
                        <span className="text-smat-orange font-bold text-[11px]">⚠ มีรายการใน QT ที่ไม่มีใน Invoice จำนวน {missingCount} รายการ</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* ── Section 3: Invoice Metadata ── */}
        {woId && approvedQt && (
          <Card className="mb-5">
            <CardHeader title="ข้อมูลใบวางบิล" />
            <CardBody>
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">เลขที่ใบแจ้งหนี้ *</label>
                  <input
                    {...register('invoiceNumber')}
                    placeholder="INV-2026-XXXX"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">วันที่วางบิล</label>
                  <input
                    type="date"
                    {...register('billingDate')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">BillOne Reference</label>
                  <input
                    {...register('billoneRef')}
                    placeholder="BO-XXXXXX"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">หมายเหตุ</label>
                  <input
                    {...register('notes')}
                    placeholder="หมายเหตุเพิ่มเติม..."
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue"
                  />
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* ── Bottom Buttons ── */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg"
          >
            ยกเลิก
          </button>

          <div className="flex items-center gap-3">
            {!woId && (
              <p className="text-[11px] text-smat-text3">กรุณาเลือก Work Order</p>
            )}
            {woId && !approvedQt && !isQtLoading && (
              <p className="text-[11px] text-smat-red font-semibold">ไม่พบ QT ที่อนุมัติแล้ว</p>
            )}
            {totalsMismatch && (
              <p className="text-[11px] text-smat-red font-semibold">ยอดไม่ตรงกับ QT</p>
            )}
            <button
              type="submit"
              disabled={isDisabled}
              className="px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {createBilling.isPending ? 'กำลังบันทึก...' : '🧾 บันทึกรับวางบิล'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
