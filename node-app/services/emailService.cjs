const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const { generateTicketPdfBuffer } = require('./ticketPdfService.cjs');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanEnv(val, fallback = '') {
  if (val === undefined || val === null) return fallback;
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1);
  }
  return str.trim() || fallback;
}

function getTransporter() {
  const encryption = cleanEnv(process.env.MAIL_ENCRYPTION, 'ssl').toLowerCase();
  const port = parseInt(cleanEnv(process.env.MAIL_PORT, '465'), 10);
  const isSSL = encryption === 'ssl' || port === 465;
  const host = cleanEnv(process.env.MAIL_HOST, 'mail.twodawn.com.ng');
  const user = cleanEnv(process.env.MAIL_USERNAME, 'hello@twodawn.com.ng');
  const pass = cleanEnv(process.env.MAIL_PASSWORD, '#Charles100');

  return nodemailer.createTransport({
    host,
    port,
    secure: isSSL,
    requireTLS: encryption === 'tls',
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

function logEmailToFile({ to, subject, html, attachments = [] }) {
  const logDir = path.join(__dirname, '../../storage/logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  const logPath = path.join(logDir, 'mail.log');
  const attachmentNames = attachments.map((a) => `${a.filename} (${a.content ? a.content.length : 0} bytes)`).join(', ');
  const logEntry = `
======================================================================
[${new Date().toISOString()}] EMAIL SENT
To: ${to}
Subject: ${subject}
Attachments: ${attachmentNames || 'none'}
----------------------------------------------------------------------
HTML Body:
${html}
======================================================================
\n`;
  fs.appendFileSync(logPath, logEntry, 'utf8');
  console.log(`✉️ [Mail Log] Email written to storage/logs/mail.log (To: ${to}, Attachments: ${attachmentNames || 'none'})`);
  return { success: true, messageId: `log_${Date.now()}` };
}

async function sendMailViaDriver({ to, subject, html, attachments = [] }) {
  const driver = cleanEnv(process.env.MAIL_MAILER, 'smtp').toLowerCase();
  const fromAddress = cleanEnv(process.env.MAIL_FROM_ADDRESS, 'hello@twodawn.com.ng');
  const fromName = cleanEnv(process.env.MAIL_FROM_NAME, '2DAWN');
  const formattedFrom = `"${fromName}" <${fromAddress}>`;

  if (driver === 'log') {
    return logEmailToFile({ to, subject, html, attachments });
  }

  if (driver === 'resend') {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is not set in environment variables');
    }
    console.log('✉️ Sending email via Resend API to:', to);
    const resendAttachments = attachments.map((att) => ({
      filename: att.filename,
      content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content,
    }));
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: formattedFrom,
        to: [to],
        subject,
        html,
        ...(resendAttachments.length > 0 ? { attachments: resendAttachments } : {}),
      }),
    });
    const data = await response.json();
    if (!response.ok || data.error) {
      throw new Error(data.error?.message || response.statusText || 'Failed to send via Resend API');
    }
    return { success: true, messageId: data.id || `resend_${Date.now()}` };
  }

  if (driver === 'sendgrid') {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) {
      throw new Error('SENDGRID_API_KEY is not set in environment variables');
    }
    console.log('✉️ Sending email via SendGrid API to:', to);
    const sgAttachments = attachments.map((att) => ({
      content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content,
      filename: att.filename,
      type: att.contentType || 'application/pdf',
      disposition: 'attachment',
    }));
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: fromAddress, name: fromName },
        subject,
        content: [{ type: 'text/html', value: html }],
        ...(sgAttachments.length > 0 ? { attachments: sgAttachments } : {}),
      }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`SendGrid API Error (status ${response.status}): ${errorText || response.statusText}`);
    }
    return { success: true, messageId: response.headers.get('x-message-id') || `sendgrid_${Date.now()}` };
  }

  // Default to SMTP
  console.log('✉️ Sending email via SMTP to:', to);
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: formattedFrom,
    to,
    subject,
    html,
    ...(attachments.length > 0 ? { attachments } : {}),
  });
  return { success: true, messageId: info.messageId };
}

