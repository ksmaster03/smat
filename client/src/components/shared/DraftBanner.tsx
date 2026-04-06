import { useState } from 'react';
import { Icon } from '../ui/Icon.js';
import { DOC_TYPE_LABELS } from '../../lib/labels.js';

interface Draft {
  id: string;
  docNumber: string;
  woNumber: string;
  plate: string;
  grandTotal: number;
  updatedAt: string;
  docType: 'QT' | 'SUM' | 'BILL';
}

interface DraftBannerProps {
  drafts: Draft[];
  onOpen: (draft: Draft) => void;
  onDelete: (id: string) => void;
}

const DOC_COLOR: Record<string, string> = {
  QT:   'text-smat-green',
  SUM:  'text-purple-600',
  BILL: 'text-smat-blue',
};

const MAX_VISIBLE = 3;

export function DraftBanner({ drafts, onOpen, onDelete }: DraftBannerProps) {
  const [confirmId,  setConfirmId]  = useState<string | null>(null);
  const [showAll,    setShowAll]    = useState(false);

  if (drafts.length === 0) return null;

  const visible = showAll ? drafts : drafts.slice(0, MAX_VISIBLE);
  const hidden  = drafts.length - MAX_VISIBLE;

  return (
    <div className="mb-5 rounded-[12px] border border-yellow-200 bg-smat-orange-lt overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-yellow-200">
        <Icon name="draft" size={16} fill={1} className="text-smat-orange" />
        <p className="text-[12px] font-bold text-smat-orange flex-1">
          แบบร่างที่ยังไม่ได้ส่ง ({drafts.length})
        </p>
        <p className="text-[10px] text-smat-orange opacity-70">กลับมาแก้ไขหรือลบได้จากที่นี่</p>
      </div>

      {/* Draft rows */}
      <div className="divide-y divide-yellow-100">
        {visible.map(d => {
          const isConfirming = confirmId === d.id;
          const docColor = DOC_COLOR[d.docType] ?? 'text-smat-text';
          const docLabel = DOC_TYPE_LABELS[d.docType] ?? d.docType;

          return (
            <div key={d.id} className="flex items-center px-4 py-2.5 hover:bg-yellow-50 transition-all gap-3">
              {/* Doc type pill */}
              <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white border border-yellow-200 ${docColor} flex-shrink-0`}>
                {docLabel}
              </span>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-bold font-mono ${docColor}`}>{d.docNumber}</p>
                <p className="text-[10px] text-smat-text3">{d.woNumber} — {d.plate}</p>
              </div>

              {/* Amount */}
              <p className="text-[11px] font-mono font-semibold text-smat-orange flex-shrink-0">
                ฿{d.grandTotal.toLocaleString()}
              </p>

              {/* Date */}
              <p className="text-[9px] text-smat-text3 flex-shrink-0 hidden sm:block">
                {new Date(d.updatedAt).toLocaleDateString('th-TH')}
              </p>

              {/* Actions */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {isConfirming ? (
                  /* Inline delete confirmation */
                  <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-[6px] px-2 py-1">
                    <p className="text-[9px] font-bold text-smat-red">ลบแบบร่างนี้?</p>
                    <button
                      onClick={() => { onDelete(d.id); setConfirmId(null); }}
                      className="px-2 py-0.5 bg-smat-red text-white rounded-[4px] text-[9px] font-bold hover:bg-red-700 transition-all">
                      ลบ
                    </button>
                    <button
                      onClick={() => setConfirmId(null)}
                      className="px-2 py-0.5 border border-smat-border2 rounded-[4px] text-[9px] font-bold text-smat-text2 hover:bg-smat-bg transition-all">
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => onOpen(d)}
                      className="flex items-center gap-1 px-2.5 py-1 bg-smat-orange text-white rounded-[5px] text-[10px] font-bold hover:bg-orange-600 transition-all">
                      <Icon name="edit" size={12} />
                      เปิด
                    </button>
                    <button
                      onClick={() => setConfirmId(d.id)}
                      title="ลบแบบร่าง"
                      className="w-7 h-7 flex items-center justify-center rounded-[5px] text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all">
                      <Icon name="delete" size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Show more / less */}
      {hidden > 0 && (
        <button
          onClick={() => setShowAll(v => !v)}
          className="w-full py-2 text-[11px] font-semibold text-smat-orange hover:bg-yellow-50 transition-all border-t border-yellow-200 flex items-center justify-center gap-1">
          <Icon name={showAll ? 'expand_less' : 'expand_more'} size={14} />
          {showAll ? 'แสดงน้อยลง' : `ดูเพิ่มอีก ${hidden} รายการ`}
        </button>
      )}
    </div>
  );
}
