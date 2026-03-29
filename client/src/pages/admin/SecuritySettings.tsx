import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useIpWhitelist,
  useRateLimitConfig,
  useAddIpWhitelist,
  useRemoveIpWhitelist,
  useSaveRateLimit,
  type RateLimitConfig,
} from '../../hooks/useSecuritySettings.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

const ipSchema = z.object({
  ipCidr: z.string().min(7, 'กรุณาใส่ IP/CIDR').regex(
    /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/,
    'รูปแบบ IP ไม่ถูกต้อง เช่น 192.168.1.0/24'
  ),
  label: z.string().min(1, 'กรุณาใส่ชื่อ'),
});
type IpFormData = z.infer<typeof ipSchema>;

const rateLimitSchema = z.object({
  max_requests:           z.coerce.number().int().min(1),
  window_seconds:         z.coerce.number().int().min(1),
  block_duration_seconds: z.coerce.number().int().min(0),
});
type RateLimitFormData = z.infer<typeof rateLimitSchema>;

export function SecuritySettings() {
  const [showIpForm, setShowIpForm] = useState(false);

  const { data: ipList = [], isLoading: ipLoading } = useIpWhitelist();
  const { data: rateConfig }                         = useRateLimitConfig();
  const addIp     = useAddIpWhitelist();
  const removeIp  = useRemoveIpWhitelist();
  const saveRate  = useSaveRateLimit();

  const { register: regIp, handleSubmit: submitIp, reset: resetIp, formState: { errors: ipErrors } } =
    useForm<IpFormData>({ resolver: zodResolver(ipSchema) });

  const { register: regRate, handleSubmit: submitRate, reset: resetRate, formState: { isDirty: rateDirty } } =
    useForm<RateLimitFormData>({
      resolver: zodResolver(rateLimitSchema),
      defaultValues: { max_requests: 100, window_seconds: 60, block_duration_seconds: 300 },
    });

  useEffect(() => {
    if (rateConfig) resetRate(rateConfig);
  }, [rateConfig, resetRate]);

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Security & Firewall</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ตั้งค่า IP Whitelist และ Rate Limiting</p>

      <div className="grid grid-cols-1 gap-5">
        {/* IP Whitelist */}
        <Card>
          <CardHeader
            title={`IP Whitelist (${ipList.length})`}
            subtitle="อนุญาตเฉพาะ IP ในรายการนี้เท่านั้น"
            action={
              <button
                onClick={() => setShowIpForm(v => !v)}
                className="px-3 py-1.5 text-[11px] font-bold bg-smat-teal text-white rounded-[6px] hover:bg-teal-700"
              >
                + เพิ่ม IP
              </button>
            }
          />
          <CardBody>
            {showIpForm && (
              <form
                onSubmit={submitIp(d => addIp.mutate(d, { onSuccess: () => { setShowIpForm(false); resetIp(); } }))}
                className="flex flex-wrap gap-3 mb-4 p-3 bg-smat-bg rounded-[8px] border border-smat-border"
              >
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">IP / CIDR</label>
                  <input {...regIp('ipCidr')} placeholder="192.168.1.0/24"
                    className="border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono w-44 outline-none focus:border-smat-teal" />
                  {ipErrors.ipCidr && <p className="text-[10px] text-smat-red mt-0.5">{ipErrors.ipCidr.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">ชื่อ / คำอธิบาย</label>
                  <input {...regIp('label')} placeholder="Office Network"
                    className="border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] w-44 outline-none focus:border-smat-teal" />
                  {ipErrors.label && <p className="text-[10px] text-smat-red mt-0.5">{ipErrors.label.message}</p>}
                </div>
                <div className="flex items-end gap-2">
                  <button type="submit" disabled={addIp.isPending}
                    className="px-3 py-1.5 bg-smat-teal text-white rounded-[6px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
                    {addIp.isPending ? '...' : 'เพิ่ม'}
                  </button>
                  <button type="button" onClick={() => { setShowIpForm(false); resetIp(); }}
                    className="px-3 py-1.5 border border-smat-border2 rounded-[6px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                    ยกเลิก
                  </button>
                </div>
              </form>
            )}

            {ipLoading ? (
              <div className="py-6 text-center text-smat-text3">กำลังโหลด...</div>
            ) : ipList.length === 0 ? (
              <div className="py-6 text-center text-smat-text3 text-[12px]">
                ยังไม่มี IP Whitelist — ระบบจะยอมรับทุก IP
              </div>
            ) : (
              <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[420px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['IP / CIDR','ชื่อ','เพิ่มเมื่อ','สถานะ',''].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ipList.map(entry => (
                    <tr key={entry.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!entry.is_active ? 'opacity-40' : ''}`}>
                      <td className="px-4 py-2.5 font-mono text-[12px] font-semibold">{entry.ip_cidr}</td>
                      <td className="px-4 py-2.5 text-[12px]">{entry.label}</td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-smat-text3">
                        {new Date(entry.created_at).toLocaleDateString('th-TH')}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          entry.is_active
                            ? 'bg-smat-green-lt text-smat-green border-green-200'
                            : 'bg-smat-red-lt text-smat-red border-red-200'
                        }`}>
                          {entry.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => { if (confirm(`ลบ ${entry.ip_cidr}?`)) removeIp.mutate(entry.id); }}
                          disabled={removeIp.isPending}
                          className="text-[11px] font-bold text-smat-red hover:underline disabled:opacity-40"
                        >
                          ลบ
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

        {/* Rate Limit */}
        <Card>
          <CardHeader title="Rate Limit Settings" subtitle="จำกัดจำนวน Request ต่อ IP" />
          <CardBody>
            <form onSubmit={submitRate(d => saveRate.mutate(d as RateLimitConfig))}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                    Max Requests
                  </label>
                  <input type="number" {...regRate('max_requests')} min="1"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] font-mono outline-none focus:border-smat-teal" />
                  <p className="text-[10px] text-smat-text3 mt-0.5">จำนวน request สูงสุดต่อ window</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                    Window (วินาที)
                  </label>
                  <input type="number" {...regRate('window_seconds')} min="1"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] font-mono outline-none focus:border-smat-teal" />
                  <p className="text-[10px] text-smat-text3 mt-0.5">ช่วงเวลาที่นับ (60 = 1 นาที)</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                    Block Duration (วินาที)
                  </label>
                  <input type="number" {...regRate('block_duration_seconds')} min="0"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] font-mono outline-none focus:border-smat-teal" />
                  <p className="text-[10px] text-smat-text3 mt-0.5">0 = ไม่บล็อก แค่ throttle</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saveRate.isPending || !rateDirty}
                  className="px-5 py-2.5 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  {saveRate.isPending ? 'กำลังบันทึก...' : '💾 บันทึก'}
                </button>
                {saveRate.isSuccess && !rateDirty && (
                  <span className="text-[12px] text-smat-green font-semibold">✓ บันทึกแล้ว</span>
                )}
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
