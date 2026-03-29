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
