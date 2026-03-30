import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useJobTypes, useCreateJobType, useUpdateJobType, useToggleJobType, type JobType } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

const CATEGORIES = ['General','Emergency','Periodic','Claim'] as const;
const REQUIRES_QT_OPTS = [
  { value: 'always',      label: 'ทุกกรณี' },
  { value: 'above_5000',  label: 'ถ้า > ฿5,000' },
  { value: 'never',       label: 'ไม่บังคับ' },
];
const CATEGORY_LABELS: Record<string, string> = {
  General: 'ทั่วไป', Emergency: 'ฉุกเฉิน', Periodic: 'ตามระยะ', Claim: 'เคลม',
};
const CATEGORY_COLOR: Record<string, string> = {
  General:   'bg-smat-blue-lt text-smat-blue border-blue-200',
  Emergency: 'bg-red-50 text-smat-red border-red-200',
  Periodic:  'bg-smat-green-lt text-smat-green border-green-200',
  Claim:     'bg-purple-50 text-purple-700 border-purple-200',
};

const schema = z.object({
  code:        z.string().min(1, 'กรุณาใส่รหัส'),
  nameTh:      z.string().min(1, 'กรุณาใส่ชื่อไทย'),
  nameEn:      z.string().optional(),
  category:    z.enum(CATEGORIES),
  symptoms:    z.string().optional(),
  avgAmount:   z.coerce.number().nonnegative().optional(),
  requiresQt:  z.enum(['always','above_5000','never']),
});
type FormData = z.infer<typeof schema>;

function JobTypeForm({
  initial, onSave, onCancel, isLoading,
}: {
  initial?: JobType;
  onSave: (d: FormData) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          code:       initial.code,
          nameTh:     initial.name_th,
          nameEn:     initial.name_en ?? '',
          category:   initial.category,
          symptoms:   initial.symptoms ?? '',
          avgAmount:  initial.avg_amount ?? 0,
          requiresQt: initial.requires_qt,
        }
      : { category: 'General', requiresQt: 'above_5000' },
  });

  return (
    <form onSubmit={handleSubmit(onSave)}>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        <div>
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">รหัส</label>
          <input {...register('code')} placeholder="JT-006" disabled={!!initial}
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal disabled:bg-smat-bg disabled:text-smat-text3" />
          {errors.code && <p className="text-[10px] text-smat-red mt-0.5">{errors.code.message}</p>}
        </div>
        <div>
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่อไทย</label>
          <input {...register('nameTh')} placeholder="ตรวจเช็คตามระยะ"
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
          {errors.nameTh && <p className="text-[10px] text-smat-red mt-0.5">{errors.nameTh.message}</p>}
        </div>
        <div>
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่ออังกฤษ</label>
          <input {...register('nameEn')} placeholder="Periodic Service"
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">หมวดหมู่</label>
          <select {...register('category')}
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
            {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]} ({c})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ยอดเฉลี่ย (฿)</label>
          <input type="number" {...register('avgAmount')} placeholder="0"
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">บังคับใบเสนอราคา</label>
          <select {...register('requiresQt')}
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
            {REQUIRES_QT_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">อาการ / คำอธิบาย (ไม่บังคับ)</label>
          <input {...register('symptoms')} placeholder="เช่น เปลี่ยนน้ำมัน + ไส้กรอง..."
            className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={isLoading}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
          {isLoading ? 'กำลังบันทึก...' : initial ? 'อัปเดต' : 'บันทึก'}
        </button>
        <button type="button" onClick={onCancel}
          className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
          ยกเลิก
        </button>
      </div>
    </form>
  );
}

