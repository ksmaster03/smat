import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useCreateWorkOrder } from '../../hooks/useWorkOrders.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { toast } from '../../stores/toast.js';

const PROVINCES = [
  'กรุงเทพมหานคร','กระบี่','กาญจนบุรี','กาฬสินธุ์','กำแพงเพชร','ขอนแก่น',
  'จันทบุรี','ฉะเชิงเทรา','ชลบุรี','ชัยนาท','ชัยภูมิ','ชุมพร','เชียงราย',
  'เชียงใหม่','ตรัง','ตราด','ตาก','นครนายก','นครปฐม','นครพนม','นครราชสีมา',
  'นครศรีธรรมราช','นครสวรรค์','นนทบุรี','นราธิวาส','น่าน','บึงกาฬ','บุรีรัมย์',
  'ปทุมธานี','ประจวบคีรีขันธ์','ปราจีนบุรี','ปัตตานี','พระนครศรีอยุธยา','พะเยา',
  'พังงา','พัทลุง','พิจิตร','พิษณุโลก','เพชรบุรี','เพชรบูรณ์','แพร่','ภูเก็ต',
  'มหาสารคาม','มุกดาหาร','แม่ฮ่องสอน','ยโสธร','ยะลา','ร้อยเอ็ด','ระนอง',
  'ระยอง','ราชบุรี','ลพบุรี','ลำปาง','ลำพูน','เลย','ศรีสะเกษ','สกลนคร',
  'สงขลา','สตูล','สมุทรปราการ','สมุทรสงคราม','สมุทรสาคร','สระแก้ว','สระบุรี',
  'สิงห์บุรี','สุโขทัย','สุพรรณบุรี','สุราษฎร์ธานี','สุรินทร์','หนองคาย',
  'หนองบัวลำภู','อ่างทอง','อำนาจเจริญ','อุดรธานี','อุตรดิตถ์','อุทัยธานี','อุบลราชธานี',
];

const schema = z.object({
  plate:           z.string().min(1, 'กรุณากรอกทะเบียน'),
  plateProvince:   z.string().default('กรุงเทพมหานคร'),
  vehicleBrand:    z.string().min(1, 'กรุณากรอกยี่ห้อรถ'),
  vehicleModel:    z.string().min(1, 'กรุณากรอกรุ่นรถ'),
  vehicleYear:     z.coerce.number().min(2000).max(2030).optional().or(z.literal('')),
  customerName:    z.string().min(1, 'กรุณากรอกชื่อลูกค้า'),
  customerPhone:   z.string().optional(),
  contractNumber:  z.string().optional(),
  serviceType:     z.enum(['General','Emergency','Periodic','Claim'], { required_error: 'กรุณาเลือกประเภท' }),
  description:     z.string().optional(),
  scheduledDate:   z.string().optional(),
  serviceCenterId: z.string().uuid().optional().or(z.literal('')),
});

type FormData = z.infer<typeof schema>;

const SERVICE_TYPES = [
  { value: 'General',   label: 'ซ่อมทั่วไป',   icon: '🔧' },
  { value: 'Emergency', label: 'ฉุกเฉิน',       icon: '🚨' },
  { value: 'Periodic',  label: 'ตรวจตามระยะ',   icon: '📅' },
  { value: 'Claim',     label: 'เคลมประกัน',     icon: '📋' },
];

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">{children}</label>;
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="text-[11px] text-smat-red mt-1">{msg}</p>;
}

