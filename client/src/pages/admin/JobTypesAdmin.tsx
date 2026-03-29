import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useJobTypes, useCreateJobType, useToggleJobType } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

const schema = z.object({
  code:               z.string().min(1, 'กรุณาใส่รหัส'),
  name_th:            z.string().min(1, 'กรุณาใส่ชื่อไทย'),
  name_en:            z.string().optional(),
  requires_qt:        z.boolean().default(true),
  auto_approve_under: z.coerce.number().nonnegative().default(0),
  is_active:          z.boolean().default(true),
});
type FormData = z.infer<typeof schema>;

export function JobTypesAdmin() {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch]     = useState('');

  const { data: types = [], isLoading } = useJobTypes();
  const create = useCreateJobType();
  const toggle = useToggleJobType();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { requires_qt: true, auto_approve_under: 0, is_active: true },
  });

  const filtered = types.filter(t =>
    !search || t.name_th.includes(search) || t.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">ประเภทงาน</h1>
          <p className="text-[13px] text-smat-text2">{types.length} ประเภทงาน</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700"
        >
          + เพิ่มประเภท
        </button>
      </div>

      {showForm && (
        <Card className="mb-5">
          <CardHeader title="เพิ่มประเภทงานใหม่" />
          <CardBody>
            <form onSubmit={handleSubmit(d => create.mutate(
              { ...d, name_en: d.name_en ?? null, is_active: d.is_active },
              { onSuccess: () => { setShowForm(false); reset(); } }
            ))}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">รหัส</label>
                  <input {...register('code')} placeholder="JT-001"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.code && <p className="text-[10px] text-smat-red mt-0.5">{errors.code.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่อไทย</label>
                  <input {...register('name_th')} placeholder="ตรวจเช็คตามระยะ"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.name_th && <p className="text-[10px] text-smat-red mt-0.5">{errors.name_th.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่ออังกฤษ</label>
                  <input {...register('name_en')} placeholder="Periodic Service"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Auto-approve ถ้า ≤ (฿)</label>
                  <input type="number" {...register('auto_approve_under')}
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" />
                  <p className="text-[9px] text-smat-text3 mt-0.5">0 = ต้องอนุมัติทุกกรณี</p>
                </div>
              </div>
              <div className="flex items-center gap-5 mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('requires_qt')} className="w-4 h-4 accent-smat-teal" />
                  <span className="text-[12px] font-semibold">ต้องมีใบเสนอราคา (QT)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('is_active')} className="w-4 h-4 accent-smat-teal" />
                  <span className="text-[12px] font-semibold">เปิดใช้งาน</span>
                </label>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={create.isPending}
                  className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
                  {create.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); reset(); }}
                  className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                  ยกเลิก
                </button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title={`ประเภทงานทั้งหมด (${filtered.length})`}
          action={
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ค้นหา..."
              className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-36 outline-none focus:border-smat-teal" />
          }
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[560px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['รหัส','ชื่อ (TH)','ชื่อ (EN)','ต้องมี QT','Auto-approve ≤','สถานะ'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!t.is_active ? 'opacity-40' : ''}`}>
                    <td className="px-4 py-3 font-mono text-[11px] text-smat-teal">{t.code}</td>
                    <td className="px-4 py-3 text-[12px] font-semibold">{t.name_th}</td>
                    <td className="px-4 py-3 text-[11px] text-smat-text2">{t.name_en ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        t.requires_qt
                          ? 'bg-smat-blue-lt text-smat-blue border-blue-200'
                          : 'bg-smat-bg text-smat-text3 border-smat-border'
                      }`}>
                        {t.requires_qt ? 'ใช่' : 'ไม่ใช่'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {t.auto_approve_under > 0 ? `฿${Number(t.auto_approve_under).toLocaleString()}` : '—'}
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
