import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';

const schema = z.object({
  workOrderId:     z.string().uuid('กรุณาระบุ WO'),
  partDescription: z.string().min(1, 'กรุณาระบุรายการอะไหล่'),
  partNumber:      z.string().optional(),
  waitingSince:    z.string().min(1),
  expectedReceipt: z.string().optional(),
  notes:           z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function WaitingPartsForm() {
  const qc = useQueryClient();

  const { data: list = [] } = useQuery({
    queryKey: ['waiting-parts'],
    queryFn: () => api.get('/waiting-parts').then(r => r.data.data),
    refetchInterval: 30_000,
  });

  const create = useMutation({
    mutationFn: (payload: FormData) => api.post('/waiting-parts', payload).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['waiting-parts'] }),
  });

  const resolve = useMutation({
    mutationFn: (id: string) => api.patch(`/waiting-parts/${id}/resolve`).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['waiting-parts'] }),
  });

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { waitingSince: new Date().toISOString().split('T')[0] },
  });

  const onSubmit = (data: FormData) => {
    create.mutate(data, { onSuccess: () => reset() });
  };

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">แจ้งรถค้างซ่อม / รออะไหล่</h1>
      <p className="text-[13px] text-smat-text2 mb-5">รายงานรถที่รออะไหล่ให้ Inspector และ CS ทราบ</p>

      <div className="grid grid-cols-2 gap-5">
        <Card>
          <CardHeader title="แจ้งรายการใหม่" />
          <CardBody>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Work Order</label>
                <WoSearchBox
                  value={watch('workOrderId') ?? ''}
                  onChange={(id) => setValue('workOrderId', id, { shouldValidate: true })}
                  placeholder="🔍  ค้นหา WO, ทะเบียน, ลูกค้า..."
                />
                {errors.workOrderId && <p className="text-[11px] text-smat-red mt-1">{errors.workOrderId.message}</p>}
              </div>
              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">รายการอะไหล่</label>
                <input {...register('partDescription')} placeholder="ชื่ออะไหล่ที่รอ"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-green" />
                {errors.partDescription && <p className="text-[11px] text-smat-red mt-1">{errors.partDescription.message}</p>}
              </div>
              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">เลขพาร์ท (OEM)</label>
                <input {...register('partNumber')} placeholder="เช่น 04465-0K290"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">รอตั้งแต่</label>
                  <input type="date" {...register('waitingSince')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">คาดว่าจะได้รับ</label>
                  <input type="date" {...register('expectedReceipt')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">หมายเหตุ</label>
                <textarea {...register('notes')} rows={2}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green resize-none" />
              </div>
              <button type="submit" disabled={create.isPending}
                className="w-full py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all">
                {create.isPending ? 'กำลังบันทึก...' : '⏳ แจ้งรออะไหล่'}
              </button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={`รายการรออะไหล่ (${list.length})`} />
          <CardBody className="p-0">
            {list.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-smat-text3">ไม่มีรายการรออะไหล่ ✓</div>
            ) : (
              <div className="divide-y divide-smat-border">
                {list.map((wp: {
                  id: string; wo_number: string; plate: string;
                  part_description: string; part_number: string | null;
                  waiting_since: string; expected_receipt: string | null;
                  center_name: string | null; reported_by_name: string;
                }) => {
                  const days = Math.floor((Date.now() - new Date(wp.waiting_since).getTime()) / 86400000);
                  return (
                    <div key={wp.id} className={`p-4 ${days >= 3 ? 'bg-red-50' : ''}`}>
                      <div className="flex items-start justify-between mb-1">
                        <div>
                          <span className="font-mono text-[11px] font-semibold text-smat-blue">{wp.wo_number}</span>
                          <span className="mx-1.5 text-smat-text3">·</span>
                          <span className="text-[12px] font-semibold">{wp.plate}</span>
                        </div>
                        <span className={`text-[10px] font-bold ${days >= 3 ? 'text-smat-red' : 'text-smat-text3'}`}>
                          {days} วัน
                        </span>
                      </div>
                      <p className="text-[12px] text-smat-text mb-1">{wp.part_description}</p>
                      {wp.part_number && <p className="font-mono text-[10px] text-smat-text3 mb-1">{wp.part_number}</p>}
                      {wp.expected_receipt && (
                        <p className="text-[10px] text-smat-text3">คาดรับ: {new Date(wp.expected_receipt).toLocaleDateString('th-TH')}</p>
                      )}
                      <div className="flex justify-end mt-2">
                        <button onClick={() => resolve.mutate(wp.id)}
                          className="text-[10px] font-bold text-smat-green border border-green-300 px-2.5 py-1 rounded-[5px] hover:bg-smat-green hover:text-white transition-all">
                          ✓ รับอะไหล่แล้ว
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
