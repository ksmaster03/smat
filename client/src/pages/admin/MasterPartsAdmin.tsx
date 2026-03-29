import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

interface MasterPart {
  id: string; code: string; name_th: string; name_en: string | null;
  brand: string; part_type: string; price_min: number; price_max: number;
  unit: string | null; is_active: boolean;
}

const schema = z.object({
  code:      z.string().min(1, 'กรุณาใส่รหัส'),
  nameTh:    z.string().min(1, 'กรุณาใส่ชื่อไทย'),
  nameEn:    z.string().optional(),
  brand:     z.string().default('All'),
  partType:  z.enum(['OEM','Genuine','Aftermarket','Labor']),
  priceMin:  z.coerce.number().nonnegative(),
  priceMax:  z.coerce.number().nonnegative(),
  unit:      z.string().optional(),
});
type FormData = z.infer<typeof schema>;

const TYPE_VARIANT: Record<string, 'blue'|'green'|'orange'|'gray'> = {
  OEM: 'blue', Genuine: 'green', Aftermarket: 'orange', Labor: 'gray'
};

export function MasterPartsAdmin() {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const qc = useQueryClient();

  const { data: parts = [] } = useQuery({
    queryKey: ['master-parts', search],
    queryFn: () => api.get('/master-parts', { params: search ? { search } : {} }).then(r => r.data.data as MasterPart[]),
  });

  const create = useMutation({
    mutationFn: (d: FormData) => api.post('/master-parts', d).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['master-parts'] }); setShowForm(false); reset(); },
  });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/master-parts/${id}`, { isActive }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['master-parts'] }),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { brand: 'All', partType: 'OEM', priceMin: 0, priceMax: 0 },
  });

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">Master Price List</h1>
          <p className="text-[13px] text-smat-text2">{parts.length} รายการอะไหล่ / ค่าแรง</p>
        </div>
        <button onClick={() => setShowForm(v => !v)}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700">
          + เพิ่มรายการ
        </button>
      </div>

      {showForm && (
        <Card className="mb-5">
          <CardHeader title="เพิ่มรายการใหม่" />
          <CardBody>
            <form onSubmit={handleSubmit(d => create.mutate(d))}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {[
                  { name: 'code' as const,   label: 'รหัส',        placeholder: 'PT-0001' },
                  { name: 'nameTh' as const, label: 'ชื่อไทย',      placeholder: 'กรองน้ำมัน' },
                  { name: 'nameEn' as const, label: 'ชื่ออังกฤษ',   placeholder: 'Oil Filter' },
                  { name: 'unit' as const,   label: 'หน่วย',        placeholder: 'ชิ้น/ลิตร' },
                ].map(f => (
                  <div key={f.name}>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{f.label}</label>
                    <input {...register(f.name)} placeholder={f.placeholder}
                      className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                    {errors[f.name] && <p className="text-[10px] text-smat-red mt-0.5">{(errors[f.name] as { message?: string })?.message}</p>}
                  </div>
                ))}
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ประเภท</label>
                  <select {...register('partType')} className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
                    {['OEM','Genuine','Aftermarket','Labor'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">แบรนด์</label>
                  <select {...register('brand')} className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
                    {['All','Toyota','Honda','Mazda','Nissan','Suzuki'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ราคาต่ำสุด (฿)</label>
                  <input type="number" {...register('priceMin')}
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ราคาสูงสุด (฿)</label>
                  <input type="number" {...register('priceMax')}
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={create.isPending}
                  className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
                  {create.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                  ยกเลิก
                </button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader title="รายการ Master Price"
          action={
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ค้นหา..."
              className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-44 outline-none focus:border-smat-teal" />
          }
        />
        <CardBody className="p-0">
          <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-smat-bg border-b border-smat-border">
                {['รหัส','ชื่อ (TH)','ประเภท','แบรนด์','ราคา (min-max)','หน่วย','สถานะ'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parts.map(p => (
                <tr key={p.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!p.is_active ? 'opacity-40' : ''}`}>
                  <td className="px-4 py-3 font-mono text-[11px] text-smat-blue">{p.code}</td>
                  <td className="px-4 py-3 text-[12px] font-semibold">{p.name_th}</td>
                  <td className="px-4 py-3"><Badge variant={TYPE_VARIANT[p.part_type] ?? 'gray'}>{p.part_type}</Badge></td>
                  <td className="px-4 py-3 text-[11px] text-smat-text2">{p.brand}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    ฿{Number(p.price_min).toLocaleString()} – ฿{Number(p.price_max).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-smat-text3">{p.unit ?? '—'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggle.mutate({ id: p.id, isActive: !p.is_active })}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                        p.is_active ? 'bg-smat-green-lt text-smat-green border-green-200' : 'bg-smat-red-lt text-smat-red border-red-200'
                      }`}>
                      {p.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