async function sendTicketEmail(order, event) {
  let frontendUrl = cleanEnv(process.env.FRONTEND_URL, 'https://twodawn.com.ng').replace(/\/$/, '');
  if (frontendUrl.includes('twodawn-frontend-real.vercel.app')) {
    frontendUrl = 'https://twodawn.com.ng';
  }
  const eventTitle = String(event?.title || '2DAWN Event').trim();
  const safeEventTitle = escapeHtml(eventTitle);
  const safeReference = escapeHtml(order.paystack_reference || order.reference || '');
  const downloadPdfUrl = `https://api.twodawn.com.ng/orders/${encodeURIComponent(order.paystack_reference || '')}/download`;
  const logoUrl = `${frontendUrl}/logo.svg`;

  // Generate single PDF ticket attachment for the whole order with one QR code
  const attachments = [];
  try {
    const pdfBuffer = await generateTicketPdfBuffer(order, event);
    const filename = `2DAWN-Ticket-${order.ticket_code || order.paystack_reference || 'receipt'}.pdf`;
    attachments.push({
      filename,
      content: pdfBuffer,
      contentType: 'application/pdf',
    });
  } catch (pdfErr) {
    console.error('⚠️ Failed to generate ticket PDF attachment:', pdfErr.message);
  }

  const mailOptions = {
    from: process.env.MAIL_FROM_ADDRESS || 'noreply@twodawn.com.ng',
    to: order.buyer_email,
    subject: `Ticket Receipt: ${eventTitle} (${safeReference})`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #ffffff; padding: 40px 24px; border-radius: 16px; border: 1px solid #e5e7eb;">
        <div style="text-align: center; margin-bottom: 28px;">
          <img src="${logoUrl}" alt="2DAWN" style="height: 38px; width: auto; margin-bottom: 22px;" />
          <h1 style="color: #111827; font-size: 22px; font-weight: 700; line-height: 1.4; margin: 0 0 16px;">
            You just purchased a ticket for "${safeEventTitle}".
          </h1>
          <p style="color: #4b5563; font-size: 16px; line-height: 1.5; margin: 0 0 28px;">
            Download the receipt below.
          </p>
          <div style="margin-bottom: 30px;">
            <a href="${downloadPdfUrl}" style="display: inline-block; background-color: #7c3aed; color: #ffffff; font-weight: 600; font-size: 15px; text-decoration: none; padding: 14px 34px; border-radius: 10px; box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25);">
              Download Receipt (PDF)
            </a>
          </div>
        </div>

        <div style="border-top: 1px solid #f3f4f6; padding-top: 24px; text-align: center;">
          <p style="color: #6b7280; font-size: 13px; margin: 0 0 8px;">
            Your official PDF ticket pass is also attached directly to this email.
          </p>
          <p style="color: #9ca3af; font-size: 12px; margin: 0 0 16px;">
            Order Reference: <strong style="color: #374151;">${safeReference}</strong>
          </p>
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">
            &copy; 2026 2DAWN &bull; <a href="https://twodawn.com.ng" style="color: #7c3aed; text-decoration: none;">twodawn.com.ng</a>
          </p>
        </div>
      </div>
    `,
  };

  try {
    return await sendMailViaDriver({
      to: order.buyer_email,
      subject: mailOptions.subject,
      html: mailOptions.html,
      attachments,
    });
  } catch (error) {
    console.error(`Failed to send email via ${process.env.MAIL_MAILER || 'smtp'} driver:`, error.message);

    if (process.env.APP_ENV !== 'production' && process.env.NODE_ENV !== 'production') {
      console.log('⚠️ Non-production environment detected. Falling back to log driver to prevent flow block.');
      try {
        return logEmailToFile({
          to: order.buyer_email,
          subject: mailOptions.subject,
          html: mailOptions.html,
          attachments,
        });
      } catch (logError) {
        console.error('Failed to write fallback log email:', logError.message);
      }
    }

    return { success: false, error: error.message };
  }
}

async function sendOwnerAlert({ subject, heading, details = [] }) {
  const recipient = String(process.env.OWNER_ALERT_EMAIL || process.env.ADMIN_ALERT_EMAIL || process.env.MAIL_USERNAME || 'hello@twodawn.com.ng').trim();
  if (!recipient) return { success: false, error: 'No owner alert recipient configured' };

  const rows = details.map(({ label, value }) => `
    <tr><td style="padding:8px 12px;color:#71717a;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:.06em">${escapeHtml(label)}</td><td style="padding:8px 12px;color:#18181b;font-size:14px">${escapeHtml(value)}</td></tr>`).join('');

  try {
    return await sendMailViaDriver({
      to: recipient,
      subject: `[2DAWN] ${subject}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fafafa;padding:24px"><div style="background:#18181b;color:white;border-radius:18px;padding:28px"><p style="margin:0 0 10px;color:#a855f7;font-size:11px;font-weight:bold;letter-spacing:.12em">2DAWN OWNER ALERT</p><h1 style="margin:0;font-size:24px">${escapeHtml(heading)}</h1></div><div style="background:white;border:1px solid #e4e4e7;border-top:0;border-radius:0 0 18px 18px;padding:16px"><table style="border-collapse:collapse;width:100%">${rows}</table></div></div>`,
    });
  } catch (error) {
    console.error('Owner alert failed:', error.message);
    return { success: false, error: error.message };
  }
}

const emailQueue = [];
let isProcessing = false;

async function queueTicketEmail(order, event) {
  emailQueue.push({ order, event, timestamp: Date.now() });
  processQueue();
}

