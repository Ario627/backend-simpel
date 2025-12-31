export type EmailTemplateType =
  | 'otp_verify'
  | 'otp_login'
  | 'otp_reset'
  | 'welcome'
  | 'password_changed'
  | 'social_connected'
  | 'security_alert';

interface TemplateData {
  otp_verify: { code: string; username: string; expiresIn: string; };
  otp_login: { code: string; username: string; expiresIn: string; };
  otp_reset: { code: string; username: string; expiresIn: string; };
  welcome: { username: string; };
  password_changed: { username: string; changedAt: string; };
  social_connected: { username: string; provider: string; connectedAt: string; };
  security_alert: { username: string; alertDetails: string; alertAt: string; };
}

interface EmailTemplate {
  subject: string;
  html: (data: any) => string;
  text: (data: any) => string;
}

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
</html>`
}
