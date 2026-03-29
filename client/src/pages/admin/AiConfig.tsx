import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAiConfig, useSaveAiConfig, type AiConfig } from '../../hooks/useAiConfig.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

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
    </>
  );
}
