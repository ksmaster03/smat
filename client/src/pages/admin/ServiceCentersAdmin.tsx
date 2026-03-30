import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

interface ServiceCenter {
  id: string; code: string; name_th: string; brand: string; tier: string;
  phone: string|null; email: string|null; address: string|null;
  maps_url: string|null; lat: number|null; lng: number|null;
  open_hours: string|null; google_rating: number|null;
  is_active: boolean; wo_count: number; user_name: string|null;
}

interface ScEditState {
  nameTh: string; brand: string; tier: 'A'|'B'|'C';
  phone: string; email: string; address: string;
  mapsUrl: string; lat: string; lng: string;
  openHours: string; googleRating: string;
}

const schema = z.object({
  nameTh:  z.string().min(1),
  code:    z.string().min(1),
  brand:   z.enum(['Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Other']),
  tier:    z.enum(['A','B','C']).default('B'),
  phone:   z.string().optional(),
  email:   z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

const TIER_STYLES: Record<string, string> = {
  A: 'bg-smat-blue-lt text-smat-blue border-blue-200',
  B: 'bg-smat-teal-lt text-smat-teal border-cyan-200',
  C: 'bg-smat-bg text-smat-text2 border-smat-border',
};

const INPUT_CLS = 'border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal w-full';

export function ServiceCentersAdmin() {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string|null>(null);
  const [editState, setEditState] = useState<ScEditState|null>(null);
  const qc = useQueryClient();

  const { data: centers = [], isLoading } = useQuery({
    queryKey: ['service-centers', search],
    queryFn: () => api.get('/service-centers', { params: search ? { search } : {} }).then(r => r.data.data as ServiceCenter[]),
  });

  const create = useMutation({
    mutationFn: (d: FormData) => api.post('/service-centers', d).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['service-centers'] }); setShowForm(false); reset(); },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/service-centers/${id}`, { isActive }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['service-centers'] }),
  });

  const updateCenter = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ScEditState> }) =>
      api.patch(`/service-centers/${id}`, {
        nameTh: data.nameTh,
        brand: data.brand,
        tier: data.tier,
        phone: data.phone,
        email: data.email,
        address: data.address,
        mapsUrl: data.mapsUrl,
        lat: data.lat ? Number(data.lat) : undefined,
        lng: data.lng ? Number(data.lng) : undefined,
        openHours: data.openHours,
        googleRating: data.googleRating ? Number(data.googleRating) : undefined,
      }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-centers'] });
      setEditingId(null);
      setEditState(null);
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { brand: 'Toyota', tier: 'B' },
  });

  const tierCount = (t: string) => centers.filter(c => c.tier === t).length;

  const openEdit = (c: ServiceCenter) => {
    setEditingId(c.id);
    setEditState({
      nameTh: c.name_th,
      brand: c.brand,
      tier: c.tier as 'A'|'B'|'C',
      phone: c.phone ?? '',
      email: c.email ?? '',
      address: c.address ?? '',
      mapsUrl: c.maps_url ?? '',
      lat: c.lat?.toString() ?? '',
      lng: c.lng?.toString() ?? '',
      openHours: c.open_hours ?? '',
      googleRating: c.google_rating?.toString() ?? '',
    });
  };

  const cancelEdit = () => { setEditingId(null); setEditState(null); };

  const setEdit = (field: keyof ScEditState, value: string) =>
    setEditState(s => s ? { ...s, [field]: value } : s);

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">ศูนย์บริการ</h1>
          <p className="text-[13px] text-smat-text2">{centers.length} ศูนย์บริการ</p>
        </div>
        <button onClick={() => setShowForm(v => !v)}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700">
          + เพิ่มศูนย์บริการ
        </button>
      </div>

      {/* Tier summary */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[['A','Tier A — Emergency 24h'],['B','Tier B — Standard'],['C','Tier C — Basic']].map(([t, label]) => (
          <div key={t} className={`p-4 rounded-smat border-2 ${TIER_STYLES[t]}`}>
            <p className="font-mono font-bold text-[24px] leading-none mb-0.5">{tierCount(t)}</p>
            <p className="text-[11px] font-bold">{label}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <Card className="mb-5">
          <CardHeader title="เพิ่มศูนย์บริการใหม่" />
          <CardBody>
            <form onSubmit={handleSubmit(d => create.mutate(d))}>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่อศูนย์ (TH)</label>
                  <input {...register('nameTh')} placeholder="เช่น Toyota รามอินทรา"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.nameTh && <p className="text-[10px] text-smat-red mt-0.5">{errors.nameTh.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">รหัสศูนย์</label>
                  <input {...register('code')} placeholder="BKK-TOY-001"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" />
                  {errors.code && <p className="text-[10px] text-smat-red mt-0.5">{errors.code.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">แบรนด์</label>
                  <select {...register('brand')} className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
                    {['Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Other'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Tier</label>
                  <select {...register('tier')} className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
                    <option value="A">A — Emergency 24h</option>
                    <option value="B">B — Standard</option>
                    <option value="C">C — Basic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">โทรศัพท์</label>
                  <input {...register('phone')} placeholder="02-xxx-xxxx"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">อีเมล</label>
                  <input {...register('email')} type="email" placeholder="center@dealer.com"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={create.isPending}
                  className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
                  {create.isPending ? 'กำลังบันทึก...' : 'เพิ่มศูนย์'}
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
        <CardHeader title="รายการศูนย์บริการ"
          action={
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อ / รหัส..."
              className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-44 outline-none focus:border-smat-teal" />
          }
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['รหัส','ชื่อ','แบรนด์','Tier','โทร','WO','ดาว','สถานะ','✏'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {centers.map(c => (
                  <>
                    <tr key={c.id} className={`border-b border-smat-border hover:bg-smat-bg ${!c.is_active ? 'opacity-40' : ''} ${editingId === c.id ? 'bg-blue-50' : ''}`}>
                      <td className="px-4 py-3 font-mono text-[11px] text-smat-blue">{c.code}</td>
                      <td className="px-4 py-3">
                        <p className="text-[12px] font-semibold leading-tight">{c.name_th}</p>
                        {c.open_hours && <p className="text-[10px] text-smat-text3 mt-0.5">{c.open_hours}</p>}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-smat-text2">{c.brand}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TIER_STYLES[c.tier]}`}>
                          Tier {c.tier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-smat-text3">{c.phone ?? '—'}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{Number(c.wo_count)}</td>
                      <td className="px-4 py-3 text-[11px]">
                        {c.google_rating != null ? <span>⭐ {c.google_rating}</span> : <span className="text-smat-text3">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleActive.mutate({ id: c.id, isActive: !c.is_active })}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                            c.is_active ? 'bg-smat-green-lt text-smat-green border-green-200' : 'bg-smat-red-lt text-smat-red border-red-200'
                          }`}>
                          {c.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        {editingId === c.id ? (
                          <button onClick={cancelEdit}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-smat-border2 text-smat-text2 hover:bg-smat-bg">ยกเลิก</button>
                        ) : (
                          <button onClick={() => openEdit(c)}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-blue-200 text-smat-blue hover:bg-blue-50">✏ แก้ไข</button>
                        )}
                      </td>
                    </tr>

                    {editingId === c.id && editState && (
                      <tr key={`${c.id}-edit`} className="border-b border-smat-border bg-blue-50">
                        <td colSpan={9} className="px-4 py-4">
                          <div className="grid grid-cols-4 gap-3 mb-3">
                            {/* Row 1: ชื่อศูนย์, แบรนด์, Tier, โทรศัพท์ */}
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่อศูนย์</label>
                              <input value={editState.nameTh} onChange={e => setEdit('nameTh', e.target.value)} className={INPUT_CLS} />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">แบรนด์</label>
                              <select value={editState.brand} onChange={e => setEdit('brand', e.target.value)} className={INPUT_CLS}>
                                {['Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Other'].map(b => <option key={b}>{b}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Tier</label>
                              <select value={editState.tier} onChange={e => setEdit('tier', e.target.value as 'A'|'B'|'C')} className={INPUT_CLS}>
                                <option value="A">A — Emergency 24h</option>
                                <option value="B">B — Standard</option>
                                <option value="C">C — Basic</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">โทรศัพท์</label>
                              <input value={editState.phone} onChange={e => setEdit('phone', e.target.value)} className={INPUT_CLS} />
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-3 mb-3">
                            {/* Row 2: อีเมล, ที่อยู่ (span-2), เวลาเปิด-ปิด, ดาว Google */}
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">อีเมล</label>
                              <input value={editState.email} onChange={e => setEdit('email', e.target.value)} type="email" className={INPUT_CLS} />
                            </div>
                            <div className="col-span-2">
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ที่อยู่</label>
                              <input value={editState.address} onChange={e => setEdit('address', e.target.value)} className={INPUT_CLS} />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">เวลาเปิด-ปิด</label>
                              <input value={editState.openHours} onChange={e => setEdit('openHours', e.target.value)}
                                placeholder="จ-ศ 08:00-18:00, ส 08:00-17:00" className={INPUT_CLS} />
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-3 mb-4">
                            {/* Row 3: Google Maps URL (span-2), Latitude, Longitude, ดาว Google */}
                            <div className="col-span-2">
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Google Maps URL</label>
                              <input value={editState.mapsUrl} onChange={e => setEdit('mapsUrl', e.target.value)}
                                placeholder="https://maps.google.com/..." className={INPUT_CLS} />
                              <button type="button" onClick={() => {
                                if (!editState?.mapsUrl) return;
                                const match = editState.mapsUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
                                if (match) setEditState(s => s ? { ...s, lat: match[1], lng: match[2] } : s);
                              }} className="text-[10px] text-smat-blue hover:underline mt-0.5">
                                ดึงพิกัดจาก URL อัตโนมัติ
                              </button>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Latitude</label>
                              <input value={editState.lat} onChange={e => setEdit('lat', e.target.value)}
                                placeholder="13.7563" className={INPUT_CLS} />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Longitude</label>
                              <input value={editState.lng} onChange={e => setEdit('lng', e.target.value)}
                                placeholder="100.5018" className={INPUT_CLS} />
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-3 mb-4">
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ดาว Google (0–5)</label>
                              <input value={editState.googleRating} onChange={e => setEdit('googleRating', e.target.value)}
                                type="number" min="0" max="5" step="0.1" placeholder="4.5" className={INPUT_CLS} />
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              disabled={updateCenter.isPending}
                              onClick={() => updateCenter.mutate({ id: c.id, data: editState })}
                              className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
                              {updateCenter.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
                            </button>
                            <button type="button" onClick={cancelEdit}
                              className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                              ยกเลิก
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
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