export function JobTypesAdmin() {
  const [showCreate, setShowCreate] = useState(false);
  const [editId,     setEditId]     = useState<string | null>(null);
  const [search,     setSearch]     = useState('');
  const [catFilter,  setCatFilter]  = useState<string>('');

  const { data: types = [], isLoading } = useJobTypes(false);
  const create = useCreateJobType();
  const update = useUpdateJobType();
  const toggle = useToggleJobType();

  const filtered = types.filter(t => {
    const matchSearch = !search
      || t.name_th.toLowerCase().includes(search.toLowerCase())
      || t.code.toLowerCase().includes(search.toLowerCase());
    const matchCat = !catFilter || t.category === catFilter;
    return matchSearch && matchCat;
  });

  const handleCreate = (d: FormData) => {
    create.mutate(
      { code: d.code, nameTh: d.nameTh, nameEn: d.nameEn || undefined,
        category: d.category, symptoms: d.symptoms || undefined,
        avgAmount: d.avgAmount, requiresQt: d.requiresQt },
      { onSuccess: () => setShowCreate(false) },
    );
  };

  const handleUpdate = (id: string) => (d: FormData) => {
    update.mutate(
      { id, nameTh: d.nameTh, nameEn: d.nameEn || undefined,
        category: d.category, symptoms: d.symptoms || undefined,
        avgAmount: d.avgAmount, requiresQt: d.requiresQt },
      { onSuccess: () => setEditId(null) },
    );
  };

  const editingType = editId ? types.find(t => t.id === editId) : undefined;

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">ประเภทงาน (Job Types)</h1>
          <p className="text-[13px] text-smat-text2">{types.filter(t => t.is_active).length} ประเภทที่เปิดใช้งาน / {types.length} ทั้งหมด</p>
        </div>
        <button
          onClick={() => { setShowCreate(v => !v); setEditId(null); }}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700"
        >
          {showCreate ? '✕ ยกเลิก' : '+ เพิ่มประเภทงาน'}
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <Card className="mb-5">
          <CardHeader title="เพิ่มประเภทงานใหม่" />
          <CardBody>
            <JobTypeForm
              onSave={handleCreate}
              onCancel={() => setShowCreate(false)}
              isLoading={create.isPending}
            />
          </CardBody>
        </Card>
      )}

      {/* Edit Form */}
      {editId && editingType && (
        <Card className="mb-5 border-2 border-smat-teal">
          <CardHeader title={`แก้ไข: ${editingType.name_th}`} />
          <CardBody>
            <JobTypeForm
              initial={editingType}
              onSave={handleUpdate(editId)}
              onCancel={() => setEditId(null)}
              isLoading={update.isPending}
            />
          </CardBody>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardHeader
          title={`ประเภทงานทั้งหมด (${filtered.length})`}
          action={
            <div className="flex items-center gap-2">
              <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
                className="border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
                <option value="">ทุกหมวด</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="ค้นหา..."
                className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-32 outline-none focus:border-smat-teal" />
            </div>
          }
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['รหัส','ชื่อ (TH / EN)','หมวด','ยอดเฉลี่ย','บังคับ QT','สถานะ',''].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(t => (
                    <tr key={t.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!t.is_active ? 'opacity-40' : ''}`}>
                      <td className="px-4 py-3 font-mono text-[11px] text-smat-teal">{t.code}</td>
                      <td className="px-4 py-3">
                        <p className="text-[12px] font-semibold text-smat-text">{t.name_th}</p>
                        {t.name_en && <p className="text-[10px] text-smat-text3">{t.name_en}</p>}
                        {t.symptoms && <p className="text-[10px] text-smat-text3 italic mt-0.5 truncate max-w-[200px]">{t.symptoms}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${CATEGORY_COLOR[t.category] ?? ''}`}>
                          {CATEGORY_LABELS[t.category] ?? t.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {t.avg_amount ? `฿${Number(t.avg_amount).toLocaleString()}` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          t.requires_qt === 'always'     ? 'bg-smat-blue-lt text-smat-blue border-blue-200' :
                          t.requires_qt === 'above_5000' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                          'bg-smat-bg text-smat-text3 border-smat-border'
                        }`}>
                          {REQUIRES_QT_OPTS.find(o => o.value === t.requires_qt)?.label ?? t.requires_qt}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggle.mutate({ id: t.id, isActive: !t.is_active })}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                            t.is_active
                              ? 'bg-smat-green-lt text-smat-green border-green-200'
                              : 'bg-smat-red-lt text-smat-red border-red-200'
                          }`}
                        >
                          {t.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => { setEditId(t.id); setShowCreate(false); }}
                          className="text-[11px] font-bold text-smat-teal hover:underline"
                        >
                          แก้ไข
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
