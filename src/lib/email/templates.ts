/**
 * Email template types
 */
export type EmailTemplateType =
  | 'otp_verify'
  | 'otp_login'
  | 'otp_reset'
  | 'welcome'
  | 'password_changed'
  | 'social_connected'
  | 'security_alert';

interface TemplateData {
  otp_verify: { code: string; username: string; expiresIn: number };
  otp_login: { code: string; username: string; expiresIn: number; ip: string; device: string };
  otp_reset: { code: string; username: string; expiresIn: number };
  welcome: { username: string };
  password_changed: { username: string; ip: string; device: string; time: string };
  social_connected: { username: string; platform: string; platformUsername: string };
  security_alert: { username: string; action: string; ip: string; device: string; time: string };
}

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

/**
 * Base HTML template wrapper
 */
function baseTemplate(content: string): string {
  return `
<! DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Anti-Social Media</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td {font-family:  Arial, Helvetica, sans-serif ! important;}
  </style>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 480px; background-color: #ffffff; border-radius:  16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          ${content}
        </table>
        
        <!-- Footer -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 480px; margin-top: 24px;">
          <tr>
            <td align="center" style="padding: 0 20px;">
              <p style="color: #9ca3af; font-size: 12px; margin:  0; line-height: 1.5;">
                This email was sent by Anti-Social Media. <br>
                If you didn't request this, you can safely ignore this email. 
              </p>
              <p style="color: #9ca3af; font-size: 11px; margin: 16px 0 0 0;">
                © ${new Date().getFullYear()} Anti-Social Media. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * OTP Code display component
 */
function otpCodeBlock(code: string): string {
  // Split code into individual digits for better display
  const digits = code.split('').map(digit =>
    `<td style="width: 48px; height: 56px; background-color: #f3f4f6; border-radius:  8px; text-align: center; vertical-align: middle;">
      <span style="font-family: 'Courier New', monospace; font-size: 28px; font-weight: bold; color: #1f2937;">${digit}</span>
    </td>`
  ).join('<td style="width: 8px;"></td>');

  return `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:  24px auto;">
      <tr>
        ${digits}
      </tr>
    </table>`;
}

/**
 * Generate OTP verification email
 */
function otpVerifyTemplate(data: TemplateData['otp_verify']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background:  linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 32px; text-align: center;">
        <h1 style="color:  #ffffff; margin: 0; font-size: 24px; font-weight: 600;">🤖 Anti-Social Media</h1>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <h2 style="color: #1f2937; margin: 0 0 8px 0; font-size: 20px; text-align: center;">Verify Your Email</h2>
        <p style="color:  #6b7280; margin: 0 0 24px 0; text-align: center; line-height: 1.5;">
          Hey <strong>${data.username}</strong>!  Use this code to verify your email address: 
        </p>
        
        ${otpCodeBlock(data.code)}
        
        <div style="background-color: #fef3c7; border-radius: 8px; padding: 16px; margin:  24px 0;">
          <p style="color: #92400e; margin: 0; font-size: 14px; text-align: center;">
            ⏱️ This code expires in <strong>${data.expiresIn} minutes</strong>
          </p>
        </div>
        
        <p style="color: #9ca3af; font-size: 13px; margin: 0; text-align: center; line-height: 1.5;">
          Don't share this code with anyone. <br>
          Our team will never ask for your code.
        </p>
      </td>
    </tr>
  `);

  return {
    subject: `${data.code} - Verify Your Email | Anti-Social Media`,
    html,
    text: `Hey ${data.username}!\n\nYour verification code is: ${data.code}\n\nThis code expires in ${data.expiresIn} minutes.\n\nDon't share this code with anyone. `,
  };
}

/**
 * Generate OTP login email
 */
function otpLoginTemplate(data: TemplateData['otp_login']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 32px; text-align:  center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 600;">🔐 Login Request</h1>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <h2 style="color: #1f2937; margin: 0 0 8px 0; font-size:  20px; text-align: center;">Your Login Code</h2>
        <p style="color: #6b7280; margin:  0 0 24px 0; text-align: center; line-height:  1.5;">
          Hey <strong>${data.username}</strong>!  Use this code to log in:
        </p>
        
        ${otpCodeBlock(data.code)}
        
        <div style="background-color: #f3f4f6; border-radius: 8px; padding:  16px; margin: 24px 0;">
          <p style="color:  #6b7280; margin: 0; font-size: 13px;">
            <strong>Login attempt from:</strong><br>
            📍 IP: ${data.ip}<br>
            💻 Device: ${data.device}
          </p>
        </div>
        
        <div style="background-color: #fef3c7; border-radius: 8px; padding: 16px; margin: 0 0 24px 0;">
          <p style="color:  #92400e; margin: 0; font-size: 14px; text-align: center;">
            ⏱️ This code expires in <strong>${data.expiresIn} minutes</strong>
          </p>
        </div>
        
        <div style="background-color: #fee2e2; border-radius: 8px; padding: 16px;">
          <p style="color: #dc2626; margin:  0; font-size: 13px; text-align:  center;">
            ⚠️ If you didn't request this login, ignore this email and consider changing your password.
          </p>
        </div>
      </td>
    </tr>
  `);

  return {
    subject: `${data.code} - Login Code | Anti-Social Media`,
    html,
    text: `Hey ${data.username}!\n\nYour login code is: ${data.code}\n\nLogin attempt from:\nIP: ${data.ip}\nDevice:  ${data.device}\n\nThis code expires in ${data.expiresIn} minutes.\n\nIf you didn't request this, ignore this email.`,
  };
}

