import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiKeys, useCreateApiKey, useRotateApiKey, useToggleApiKey, type ApiKey } from '../../hooks/useApiKeys.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

const SERVICE_LABELS: Record<ApiKey['service'], string> = {
  salesforce: 'Salesforce',
  billone:    'BillOne',
  sap:        'SAP B1',
  textract:   'AWS Textract',
  bedrock:    'AWS Bedrock',
};
const SERVICE_VARIANT: Record<ApiKey['service'], 'blue'|'green'|'orange'|'purple'|'teal'> = {
  salesforce: 'blue',
  billone:    'green',
  sap:        'orange',
  textract:   'purple',
  bedrock:    'teal',
};

const schema = z.object({
  name:    z.string().min(1, 'กรุณาใส่ชื่อ'),
  service: z.enum(['salesforce','billone','sap','textract','bedrock']),
  key:     z.string().min(8, 'API Key ต้องมีอย่างน้อย 8 ตัวอักษร'),
});
type FormData = z.infer<typeof schema>;

export function ApiKeyManagement() {
  const [showForm, setShowForm] = useState(false);
  const [newKeyPlain, setNewKeyPlain] = useState<string | null>(null);
  const [rotatedKeyPlain, setRotatedKeyPlain] = useState<{ id: string; plain: string } | null>(null);

  const { data: keys = [], isLoading } = useApiKeys();
  const create = useCreateApiKey();
  const rotate = useRotateApiKey();
  const toggle = useToggleApiKey();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { service: 'salesforce' },
  });

  const handleCreate = (d: FormData) => {
    create.mutate(d, {
      onSuccess: (res) => {
        setNewKeyPlain(res.key_plain);
        setShowForm(false);
        reset();
      },
    });
  };

  const handleRotate = (id: string) => {
    if (!confirm('Rotate key นี้? Key เดิมจะใช้งานไม่ได้ทันที')) return;
    rotate.mutate(id, {
      onSuccess: (res) => setRotatedKeyPlain({ id, plain: res.key_plain }),
    });
  };

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">API Key Management</h1>
          <p className="text-[13px] text-smat-text2">จัดการ API Keys สำหรับระบบภายนอก</p>
        </div>
        <button
          onClick={() => { setShowForm(v => !v); setNewKeyPlain(null); }}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700"
        >
          + เพิ่ม Key
        </button>
      </div>

      {/* New key banner — shown once after creation */}
      {newKeyPlain && (
        <div className="mb-5 p-4 bg-yellow-50 border border-yellow-300 rounded-smat">
          <p className="text-[12px] font-bold text-yellow-700 mb-1">⚠️ บันทึก Key นี้ไว้ทันที — จะไม่สามารถดูได้อีก</p>
          <code className="block font-mono text-[12px] bg-white border border-yellow-200 rounded-[6px] px-3 py-2 break-all select-all">
            {newKeyPlain}
          </code>
          <button onClick={() => setNewKeyPlain(null)} className="mt-2 text-[11px] text-yellow-700 font-bold underline">ปิด</button>
        </div>
      )}

      {/* Rotated key banner */}
      {rotatedKeyPlain && (
        <div className="mb-5 p-4 bg-yellow-50 border border-yellow-300 rounded-smat">
          <p className="text-[12px] font-bold text-yellow-700 mb-1">⚠️ Key ใหม่หลัง Rotate — บันทึกไว้ทันที</p>
          <code className="block font-mono text-[12px] bg-white border border-yellow-200 rounded-[6px] px-3 py-2 break-all select-all">
            {rotatedKeyPlain.plain}
          </code>
          <button onClick={() => setRotatedKeyPlain(null)} className="mt-2 text-[11px] text-yellow-700 font-bold underline">ปิด</button>
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <Card className="mb-5">
          <CardHeader title="เพิ่ม API Key ใหม่" />
          <CardBody>
            <form onSubmit={handleSubmit(handleCreate)}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่อ</label>
                  <input {...register('name')} placeholder="Production SF Key"
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.name && <p className="text-[10px] text-smat-red mt-0.5">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ระบบ</label>
                  <select {...register('service')} className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal">
                    {(Object.keys(SERVICE_LABELS) as ApiKey['service'][]).map(s => (
                      <option key={s} value={s}>{SERVICE_LABELS[s]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">API Key</label>
                  <input {...register('key')} type="password" placeholder="sk-..."
                    className="w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" />
                  {errors.key && <p className="text-[10px] text-smat-red mt-0.5">{errors.key.message}</p>}
                </div>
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
        <CardHeader title={`API Keys (${keys.length})`} />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : keys.length === 0 ? (
            <div className="p-8 text-center text-smat-text3">ยังไม่มี API Key</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[580px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['ชื่อ','ระบบ','Key (Masked)','ใช้ล่าสุด','สถานะ',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {keys.map(k => (
                  <tr key={k.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!k.is_active ? 'opacity-40' : ''}`}>
                    <td className="px-4 py-3 text-[12px] font-semibold">{k.name}</td>
                    <td className="px-4 py-3">
                      <Badge variant={SERVICE_VARIANT[k.service]}>{SERVICE_LABELS[k.service]}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-smat-text2">{k.key_masked}</td>
                    <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleString('th-TH', { dateStyle:'short', timeStyle:'short' }) : 'ยังไม่ได้ใช้'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggle.mutate({ id: k.id, isActive: !k.is_active })}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                          k.is_active
                            ? 'bg-smat-green-lt text-smat-green border-green-200'
                            : 'bg-smat-red-lt text-smat-red border-red-200'
                        }`}
                      >
                        {k.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleRotate(k.id)}
                        disabled={rotate.isPending}
                        className="px-3 py-1.5 text-[11px] font-bold border border-smat-border2 rounded-[6px] hover:bg-smat-orange-lt hover:border-yellow-300 hover:text-smat-orange transition-all disabled:opacity-40"
                      >
                        🔄 Rotate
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
