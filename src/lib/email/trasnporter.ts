import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';
import type SMTPPool from 'nodemailer/lib/smtp-pool';

let transporter: Transporter | null = null;

export function getTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  const config: SMTPPool.Options = {
    host: process.env.SMTP_HOST || 'smtp.example.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 30000,

    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
      minVersion: 'TLSv1.2',
    },
  };

  transporter = nodemailer.createTransport(config);

  transporter.verify((error) => {
    if (error) {
      console.error('Error configuring SMTP transporter:', error);
    } else {
      console.log('SMTP transporter is configured and ready to send emails.');
    }
  });

  return transporter;
}

export async function closeTransporter(): Promise<void> {
  if (transporter) {
    transporter.close();
    transporter = null;
  }
}

export async function verifyConnection(): Promise<boolean> {
  try {
    const transport = getTransporter();
    await transport.verify();
    return true;
  } catch (error) {
    console.error('SMTP connection verification failed:', error);
    return false;
  }
}