/**
 * Generate OTP password reset email
 */
function otpResetTemplate(data: TemplateData['otp_reset']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 32px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size:  24px; font-weight: 600;">🔑 Password Reset</h1>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <h2 style="color: #1f2937; margin: 0 0 8px 0; font-size: 20px; text-align: center;">Reset Your Password</h2>
        <p style="color: #6b7280; margin: 0 0 24px 0; text-align: center; line-height: 1.5;">
          Hey <strong>${data.username}</strong>!  Use this code to reset your password:
        </p>
        
        ${otpCodeBlock(data.code)}
        
        <div style="background-color: #fef3c7; border-radius: 8px; padding:  16px; margin: 24px 0;">
          <p style="color:  #92400e; margin: 0; font-size: 14px; text-align: center;">
            ⏱️ This code expires in <strong>${data.expiresIn} minutes</strong>
          </p>
        </div>
        
        <div style="background-color: #fee2e2; border-radius: 8px; padding: 16px;">
          <p style="color:  #dc2626; margin: 0; font-size: 13px; text-align: center;">
            ⚠️ If you didn't request a password reset, please secure your account immediately. 
          </p>
        </div>
      </td>
    </tr>
  `);

  return {
    subject: `${data.code} - Password Reset | Anti-Social Media`,
    html,
    text: `Hey ${data.username}!\n\nYour password reset code is: ${data.code}\n\nThis code expires in ${data.expiresIn} minutes.\n\nIf you didn't request this, please secure your account immediately. `,
  };
}

/**
 * Generate welcome email
 */
function welcomeTemplate(data: TemplateData['welcome']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size:  28px; font-weight: 600;">🎉 Welcome! </h1>
        <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 16px;">${data.username}</p>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <h2 style="color: #1f2937; margin:  0 0 16px 0; font-size: 20px;">Your AI Twin is Ready!  🤖</h2>
        <p style="color: #6b7280; margin: 0 0 24px 0; line-height: 1.6;">
          Thanks for joining Anti-Social Media! Now you can let your AI twin handle your social media presence while you focus on what matters. 
        </p>
        
        <div style="background-color: #f3f4f6; border-radius:  12px; padding: 24px; margin:  0 0 24px 0;">
          <h3 style="color: #1f2937; margin: 0 0 16px 0; font-size: 16px;">🚀 Quick Start:</h3>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                <span style="display: inline-block; width: 24px; height: 24px; background-color: #667eea; color: white; border-radius:  50%; text-align: center; line-height: 24px; margin-right: 12px; font-size: 12px;">1</span>
                Complete the personality quiz
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                <span style="display: inline-block; width: 24px; height: 24px; background-color: #667eea; color:  white; border-radius: 50%; text-align: center; line-height: 24px; margin-right: 12px; font-size:  12px;">2</span>
                Connect your social media accounts
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color:  #6b7280; font-size:  14px;">
                <span style="display: inline-block; width: 24px; height: 24px; background-color: #667eea; color: white; border-radius:  50%; text-align: center; line-height: 24px; margin-right: 12px; font-size: 12px;">3</span>
                Let AI generate posts for you
              </td>
            </tr>
          </table>
        </div>
        
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center">
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/quiz" style="display: inline-block; background:  linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                Take the Quiz →
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `);

  return {
    subject: `Welcome to Anti-Social Media, ${data.username}! 🎉`,
    html,
    text: `Welcome to Anti-Social Media, ${data.username}!\n\nYour AI Twin is ready!\n\nQuick Start:\n1. Complete the personality quiz\n2. Connect your social media accounts\n3. Let AI generate posts for you\n\nGet started:  ${process.env.NEXT_PUBLIC_APP_URL}/quiz`,
  };
}

/**
 * Generate password changed email
 */
function passwordChangedTemplate(data: TemplateData['password_changed']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 32px; text-align: center;">
        <h1 style="color:  #ffffff; margin:  0; font-size: 24px; font-weight:  600;">✅ Password Changed</h1>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <h2 style="color: #1f2937; margin: 0 0 16px 0; font-size: 20px; text-align: center;">Your password has been updated</h2>
        
        <div style="background-color: #f3f4f6; border-radius: 8px; padding: 16px; margin: 0 0 24px 0;">
          <p style="color: #6b7280; margin: 0; font-size: 13px;">
            <strong>Change details:</strong><br>
            👤 Account: ${data.username}<br>
            📍 IP:  ${data.ip}<br>
            💻 Device: ${data.device}<br>
            🕐 Time: ${data.time}
          </p>
        </div>
        
        <div style="background-color: #fee2e2; border-radius: 8px; padding: 16px;">
          <p style="color: #dc2626; margin:  0; font-size: 13px; text-align:  center;">
            ⚠️ If you didn't make this change, please contact support immediately and secure your account.
          </p>
        </div>
      </td>
    </tr>
  `);

  return {
    subject: '✅ Password Changed | Anti-Social Media',
    html,
    text: `Your password has been changed.\n\nAccount:  ${data.username}\nIP: ${data.ip}\nDevice:  ${data.device}\nTime: ${data.time}\n\nIf you didn't make this change, please contact support immediately. `,
  };
}