export function CreateWo() {
  const navigate = useNavigate();
  const create = useCreateWorkOrder();

  const { data: centersData } = useQuery({
    queryKey: ['service-centers'],
    queryFn: () => api.get('/service-centers').then(r => r.data.data),
    staleTime: 60_000,
  });
  const centers = centersData ?? [];

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      plateProvince:   'กรุงเทพมหานคร',
      serviceType:     'General',
      vehicleYear:     '',
    },
  });

  const serviceType = watch('serviceType');

  const onSubmit = (data: FormData) => {
    create.mutate(
      {
        plate:           data.plate,
        plateProvince:   data.plateProvince,
        vehicleBrand:    data.vehicleBrand,
        vehicleModel:    data.vehicleModel,
        vehicleYear:     data.vehicleYear || undefined,
        customerName:    data.customerName,
        customerPhone:   data.customerPhone || undefined,
        contractNumber:  data.contractNumber || undefined,
        serviceType:     data.serviceType,
        description:     data.description || undefined,
        scheduledDate:   data.scheduledDate || undefined,
        serviceCenterId: data.serviceCenterId || undefined,
      },
      {
        onSuccess: (res) => {
          toast.success(`สร้าง WO สำเร็จ: ${res.wo_number}`);
          navigate('/cs/inbox');
        },
        onError: () => toast.error('ไม่สามารถสร้าง WO ได้ กรุณาลองใหม่'),
      }
    );
  };

  return (
    <>
      <div className="flex items-center gap-3 mb-1">
        <button onClick={() => navigate(-1)} className="text-[12px] text-smat-blue font-semibold hover:underline">← กลับ</button>
        <h1 className="font-display text-xl font-bold text-smat-text">สร้าง Work Order ใหม่</h1>
      </div>
      <p className="text-[13px] text-smat-text2 mb-5">กรอกข้อมูลรถและประเภทงานบริการ</p>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">

          {/* Vehicle Info */}
          <Card>
            <CardHeader title="ข้อมูลรถ" />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel>ทะเบียนรถ *</FieldLabel>
                  <input
                    {...register('plate')}
                    placeholder="กข 1234"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono uppercase"
                  />
                  <FieldError msg={errors.plate?.message} />
                </div>
                <div>
                  <FieldLabel>จังหวัด</FieldLabel>
                  <select
                    {...register('plateProvince')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue bg-white"
                  >
                    {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel>ยี่ห้อ *</FieldLabel>
                  <input
                    {...register('vehicleBrand')}
                    placeholder="Toyota"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue"
                  />
                  <FieldError msg={errors.vehicleBrand?.message} />
                </div>
                <div>
                  <FieldLabel>รุ่น *</FieldLabel>
                  <input
                    {...register('vehicleModel')}
                    placeholder="Camry"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue"
                  />
                  <FieldError msg={errors.vehicleModel?.message} />
                </div>
              </div>

              <div>
                <FieldLabel>ปีรถ</FieldLabel>
                <input
                  {...register('vehicleYear')}
                  type="number"
                  placeholder="2022"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono"
                />
              </div>
            </CardBody>
          </Card>

          {/* Customer Info */}
          <Card>
            <CardHeader title="ข้อมูลลูกค้า" />
            <CardBody className="space-y-4">
              <div>
                <FieldLabel>ชื่อลูกค้า *</FieldLabel>
                <input
                  {...register('customerName')}
                  placeholder="สมชาย ใจดี"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue"
                />
                <FieldError msg={errors.customerName?.message} />
              </div>

              <div>
                <FieldLabel>เบอร์โทรศัพท์</FieldLabel>
                <input
                  {...register('customerPhone')}
                  placeholder="081-234-5678"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono"
                />
              </div>

              <div>
                <FieldLabel>หมายเลขสัญญา</FieldLabel>
                <input
                  {...register('contractNumber')}
                  placeholder="CON-2026-XXXXX (ถ้ามี)"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono"
                />
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Service Info */}
        <Card className="mb-5">
          <CardHeader title="ข้อมูลงานบริการ" />
          <CardBody className="space-y-4">
            {/* Service Type */}
            <div>
              <FieldLabel>ประเภทงาน *</FieldLabel>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SERVICE_TYPES.map(t => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setValue('serviceType', t.value as FormData['serviceType'])}
                    className={`p-3 rounded-[8px] border-2 text-center transition-all ${
                      serviceType === t.value
                        ? t.value === 'Emergency'
                          ? 'border-smat-red bg-red-50 text-smat-red'
                          : 'border-smat-blue bg-smat-blue-lt text-smat-blue'
                        : 'border-smat-border text-smat-text2 hover:border-smat-blue hover:bg-smat-blue-lt'
                    }`}
                  >
                    <p className="text-xl mb-1">{t.icon}</p>
                    <p className="text-[11px] font-bold">{t.label}</p>
                  </button>
                ))}
              </div>
              <FieldError msg={errors.serviceType?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>ศูนย์บริการ</FieldLabel>
                <select
                  {...register('serviceCenterId')}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue bg-white"
                >
                  <option value="">— ยังไม่กำหนด —</option>
                  {centers.map((c: { id: string; name_th: string; brand: string }) => (
                    <option key={c.id} value={c.id}>{c.name_th} ({c.brand})</option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel>วันที่นัดหมาย</FieldLabel>
                <input
                  {...register('scheduledDate')}
                  type="date"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue"
                />
              </div>
            </div>

            <div>
              <FieldLabel>รายละเอียดงาน</FieldLabel>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="อธิบายอาการ / งานที่ต้องทำ..."
                className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue resize-none"
              />
            </div>
          </CardBody>
        </Card>

        {serviceType === 'Emergency' && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-4">
            <span>🚨</span>
            <span>งานประเภท Emergency จะถูก Flag ให้ Inspector ตรวจสอบก่อนเป็นลำดับแรก</span>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={create.isPending}
            className="px-6 py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-60 transition-all"
          >
            {create.isPending ? 'กำลังสร้าง...' : '+ สร้าง Work Order'}
          </button>
        </div>
      </form>
    </>
  );
}
