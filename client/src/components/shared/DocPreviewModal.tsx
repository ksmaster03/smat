import { Icon } from '../ui/Icon.js';

interface PreviewItem {
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
}

interface DocPreviewModalProps {
  docNumber: string;
  docType: 'QT' | 'SUM' | 'BILL';
  woNumber?: string;
  plate?: string;
  customerName?: string;
  items?: PreviewItem[];
  grandTotal: number;
  vatAmount?: number;
  subtotal?: number;
  documentUrl?: string | null;
  notes?: string;
  onConfirm: () => void;
  onEdit: () => void;
  onClose: () => void;
  isSubmitting?: boolean;
}

const DOC_LABELS: Record<string, string> = {
  QT: 'ใบเสนอราคา', SUM: 'ใบสรุปยอด', BILL: 'ใบวางบิล',
};

export function DocPreviewModal({
  docNumber, docType, woNumber, plate, customerName,
  items = [], grandTotal, vatAmount, subtotal, documentUrl, notes,
  onConfirm, onEdit, onClose, isSubmitting,
}: DocPreviewModalProps) {
  const docLabel = DOC_LABELS[docType] ?? docType;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-[16px] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-smat-border bg-smat-bg rounded-t-[16px]">
          <div>
            <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{docLabel}</p>
            <p className="font-display text-[17px] font-bold text-smat-text">{docNumber}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-smat-border transition-all">
            <Icon name="close" size={18} className="text-smat-text2" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* WO Info */}
          {(woNumber || plate) && (
            <div className="grid grid-cols-2 gap-3">
              {woNumber && (
                <div className="bg-smat-bg rounded-[8px] px-3 py-2">
                  <p className="text-[9px] font-bold text-smat-text3 uppercase tracking-wider mb-0.5">เลขที่ใบงาน</p>
                  <p className="text-[12px] font-mono font-semibold text-smat-blue">{woNumber}</p>
                </div>
              )}
              {plate && (
                <div className="bg-smat-bg rounded-[8px] px-3 py-2">
                  <p className="text-[9px] font-bold text-smat-text3 uppercase tracking-wider mb-0.5">ทะเบียน</p>
                  <p className="text-[12px] font-semibold">{plate} {customerName ? `— ${customerName}` : ''}</p>
                </div>
              )}
            </div>
          )}

          {/* Items */}
          {items.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-2">รายการ</p>
              <div className="border border-smat-border rounded-[8px] overflow-hidden">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-smat-bg border-b border-smat-border">
                      <th className="px-3 py-2 text-left text-smat-text3 font-bold">รายการ</th>
                      <th className="px-3 py-2 text-right text-smat-text3 font-bold">จำนวน</th>
                      <th className="px-3 py-2 text-right text-smat-text3 font-bold">ราคา/หน่วย</th>
                      <th className="px-3 py-2 text-right text-smat-text3 font-bold">รวม</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, i) => (
                      <tr key={i} className="border-b border-smat-border last:border-0">
                        <td className="px-3 py-2 text-smat-text">{item.description}</td>
                        <td className="px-3 py-2 text-right text-smat-text2">{item.quantity}</td>
                        <td className="px-3 py-2 text-right font-mono text-smat-text2">฿{item.unitPrice.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-smat-text">
                          ฿{(item.lineTotal ?? item.quantity * item.unitPrice).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Totals */}
          <div className="bg-smat-bg rounded-[8px] p-3 space-y-1.5 text-[12px]">
            {subtotal != null && (
              <div className="flex justify-between text-smat-text2">
                <span>ยอดก่อน VAT</span>
                <span className="font-mono">฿{subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            {vatAmount != null && (
              <div className="flex justify-between text-smat-text2">
                <span>VAT 7%</span>
                <span className="font-mono">฿{vatAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-smat-text border-t border-smat-border pt-1.5 mt-1.5">
              <span>ยอดรวมสุทธิ</span>
              <span className="font-mono text-[14px] text-smat-green">฿{grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          {/* Notes */}
          {notes && (
            <div>
              <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">หมายเหตุ</p>
              <p className="text-[12px] text-smat-text2 bg-smat-bg rounded-[8px] px-3 py-2">{notes}</p>
            </div>
          )}

          {/* Document file preview */}
          {documentUrl && (
            <div>
              <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-2">เอกสารแนบ</p>
              {documentUrl.match(/\.(jpg|jpeg|png|webp|gif)$/i) ? (
                <img src={documentUrl} alt="document" className="rounded-[8px] border border-smat-border max-h-48 object-contain w-full" />
              ) : (
                <a href={documentUrl} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 p-3 border border-smat-border rounded-[8px] hover:bg-smat-bg text-[12px] text-smat-blue hover:underline transition-all">
                  <Icon name="picture_as_pdf" size={18} fill={1} className="text-smat-red" />
                  ดูเอกสาร PDF
                  <Icon name="open_in_new" size={13} className="ml-auto text-smat-text3" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 border-t border-smat-border flex gap-2 justify-end bg-white rounded-b-[16px]">
          <button onClick={onEdit}
            className="flex items-center gap-1.5 px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg transition-all">
            <Icon name="edit" size={14} />
            แก้ไข
          </button>
          <button onClick={onClose}
            className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg transition-all">
            ปิด
          </button>
          <button onClick={onConfirm} disabled={isSubmitting}
            className="flex items-center gap-1.5 px-5 py-2 bg-smat-green text-white rounded-[8px] text-[12px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
            <Icon name="send" size={14} fill={1} />
            {isSubmitting ? 'กำลังส่ง...' : 'ยืนยันส่งเอกสาร'}
          </button>
        </div>
      </div>
    </div>
  );
}
