import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAiConfig, useSaveAiConfig, type AiConfig } from '../../hooks/useAiConfig.js';
import { useAutoApproveConfig, useSaveAutoApproveConfig } from '../../hooks/useSystemConfig.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { toast } from '../../stores/toast.js';

const schema = z.object({
  model:                z.string().min(1),
  temperature:          z.coerce.number().min(0).max(1),
  confidence_threshold: z.coerce.number().min(0).max(100),
  max_tokens:           z.coerce.number().int().min(256).max(8192),
  system_prompt:        z.string().min(1, 'กรุณาใส่ System Prompt'),
  extraction_prompt:    z.string().min(1, 'กรุณาใส่ Extraction Prompt'),
});
type FormData = z.infer<typeof schema>;

const MODEL_OPTIONS = [
  { value: 'claude-sonnet-4-6',         label: 'Claude Sonnet 4.6 (Latest)' },
  { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5' },
  { value: 'gpt-4o',                    label: 'GPT-4o' },
  { value: 'gpt-4o-mini',               label: 'GPT-4o Mini' },
];

export function AiConfig() {
  const { data: config, isLoading } = useAiConfig();
  const save = useSaveAiConfig();

  const { register, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      model: 'claude-sonnet-4-6',
      temperature: 0.2,
      confidence_threshold: 80,
      max_tokens: 2048,
      system_prompt: '',
      extraction_prompt: '',
    },
  });

  useEffect(() => {
    if (config) reset(config as FormData);
  }, [config, reset]);

  const temp = watch('temperature');
  const conf = watch('confidence_threshold');

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">AI Chatbot Config</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ตั้งค่า Model และ Prompt สำหรับ AI ในระบบ</p>

      {isLoading ? (
        <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
      ) : (
        <form onSubmit={handleSubmit(d => save.mutate(d as Partial<AiConfig>))}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            {/* Model settings */}
            <Card>
              <CardHeader title="Model Settings" />
              <CardBody>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Model</label>
                    <select {...register('model')} className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] bg-white outline-none focus:border-smat-teal">
                      {MODEL_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                      Temperature <span className="text-smat-blue font-mono">{Number(temp).toFixed(1)}</span>
                    </label>
                    <input type="range" min="0" max="1" step="0.1" {...register('temperature')}
                      className="w-full accent-smat-teal" />
                    <div className="flex justify-between text-[9px] text-smat-text3 mt-0.5">
                      <span>0.0 (แม่นยำ)</span>
                      <span>1.0 (สร้างสรรค์)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                      Confidence Threshold <span className="text-smat-blue font-mono">{conf}%</span>
                    </label>
                    <input type="range" min="50" max="100" step="5" {...register('confidence_threshold')}
                      className="w-full accent-smat-teal" />
                    <div className="flex justify-between text-[9px] text-smat-text3 mt-0.5">
                      <span>50% (ยืดหยุ่น)</span>
                      <span>100% (เข้มงวด)</span>
                    </div>
                    <p className="text-[10px] text-smat-text2 mt-1">
                      QT ที่ AI Confidence ต่ำกว่า {conf}% จะถูก Flag ให้ Inspector ตรวจสอบ
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">Max Tokens</label>
                    <input type="number" {...register('max_tokens')} min="256" max="8192" step="256"
                      className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-teal" />
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Prompt templates */}
            <Card>
              <CardHeader title="Prompt Templates" />
              <CardBody>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                      System Prompt <span className="text-smat-red">*</span>
                    </label>
                    <textarea
                      {...register('system_prompt')}
                      rows={5}
                      className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal resize-none font-mono"
                      placeholder="You are an AI assistant for SMAT..."
                    />
                    {errors.system_prompt && <p className="text-[10px] text-smat-red mt-0.5">{errors.system_prompt.message}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                      Extraction Prompt <span className="text-smat-red">*</span>
                    </label>
                    <textarea
                      {...register('extraction_prompt')}
                      rows={5}
                      className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal resize-none font-mono"
                      placeholder="Extract line items from the quotation document..."
                    />
                    {errors.extraction_prompt && <p className="text-[10px] text-smat-red mt-0.5">{errors.extraction_prompt.message}</p>}
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={save.isPending || !isDirty}
              className="px-5 py-2.5 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {save.isPending ? 'กำลังบันทึก...' : '💾 บันทึกการตั้งค่า'}
            </button>
            {save.isSuccess && !isDirty && (
              <span className="text-[12px] text-smat-green font-semibold">✓ บันทึกแล้ว</span>
            )}
          </div>
        </form>
      )}

      {/* ── Auto-Approval Config ── */}
      <AutoApproveSection />
    </>
  );
}

