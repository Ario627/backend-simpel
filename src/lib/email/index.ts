import { getTransporter } from "./trasnporter";
import { getEmailTemplate, type EmailTemplateType, type TemplateData } from "./templates";
import { encrypt, generateFingerprint, maskEmail } from "../crypto";
import redis from "../redis";


interface sendEmailOptins<T extends keyof TemplateData> {
  to: string;
  template: T;
  data: TemplateData[T];
  userId?: string;
}

interface sendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

const email_limit = parseInt(process.env.EMAIL_DAILY_LIMIT || '10', 10);

export async function sendEmail<T extends keyof TemplateData>(options: sendEmailOptins<T>): Promise<sendEmailResult> {
  const { to, template, data, userId } = options;

  try {
    if (!to || !to.includes('@')) {
      throw new Error('Invalid email address');
    }

    if (userId) {
      const today = new Date().toISOString().split('T')[0];
      const key = `email_sent: ${userId}: ${today}`;

      const currentUser = await redis.get(key);
      if (currentUser && parseInt(currentUser) >= email_limit) {
        console.warn(`Rate limiting email for user ${userId} to ${to}`);

        return {
          success: false,
          error: 'Daily email limit reached',
        };
      }
    }

    const emailContent = getEmailTemplate(template, data);
    const transporter = getTransporter();

    const result = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
      to,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
      headers: {
        'X-Priority': '1',
        'X-Mailer': 'Anti-Social-Media-System1',
        'X-Entity-Ref-ID': userId || 'anonymous',
      },
    });

    console.log(`Email sent to ${maskEmail(to)}: ID ${result.messageId}`);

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
  const expiresIn = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);

  const templateMap = {
    verify: 'otp_verify',
    login: 'otp_login',
    reset: 'otp_reset',
  } as const;

  const template = templateMap[type]


  if (type === 'login') {
    return sendEmail({
      to,
      template,
      data: {
        code,
        username,
        expiresIn,
        ip: clientInfo.ip,
        device: parseUserAgent(clientInfo.userAgent),
      },
      userId
    })
  }

  return sendEmail({
    to,
    template,
    data: {
      code,
      username,
      expiresIn,
    },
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
      device: parseUserAgent(clientInfo.userAgent),
      time: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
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
