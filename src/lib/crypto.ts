import { createCipheriv, createDecipheriv, randomBytes, createHash, timingSafeEqual } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 32;

function getEncryptionKey(): Buffer {
  const key = process.env.EMAIL_ENCRYPTION_KEY;
  if (!key) {
    throw new Error('EMAIL_ENCRYPTION_KEY is not defined in environment variables');
  }
  return Buffer.from(key, 'hex');
}

export function encrypt(text: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');

  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decrypt(encryptedText: string): string {
  const key = getEncryptionKey();

  const parts = encryptedText.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted text format');
  }

  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

export function generateSecureOTP(length: number = 6): string {
  const bytes = randomBytes(length);

  let otp = '';

  for (let i = 0; i < length; i++) {
    otp += (bytes[i] % 10).toString();
  }

  return otp;
}

export function generateSecureToken(length: number = 32): string {
  return randomBytes(length).toString('hex');
}

export function hashOTP(otp: string, salt: string): string {
  const secret = process.env.OTP_SECRET || 'default_secret';
  return createHash('sha256')
    .update(`${otp}:${salt}:${secret}`)
    .digest('hex');
}

export function generateSalt(): string {
  return randomBytes(SALT_LENGTH).toString('hex');
}

export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function generateHMAC(data: string): string {
  const secret = process.env.HMAC_SECRET || 'default_hmac_secret';
  return createHash('sha256')
    .update(`${data}:${secret}`)
    .digest('hex');
}

export function verifyHMAC(data: string, signature: string): boolean {
  const expectedSignature = generateHMAC(data);
  return secureCompare(expectedSignature, signature);
}

export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return '***@***';

  const maskedLocal = localPart.length > 2
    ? localPart[0] + '*'.repeat(localPart.length - 2) + localPart.slice(-1)
    : '*'.repeat(localPart.length);


  const domainParts = domain.split('.')
  const maskedDomain = domainParts.length > 1
    ? `${domainParts[0][0]}${'*'}.repeat(domainParts[0].length - 1)}.${domainParts.slice(1).join('.')}`
    : domain;

  return `${maskedLocal}@${maskedDomain}`;

}

export function generateFingerprint(ip: string, userAgent: string, additionalData?: string): string {
  const data = `${ip}:${userAgent}:${additionalData || ''}`;
  return createHash('sha256')
    .update(data)
    .digest('hex');
}