/**
 * Generate social connected email
 */
function socialConnectedTemplate(data: TemplateData['social_connected']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); padding: 32px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 600;">🔗 Account Connected</h1>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding:  32px; text-align: center;">
        <div style="font-size: 48px; margin-bottom: 16px;">✅</div>
        <h2 style="color: #1f2937; margin:  0 0 8px 0; font-size: 20px;">${data.platform} Connected! </h2>
        <p style="color:  #6b7280; margin: 0 0 24px 0;">
          Hey <strong>${data.username}</strong>! <br>
          Your account <strong>@${data.platformUsername}</strong> is now connected.
        </p>
        
        <div style="background-color:  #f0fdf4; border-radius: 8px; padding: 16px;">
          <p style="color: #166534; margin: 0; font-size: 14px;">
            🎉 You can now generate and schedule posts for this account!
          </p>
        </div>
      </td>
    </tr>
  `);

  return {
    subject: `🔗 ${data.platform} Connected | Anti-Social Media`,
    html,
    text: `Hey ${data.username}!\n\n${data.platform} account @${data.platformUsername} is now connected.\n\nYou can now generate and schedule posts for this account! `,
  };
}

/**
 * Generate security alert email
 */
function securityAlertTemplate(data: TemplateData['security_alert']): EmailTemplate {
  const html = baseTemplate(`
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%); padding: 32px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 600;">🚨 Security Alert</h1>
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <h2 style="color: #1f2937; margin: 0 0 16px 0; font-size: 20px; text-align: center;">Suspicious Activity Detected</h2>
        
        <div style="background-color:  #fee2e2; border-radius: 8px; padding: 16px; margin:  0 0 24px 0;">
          <p style="color: #dc2626; margin:  0; font-size: 14px; text-align: center;">
            <strong>${data.action}</strong>
          </p>
        </div>
        
        <div style="background-color:  #f3f4f6; border-radius:  8px; padding: 16px; margin: 0 0 24px 0;">
          <p style="color:  #6b7280; margin: 0; font-size:  13px;">
            <strong>Activity details:</strong><br>
            👤 Account: ${data.username}<br>
            📍 IP: ${data.ip}<br>
            💻 Device: ${data.device}<br>
            🕐 Time: ${data.time}
          </p>
        </div>
        
        <p style="color: #6b7280; font-size: 14px; margin: 0 0 24px 0; text-align: center; line-height: 1.5;">
          If this was you, you can ignore this email. <br>
          If not, please secure your account immediately. 
        </p>
        
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center">
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/settings/security" style="display: inline-block; background-color: #dc2626; color:  #ffffff; text-decoration: none; padding:  14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                Secure My Account
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `);

  return {
    subject: '🚨 Security Alert | Anti-Social Media',
    html,
    text: `Security Alert!\n\n${data.action}\n\nAccount: ${data.username}\nIP: ${data.ip}\nDevice: ${data.device}\nTime:  ${data.time}\n\nIf this wasn't you, secure your account immediately:  ${process.env.NEXT_PUBLIC_APP_URL}/settings/security`,
  };
}

/**
 * Get email template by type
 */
export function getEmailTemplate<T extends EmailTemplateType>(
  type: T,
  data: TemplateData[T]
): EmailTemplate {
  switch (type) {
    case 'otp_verify':
      return otpVerifyTemplate(data as TemplateData['otp_verify']);
    case 'otp_login':
      return otpLoginTemplate(data as TemplateData['otp_login']);
    case 'otp_reset':
      return otpResetTemplate(data as TemplateData['otp_reset']);
    case 'welcome':
      return welcomeTemplate(data as TemplateData['welcome']);
    case 'password_changed':
      return passwordChangedTemplate(data as TemplateData['password_changed']);
    case 'social_connected':
      return socialConnectedTemplate(data as TemplateData['social_connected']);
    case 'security_alert':
      return securityAlertTemplate(data as TemplateData['security_alert']);
    default:
      throw new Error(`Unknown email template type:  ${type}`);
  }
}