function AutoApproveSection() {
  const { data: cfg, isLoading } = useAutoApproveConfig();
  const save = useSaveAutoApproveConfig();

  if (isLoading) return null;

  const current = cfg ?? { enabled: false, mode: 'flag' as const, threshold: 5000 };

  function handleToggleEnabled() {
    const next = { ...current, enabled: !current.enabled };
    save.mutate(next, {
      onSuccess: () => toast.success('บันทึกการตั้งค่า Auto-Approve แล้ว'),
      onError: () => toast.error('ไม่สามารถบันทึกได้'),
    });
  }

  function handleModeChange(mode: 'auto' | 'flag') {
    save.mutate({ ...current, mode }, {
      onSuccess: () => toast.success('บันทึกการตั้งค่า Auto-Approve แล้ว'),
      onError: () => toast.error('ไม่สามารถบันทึกได้'),
    });
  }

  function handleThresholdChange(e: React.ChangeEvent<HTMLInputElement>) {
    const threshold = Number(e.target.value);
    if (isNaN(threshold) || threshold < 0) return;
    save.mutate({ ...current, threshold }, {
      onSuccess: () => toast.success('บันทึก Threshold แล้ว'),
      onError: () => toast.error('ไม่สามารถบันทึกได้'),
    });
  }

  return (
    <div className="mt-6">
      <h2 className="font-display text-[15px] font-bold text-smat-text mb-1">Auto-Approval Settings</h2>
      <p className="text-[13px] text-smat-text2 mb-4">ตั้งค่าการอนุมัติใบเสนอราคาอัตโนมัติตามวงเงิน</p>

      <Card>
        <CardHeader title="Auto-Approve Config" subtitle="ใช้กับ QT ที่ยอดไม่เกิน Threshold" />
        <CardBody>
          <div className="space-y-5">
            {/* Enable toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] font-bold text-smat-text">เปิดใช้ Auto-Approve</p>
                <p className="text-[11px] text-smat-text3 mt-0.5">
                  เมื่อเปิด QT ที่ยอดไม่เกิน Threshold จะถูกจัดการตามโหมดที่เลือก
                </p>
              </div>
              <button
                onClick={handleToggleEnabled}
                disabled={save.isPending}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0
                  ${current.enabled ? 'bg-smat-green' : 'bg-smat-border2'} disabled:opacity-50`}>
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform
                  ${current.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            {/* Threshold */}
            <div>
              <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1">
                Threshold (฿) — QT ที่ยอด ≤ จำนวนนี้จะถูก Auto-Approve
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-smat-text2">฿</span>
                <input
                  type="number"
                  defaultValue={current.threshold}
                  onBlur={handleThresholdChange}
                  min="0"
                  step="500"
                  disabled={save.isPending}
                  className="w-40 border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] font-mono outline-none focus:border-smat-teal disabled:opacity-50"
                />
              </div>
            </div>

            {/* Mode */}
            <div>
              <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-3">โหมดการทำงาน</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {([
                  {
                    mode: 'auto' as const,
                    label: 'A — อนุมัติอัตโนมัติ',
                    desc: 'ระบบอนุมัติ QT ทันทีที่ยอดไม่เกิน Threshold โดยไม่ต้องรอ Inspector (เขียนลง DB + Audit Log)',
                    icon: '⚡',
                    color: 'border-smat-green bg-smat-green-lt',
                    activeColor: 'border-smat-green bg-smat-green-lt text-smat-green',
                  },
                  {
                    mode: 'flag' as const,
                    label: 'B — Fast-Track Flag',
                    desc: 'ระบบ flag QT ว่า "อนุมัติได้ทันที" แสดง Badge ในคิว แต่ Inspector ยังต้องกด Approve เอง',
                    icon: '🏷️',
                    color: 'border-smat-blue bg-smat-blue-lt',
                    activeColor: 'border-smat-blue bg-smat-blue-lt text-smat-blue',
                  },
                ] as { mode: 'auto' | 'flag'; label: string; desc: string; icon: string; color: string; activeColor: string }[]).map(opt => (
                  <button
                    key={opt.mode}
                    onClick={() => handleModeChange(opt.mode)}
                    disabled={save.isPending || !current.enabled}
                    className={`text-left p-4 rounded-[10px] border-2 transition-all disabled:opacity-40
                      ${current.mode === opt.mode && current.enabled
                        ? opt.activeColor
                        : 'border-smat-border text-smat-text2 hover:border-smat-border2'}`}>
                    <p className="text-[13px] font-bold mb-1">{opt.icon} {opt.label}</p>
                    <p className="text-[11px] leading-snug">{opt.desc}</p>
                    {current.mode === opt.mode && current.enabled && (
                      <p className="text-[10px] font-bold mt-2">✓ กำลังใช้งาน</p>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Status summary */}
            <div className={`p-3 rounded-[8px] text-[12px] font-semibold
              ${current.enabled ? 'bg-smat-green-lt text-smat-green' : 'bg-smat-bg text-smat-text3'}`}>
              {current.enabled
                ? `✓ Auto-Approve เปิดอยู่ — โหมด ${current.mode === 'auto' ? 'A (อัตโนมัติ)' : 'B (Fast-Track Flag)'} สำหรับ QT ≤ ฿${current.threshold.toLocaleString()}`
                : '○ Auto-Approve ปิดอยู่ — Inspector ต้องอนุมัติทุกรายการด้วยตนเอง'}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
