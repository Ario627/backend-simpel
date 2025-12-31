import { getTransporter } from "./trasnporter";
import { getEmailTemplate, type EmailTemplateType } from "./templates";
import { encrypt, generateFingerprint } from "../crypto";
import redis from "../redis";


interface sendEmailOptins {
  to: string;
  template: EmailTemplateType;
  data: Record<string, unknown>;
  userId?: string;
}

interface sendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export async function sendEmail(options: sendEmailOptins): Promise<sendEmailResult> {
  const { to, template, data, userId } = options;

  try {
    const emailContent = getEmailTemplate(template, data as never);
    const transporter = getTransporter();

    const result = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
      to,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
      headers: {
        'X-Priority': '1',
        'X-Mailer': 'Anti-Social-Media',
        'X-Entity-Ref-ID': userId || 'anonymous',
      },
    });

    console.log(`Email sent to ${to}: ${result.messageId}`);

    if (userId) {
      await redis.incr(`email_sent: ${userId}: ${new Date().toISOString().split('T')[0]}`);
      await redis.expire(`email_sent: ${userId}: ${new Date().toISOString().split('T')[0]}`, 86400);
    }

    return {
      success: true,
      messageId: result.messageId,
    };
  } catch (error) {
    console.error(`Error sending email to ${to}:`, error);

    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

function parseUserAgent(userAgent: string): string {
  const ua = userAgent.toLocaleLowerCase();

  let os = 'Unknown OS';
  if (ua.includes('windows')) os = 'Windows';
  else if (ua.includes('mac')) os = 'MacOS';
  else if (ua.includes('linux')) os = 'Linux';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('iphone') || ua.includes('ipad')) os = 'iOS';

  let browser = 'Unknown Browser';
  if (ua.includes('chrome')) browser = 'Chrome';
  else if (ua.includes('firefox')) browser = 'Firefox';
  else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';
  else if (ua.includes('edge')) browser = 'Edge';
  else if (ua.includes('opera')) browser = 'Opera';

  return `${browser} on ${os}`;
}

export async function sendOTPEmail(
  to: string,
  userId: string,
  username: string,
  code: string,
  type: 'verify' | 'login' | 'reset',
  clientInfo: { ip: string; userAgent: string }
): Promise<sendEmailResult> {
  const expireIn = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);

  const templateMap = {
    verify: 'otp_verify',
    login: 'otp_login',
    reset: 'otp_reset',
  } as const;

  const template = templateMap[type];

  let data: Record<string, unknown> = {
    code,
    username,
    expireIn
  }

  if (type === 'login') {
    data = {
      ...data,
      ip: clientInfo.ip,
      device: parseUserAgent(clientInfo.userAgent)
    }
  }

  return sendEmail({
    to,
    template,
    data,
    userId
  })
}

export async function sendSecurityAlert(
  to: string,
  userId: string,
  username: string,
  action: string,
  clientInfo: { ip: string; userAgent: string }
): Promise<sendEmailResult> {
  return sendEmail({
    to,
    template: 'security_alert',
    data: {
      username,
      action,
      ip: clientInfo.ip,
      device: parseUserAgent(clientInfo.userAgent)
    },
    userId,
  });
}

export async function sendWelcomeEmail(
  to: string,
  userId: string,
  username: string
): Promise<sendEmailResult> {
  return sendEmail({
    to,
    template: 'welcome',
    data: { username },
    userId,
  });
}

export async function sendPasswordChangedEmail(
  to: string,
  userId: string,
  username: string,
  clientInfo: { ip: string; userAgent: string }
): Promise<sendEmailResult> {
  return sendEmail({
    to,
    template: 'password_changed',
    data: {
      username,
      ip: clientInfo.ip,
      device: parseUserAgent(clientInfo.userAgent),
      time: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
    },
    userId,
  });
}
