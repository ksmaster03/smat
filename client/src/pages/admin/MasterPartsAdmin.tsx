import { useState, useEffect } from 'react';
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

interface ImportCandidate {
  description: string;
  avgPrice: number;
  timesSeen: number;
  conflict: boolean;
  existingPart: { id: string; code: string; name_th: string; price_min: number; price_max: number } | null;
}

interface ImportItem {
  description: string;
  price: number;
  unit?: string;
  partType: 'OEM' | 'Genuine' | 'Aftermarket' | 'Labor';
  action: 'add' | 'skip' | 'overwrite';
  existingId?: string;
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

interface EditState {
  code: string; nameTh: string; nameEn: string; brand: string;
  partType: 'OEM'|'Genuine'|'Aftermarket'|'Labor';
  priceMin: number; priceMax: number; unit: string;
}

export function MasterPartsAdmin() {
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [search, setSearch] = useState('');
  const [selections, setSelections] = useState<Record<string, { action: 'add' | 'skip' | 'overwrite'; partType: 'OEM' | 'Genuine' | 'Aftermarket' | 'Labor' }>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState | null>(null);
  const qc = useQueryClient();

  const { data: parts = [] } = useQuery({
    queryKey: ['master-parts', search],
    queryFn: () => api.get('/master-parts', { params: search ? { search } : {} }).then(r => r.data.data as MasterPart[]),
  });

  const { data: candidates = [], isLoading: loadingCandidates, refetch: refetchCandidates } = useQuery({
    queryKey: ['master-parts-import-candidates'],
    queryFn: () => api.get('/master-parts/import-candidates').then(r => r.data.data as ImportCandidate[]),
    enabled: showImport,
  });

  // Auto-initialize selections when candidates load
  useEffect(() => {
    if (candidates.length === 0) return;
    setSelections(prev => {
      const next = { ...prev };
      candidates.forEach(c => {
        if (!next[c.description]) {
          next[c.description] = {
            action: c.conflict ? 'skip' : 'add',
            partType: 'OEM',
          };
        }
      });
      return next;
    });
  }, [candidates]);

  const create = useMutation({
    mutationFn: (d: FormData) => api.post('/master-parts', d).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['master-parts'] }); setShowForm(false); reset(); },
  });

  const bulkImport = useMutation({
    mutationFn: (items: ImportItem[]) => api.post('/master-parts/bulk-import', { items }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['master-parts'] });
      setShowImport(false);
      setSelections({});
    },
  });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/master-parts/${id}`, { isActive }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['master-parts'] }),
  });

  const updatePart = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<EditState> }) =>
      api.patch(`/master-parts/${id}`, {
        code: data.code, nameTh: data.nameTh, nameEn: data.nameEn,
        brand: data.brand, partType: data.partType,
        priceMin: data.priceMin, priceMax: data.priceMax, unit: data.unit,
      }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['master-parts'] });
      setEditingId(null);
      setEditState(null);
    },
  });

  const openEdit = (p: MasterPart) => {
    setEditingId(p.id);
    setEditState({
      code: p.code, nameTh: p.name_th, nameEn: p.name_en ?? '',
      brand: p.brand, partType: p.part_type as EditState['partType'],
      priceMin: Number(p.price_min), priceMax: Number(p.price_max),
      unit: p.unit ?? '',
    });
  };

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { brand: 'All', partType: 'OEM', priceMin: 0, priceMax: 0 },
  });

  const setAction = (description: string, action: 'add' | 'skip' | 'overwrite') => {
    setSelections(prev => ({
      ...prev,
      [description]: { ...prev[description], action },
    }));
  };

  const setPartType = (description: string, partType: 'OEM' | 'Genuine' | 'Aftermarket' | 'Labor') => {
    setSelections(prev => ({
      ...prev,
      [description]: { ...prev[description], partType },
    }));
  };

  const confirmImport = () => {
    const items: ImportItem[] = candidates.map(c => {
      const sel = selections[c.description] ?? { action: 'skip' as const, partType: 'OEM' as const };
      const item: ImportItem = {
        description: c.description,
        price: c.avgPrice,
        partType: sel.partType,
        action: sel.action,
      };
      if (sel.action === 'overwrite' && c.existingPart) {
        item.existingId = c.existingPart.id;
      }
      return item;
    });
    bulkImport.mutate(items);
  };

  const addCount = candidates.filter(c => (selections[c.description]?.action ?? (c.conflict ? 'skip' : 'add')) === 'add').length;
  const overwriteCount = candidates.filter(c => (selections[c.description]?.action ?? (c.conflict ? 'skip' : 'add')) === 'overwrite').length;
  const skipCount = candidates.filter(c => (selections[c.description]?.action ?? (c.conflict ? 'skip' : 'add')) === 'skip').length;
  const canConfirm = addCount > 0 || overwriteCount > 0;

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">Master Price List</h1>
          <p className="text-[13px] text-smat-text2">{parts.length} รายการอะไหล่ / ค่าแรง</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowImport(v => !v)}
            className="px-4 py-2 bg-smat-purple text-white rounded-[8px] text-[12px] font-bold hover:bg-purple-700">
            📥 Import จาก QT
          </button>
          <button onClick={() => setShowForm(v => !v)}
            className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700">
            + เพิ่มรายการ
          </button>
        </div>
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

      {/* Import Panel — shown between add form and parts list */}
      {showImport && (
        <Card className="mb-5">
          <CardHeader
            title="Import รายการจาก QT ที่อนุมัติแล้ว"
            action={
              <div className="flex items-center gap-2">
                <button onClick={() => refetchCandidates()}
                  className="text-[11px] text-smat-text3 hover:text-smat-text border border-smat-border2 rounded-[6px] px-2.5 py-1">
                  รีเฟรช
                </button>
                <button onClick={() => { setShowImport(false); setSelections({}); }}
                  className="text-[11px] text-smat-red hover:bg-smat-red-lt rounded-[6px] px-2.5 py-1 border border-red-200">
                  ✕ ปิด
                </button>
              </div>
            }
          />
          <CardBody>
            {loadingCandidates ? (
              <p className="text-[12px] text-smat-text3 text-center py-8">กำลังโหลดข้อมูล...</p>
            ) : candidates.length === 0 ? (
              <p className="text-[12px] text-smat-text3 text-center py-8">ไม่พบรายการจาก QT ที่อนุมัติ</p>
            ) : (
              <>
                <div className="overflow-x-auto mb-4">
                  <table className="w-full border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-smat-bg border-b border-smat-border">
                        {['รายการ', 'ราคาเฉลี่ย', 'พบในQT', 'สถานะ', 'การดำเนินการ', 'ประเภท'].map(h => (
                          <th key={h} className="px-3 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {candidates.map(c => {
                        const sel = selections[c.description] ?? { action: c.conflict ? 'skip' : 'add', partType: 'OEM' as const };
                        const rowBg = c.conflict ? 'bg-orange-50' : 'bg-green-50';
                        return (
                          <tr key={c.description} className={`border-b border-smat-border last:border-0 ${rowBg}`}>
                            {/* รายการ */}
                            <td className="px-3 py-2.5 text-[12px] font-semibold max-w-[200px]">
                              <span className="line-clamp-2">{c.description}</span>
                            </td>
                            {/* ราคาเฉลี่ย */}
                            <td className="px-3 py-2.5 font-mono text-[12px] whitespace-nowrap">
                              ฿{c.avgPrice.toLocaleString()}
                            </td>
                            {/* พบในQT */}
                            <td className="px-3 py-2.5 text-[12px] text-smat-text2 whitespace-nowrap">
                              {c.timesSeen} ครั้ง
                            </td>
                            {/* สถานะ */}
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {c.conflict ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200">
                                  ⚠ ซ้ำกับ {c.existingPart?.code}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200">
                                  ✓ ใหม่
                                </span>
                              )}
                            </td>
                            {/* การดำเนินการ */}
                            <td className="px-3 py-2.5">
                              <div className="flex gap-1">
                                <button
                                  onClick={() => setAction(c.description, 'skip')}
                                  className={`text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${
                                    sel.action === 'skip'
                                      ? 'bg-gray-500 text-white border-gray-500'
                                      : 'bg-white text-gray-500 border-gray-300 hover:bg-gray-50'
                                  }`}
                                >
                                  Skip
                                </button>
                                {c.conflict ? (
                                  <>
                                    <button
                                      onClick={() => setAction(c.description, 'add')}
                                      className={`text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${
                                        sel.action === 'add'
                                          ? 'bg-blue-500 text-white border-blue-500'
                                          : 'bg-white text-blue-500 border-blue-300 hover:bg-blue-50'
                                      }`}
                                    >
                                      เพิ่มใหม่
                                    </button>
                                    <button
                                      onClick={() => setAction(c.description, 'overwrite')}
                                      className={`text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${
                                        sel.action === 'overwrite'
                                          ? 'bg-orange-500 text-white border-orange-500'
                                          : 'bg-white text-orange-500 border-orange-300 hover:bg-orange-50'
                                      }`}
                                    >
                                      Overwrite
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={() => setAction(c.description, 'add')}
                                    className={`text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${
                                      sel.action === 'add'
                                        ? 'bg-green-500 text-white border-green-500'
                                        : 'bg-white text-green-600 border-green-300 hover:bg-green-50'
                                    }`}
                                  >
                                    เพิ่ม
                                  </button>
                                )}
                              </div>
                            </td>
                            {/* ประเภท */}
                            <td className="px-3 py-2.5">
                              <select
                                value={sel.partType}
                                onChange={e => setPartType(c.description, e.target.value as ImportItem['partType'])}
                                className="border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] bg-white outline-none focus:border-smat-teal"
                              >
                                {(['OEM', 'Genuine', 'Aftermarket', 'Labor'] as const).map(t => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer summary + confirm */}
                <div className="flex items-center justify-between border-t border-smat-border pt-3">
                  <p className="text-[12px] text-smat-text2">
                    จะ<span className="font-bold text-green-600">เพิ่ม {addCount} รายการ</span>
                    {overwriteCount > 0 && <>, <span className="font-bold text-orange-600">Overwrite {overwriteCount} รายการ</span></>}
                    , <span className="font-bold text-gray-500">Skip {skipCount} รายการ</span>
                  </p>
                  <button
                    onClick={confirmImport}
                    disabled={!canConfirm || bulkImport.isPending}
                    className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {bulkImport.isPending ? 'กำลังบันทึก...' : '✓ Confirm เพิ่มรายการ'}
                  </button>
                </div>

                {bulkImport.isSuccess && (
                  <p className="text-[11px] text-green-600 mt-2 text-right">
                    บันทึกสำเร็จ: เพิ่ม {(bulkImport.data as { data: { added: number; overwritten: number; skipped: number } })?.data?.added ?? 0} รายการ
                  </p>
                )}
              </>
            )}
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
                {['รหัส','ชื่อ (TH)','ประเภท','แบรนด์','ราคา (min-max)','หน่วย','สถานะ',''].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parts.map(p => {
                const isEditing = editingId === p.id;
                return (
                  <>
                    <tr key={p.id} className={`border-b border-smat-border ${isEditing ? 'bg-blue-50' : 'hover:bg-smat-bg'} ${!p.is_active && !isEditing ? 'opacity-40' : ''}`}>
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
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <button onClick={() => { setEditingId(null); setEditState(null); }}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-smat-border2 text-smat-text2 hover:bg-smat-bg">
                            ยกเลิก
                          </button>
                        ) : (
                          <button onClick={() => openEdit(p)}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-blue-200 text-smat-blue hover:bg-blue-50">
                            ✏ แก้ไข
                          </button>
                        )}
                      </td>
                    </tr>

                    {/* Inline Edit Row */}
                    {isEditing && editState && (
                      <tr key={`edit-${p.id}`} className="bg-blue-50 border-b border-smat-border">
                        <td colSpan={8} className="px-4 py-3">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                            {([
                              { key: 'code',   label: 'รหัส' },
                              { key: 'nameTh', label: 'ชื่อไทย' },
                              { key: 'nameEn', label: 'ชื่ออังกฤษ' },
                              { key: 'unit',   label: 'หน่วย' },
                            ] as { key: keyof EditState; label: string }[]).map(f => (
                              <div key={f.key}>
                                <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{f.label}</label>
                                <input
                                  value={editState[f.key] as string}
                                  onChange={e => setEditState(s => s ? { ...s, [f.key]: e.target.value } : s)}
                                  className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white"
                                />
                              </div>
                            ))}
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ประเภท</label>
                              <select value={editState.partType}
                                onChange={e => setEditState(s => s ? { ...s, partType: e.target.value as EditState['partType'] } : s)}
                                className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue">
                                {(['OEM','Genuine','Aftermarket','Labor'] as const).map(t => <option key={t}>{t}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">แบรนด์</label>
                              <select value={editState.brand}
                                onChange={e => setEditState(s => s ? { ...s, brand: e.target.value } : s)}
                                className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue">
                                {['All','Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Mitsubishi'].map(b => <option key={b}>{b}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ราคาต่ำสุด (฿)</label>
                              <input type="number" value={editState.priceMin}
                                onChange={e => setEditState(s => s ? { ...s, priceMin: Number(e.target.value) } : s)}
                                className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono bg-white outline-none focus:border-smat-blue" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ราคาสูงสุด (฿)</label>
                              <input type="number" value={editState.priceMax}
                                onChange={e => setEditState(s => s ? { ...s, priceMax: Number(e.target.value) } : s)}
                                className="w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono bg-white outline-none focus:border-smat-blue" />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => updatePart.mutate({ id: p.id, data: editState })}
                              disabled={updatePart.isPending}
                              className="px-3 py-1.5 bg-smat-blue text-white rounded-[6px] text-[11px] font-bold hover:bg-blue-700 disabled:opacity-60">
                              {updatePart.isPending ? 'กำลังบันทึก...' : '💾 บันทึก'}
                            </button>
                            <button onClick={() => { setEditingId(null); setEditState(null); }}
                              className="px-3 py-1.5 border border-smat-border2 rounded-[6px] text-[11px] font-bold text-smat-text2 hover:bg-white">
                              ยกเลิก
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
