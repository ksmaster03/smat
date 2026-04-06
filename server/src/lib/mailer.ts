import nodemailer from 'nodemailer';
import { env } from '../env.js';

function createTransport() {
  if (!env.SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
}

export async function sendWelcomeEmail(to: string, fullName: string, centerName: string, setPasswordLink: string): Promise<void> {
  const transport = createTransport();
  if (!transport) {
    console.log(`[mailer] Welcome / set-password link for ${to}: ${setPasswordLink}`);
    return;
  }

  await transport.sendMail({
    from: `"SMAT Portal" <${env.SMTP_FROM}>`,
    to,
    subject: 'ยินดีต้อนรับสู่ SMAT Portal — ตั้งรหัสผ่านของคุณ',
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px;">
        <div style="background:#1557D0; border-radius:12px 12px 0 0; padding:24px; text-align:center;">
          <h1 style="color:#fff; margin:0; font-size:22px; letter-spacing:1px;">SMAT Portal</h1>
          <p style="color:#c8d8ff; margin:4px 0 0; font-size:13px;">Mobile Workflow Platform</p>
        </div>
        <div style="background:#fff; border:1px solid #e2e8f0; border-top:none; border-radius:0 0 12px 12px; padding:32px 24px;">
          <h2 style="color:#1e293b; font-size:18px; margin:0 0 8px;">ยินดีต้อนรับ, ${fullName}!</h2>
          <p style="color:#64748b; font-size:14px; margin:0 0 24px; line-height:1.6;">
            บัญชีผู้ใช้สำหรับ <strong style="color:#1e293b;">${centerName}</strong>
            ได้รับการอนุมัติแล้ว กรุณาตั้งรหัสผ่านของคุณเพื่อเริ่มใช้งานระบบ
          </p>
          <div style="text-align:center; margin: 28px 0;">
            <a href="${setPasswordLink}"
               style="display:inline-block; background:#1557D0; color:#fff; padding:14px 32px;
                      border-radius:8px; text-decoration:none; font-weight:bold; font-size:15px;">
              ตั้งรหัสผ่านและเข้าสู่ระบบ
            </a>
          </div>
          <p style="color:#94a3b8; font-size:12px; margin:24px 0 0; line-height:1.6;">
            ลิงก์นี้จะหมดอายุใน <strong>24 ชั่วโมง</strong><br/>
            หากคุณไม่ได้ลงทะเบียน กรุณาเพิกเฉยต่ออีเมลนี้
          </p>
        </div>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(to: string, resetLink: string): Promise<void> {
  const transport = createTransport();
  if (!transport) {
    // Dev mode — log the link instead of sending
    console.log(`[mailer] Password reset link for ${to}: ${resetLink}`);
    return;
  }

  await transport.sendMail({
    from: `"SMAT Portal" <${env.SMTP_FROM}>`,
    to,
    subject: 'รีเซ็ตรหัสผ่าน SMAT Portal',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1557D0; margin-bottom: 8px;">รีเซ็ตรหัสผ่าน SMAT Portal</h2>
        <p style="color: #555; margin-bottom: 24px;">
          คุณได้ขอรีเซ็ตรหัสผ่าน กรุณาคลิกปุ่มด้านล่างภายใน 1 ชั่วโมง
        </p>
        <a href="${resetLink}"
           style="display:inline-block; background:#1557D0; color:#fff; padding:12px 24px;
                  border-radius:8px; text-decoration:none; font-weight:bold; font-size:14px;">
          รีเซ็ตรหัสผ่าน
        </a>
        <p style="color:#999; font-size:12px; margin-top:24px;">
          หากคุณไม่ได้ขอรีเซ็ตรหัสผ่าน ให้เพิกเฉยต่ออีเมลนี้<br/>
          ลิงก์จะหมดอายุใน 1 ชั่วโมง
        </p>
      </div>
    `,
  });
}