async function processQueue() {
  if (isProcessing || emailQueue.length === 0) return;

  isProcessing = true;

  while (emailQueue.length > 0) {
    const job = emailQueue.shift();
    try {
      await sendTicketEmail(job.order, job.event);
    } catch (error) {
      console.error('Email job failed:', error);
    }
  }

  isProcessing = false;
}

async function sendPasswordResetEmail({ to, resetUrl, ttlMinutes = 60 }) {
  const safeUrl = escapeHtml(resetUrl);
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#fafafa;padding:24px">
      <div style="background:#18181b;color:white;border-radius:18px 18px 0 0;padding:28px">
        <p style="margin:0 0 8px;color:#a855f7;font-size:11px;font-weight:bold;letter-spacing:.12em;text-transform:uppercase">2DAWN ACCOUNT SECURITY</p>
        <h1 style="margin:0;font-size:22px">Reset your password</h1>
      </div>
      <div style="background:white;border:1px solid #e4e4e7;border-top:0;border-radius:0 0 18px 18px;padding:28px;color:#18181b;font-size:14px;line-height:1.6">
        <p style="margin:0 0 16px">We received a request to reset the password for your 2DAWN account. Click the button below to choose a new password:</p>
        <p style="margin:24px 0;text-align:center">
          <a href="${safeUrl}" style="display:inline-block;background:#8b5cf6;color:white;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px">Reset Password</a>
        </p>
        <p style="margin:0 0 12px;color:#52525b;font-size:13px">This link will expire in ${Number(ttlMinutes) || 60} minutes. If you didn't request a password reset, you can safely ignore this email.</p>
        <p style="margin:0;color:#71717a;font-size:12px;word-break:break-all">Or copy and paste this link: <a href="${safeUrl}" style="color:#7c3aed">${safeUrl}</a></p>
      </div>
    </div>
  `;

  return sendMailViaDriver({
    to,
    subject: 'Reset your 2DAWN password',
    html,
  });
}

async function sendBroadcastEmail({
  to,
  subject,
  heading,
  body,
  ctaLabel,
  ctaUrl,
  includeGreeting = true,
  recipientName = ''
}) {
  const safeHeading = escapeHtml(heading || subject || 'Update from 2DAWN');
  const safeGreeting = includeGreeting 
    ? (recipientName ? `Hi ${escapeHtml(recipientName)},` : 'Hello,')
    : '';
  
  // Format body with paragraph breaks
  const paragraphs = String(body || '')
    .split(/\n\n+/)
    .map(p => `<p style="margin:0 0 16px;color:#d4d4d8;font-size:15px;line-height:1.6">${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
    .join('');

  const ctaButtonHtml = ctaLabel && ctaUrl ? `
    <div style="margin:28px 0;text-align:center">
      <a href="${escapeHtml(ctaUrl)}" target="_blank" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:12px;letter-spacing:0.02em">
        ${escapeHtml(ctaLabel)}
      </a>
    </div>
  ` : '';

  const html = `
    <div style="background-color:#09090b;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#ffffff;min-height:100%">
      <div style="max-width:580px;margin:0 auto;background:#18181b;border:1px solid #27272a;border-radius:20px;overflow:hidden;box-shadow:0 10px 25px -5px rgba(0,0,0,0.5)">
        <div style="background:linear-gradient(135deg,#7c3aed 0%,#4c1d95 100%);padding:24px 28px;border-bottom:1px solid #3f3f46">
          <div style="font-size:11px;font-family:monospace;letter-spacing:2px;text-transform:uppercase;color:#ddd6fe;font-weight:700;margin-bottom:6px">2DAWN Announcement</div>
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#ffffff;line-height:1.3">${safeHeading}</h1>
        </div>
        <div style="padding:28px 28px 20px 28px">
          ${safeGreeting ? `<p style="margin:0 0 16px;font-weight:600;color:#f4f4f5;font-size:15px">${safeGreeting}</p>` : ''}
          ${paragraphs}
          ${ctaButtonHtml}
        </div>
        <div style="background:#09090b;padding:18px 28px;border-top:1px solid #27272a;text-align:center">
          <p style="margin:0;color:#71717a;font-size:12px;font-family:monospace">Sent by 2DAWN Super Admin • <a href="https://twodawn.com.ng" style="color:#a78bfa;text-decoration:none">twodawn.com.ng</a></p>
        </div>
      </div>
    </div>
  `;

  return sendMailViaDriver({
    to,
    subject: subject || 'Notice from 2DAWN',
    html,
  });
}

module.exports = {
  sendTicketEmail,
  queueTicketEmail,
  processQueue,
  sendOwnerAlert,
  sendPasswordResetEmail,
  sendBroadcastEmail,
  sendMailViaDriver,
};
