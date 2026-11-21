const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const https = require('https');
const http = require('http');

// Statically require standard font exports so serverless packagers (@vercel/nft) bundle them into deployment
try {
  require('pdfkit/standard-fonts/Helvetica');
  require('pdfkit/standard-fonts/HelveticaBold');
  require('pdfkit/standard-fonts/Courier');
  require('pdfkit/standard-fonts/CourierBold');
  require('pdfkit/standard-fonts/TimesRoman');
  require('pdfkit/standard-fonts/TimesBold');
} catch (_) {}

/**
 * Resolves order amount in Naira, handling both kobo amounts (from Paystack / Turso DB)
 * and Naira amounts (from test scripts or direct total_amount fields).
 */
function resolveAmountNaira(order) {
  if (order.total_amount !== undefined && order.total_amount !== null && Number(order.total_amount) > 0) {
    return Number(order.total_amount);
  }
  const raw = Number(order.amount || 0);
  if (raw <= 0) return 0;
  return raw >= 10000 ? raw / 100 : raw;
}

/**
 * Safely downloads an image buffer with a strict timeout so PDF generation never blocks.
 *
 * @param {string} url - Image URL
 * @param {number} timeoutMs - Timeout in milliseconds
 * @returns {Promise<Buffer|null>} Image buffer or null
 */
async function fetchImageBuffer(url, timeoutMs = 3500) {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) return null;

  return new Promise((resolve) => {
    try {
      const client = url.startsWith('https') ? https : http;
      const req = client.get(url, { timeout: timeoutMs }, (res) => {
        if (res.statusCode !== 200) {
          return resolve(null);
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          try {
            resolve(Buffer.concat(chunks));
          } catch (_) {
            resolve(null);
          }
        });
      });

      req.on('error', () => resolve(null));
      req.on('timeout', () => {
        req.destroy();
        resolve(null);
      });
    } catch (_) {
      resolve(null);
    }
  });
}

/**
 * Generates an ultra-premium, pro UI/UX designer single-page event ticket pass
 * with a dedicated space for the official event flyer.
 *
 * @param {object} order - Order record
 * @param {object} event - Event record
 * @returns {Promise<Buffer>} PDF buffer
 */
async function generateTicketPdfBuffer(order, event) {
  const qrValue = String(order.ticket_code || order.paystack_reference || '2DAWN').trim();
  const qrPngBuffer = await QRCode.toBuffer(qrValue, {
    type: 'png',
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  // Attempt to fetch event flyer artwork from Cloudinary or external URL
  const flyerUrl =
    event?.image_path ||
    event?.flyer ||
    event?.flyer_url ||
    event?.image ||
    event?.image_url ||
    event?.cover_image ||
    null;

  let flyerBuffer = null;
  if (flyerUrl) {
    if (flyerUrl.startsWith('http')) {
      flyerBuffer = await fetchImageBuffer(flyerUrl, 3500);
    } else {
      try {
        const fs = require('fs');
        const path = require('path');
        const cleanPath = flyerUrl.replace(/^\//, '');
        const localCandidates = [
          path.resolve(__dirname, '../../frontend/public', cleanPath),
          path.resolve(__dirname, '../public', cleanPath),
          path.resolve(__dirname, '../../', cleanPath),
        ];
        for (const cand of localCandidates) {
          if (fs.existsSync(cand)) {
            flyerBuffer = fs.readFileSync(cand);
            break;
          }
        }
      } catch (_) {}
    }
  }

  let regData = null;
  if (order.registration_data) {
    try {
      regData = typeof order.registration_data === 'string' ? JSON.parse(order.registration_data) : order.registration_data;
    } catch (_) {}
  }

  const eventTitle = String(event?.title || '2DAWN Event').trim();
  const rawDate = event?.starts_at || event?.event_date || event?.date;
  const startDate = rawDate
    ? new Date(rawDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Date to be announced';
  const startTime = rawDate
    ? new Date(rawDate).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'TBD';

  const venue = String(event?.venue || event?.location || 'Venue to be announced').trim();
  const state = event?.state ? `, ${String(event.state).toUpperCase()}` : '';
  const buyerName = String(order.buyer_name || 'Guest').trim();
  const buyerEmail = String(order.buyer_email || 'Not provided').trim();
  const buyerPhone = String(order.buyer_phone || 'Not provided').trim();
  const ticketType = String(order.ticket_type || 'General Admission').trim();
  const quantity = Number(order.quantity || 1);
  const reference = String(order.paystack_reference || order.reference || '').trim();
  const ticketCode = String(order.ticket_code || reference).trim();

  const amountNaira = resolveAmountNaira(order);
  const amountStr =
    amountNaira > 0
      ? `NGN ${amountNaira.toLocaleString('en-NG', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : 'FREE PASS';

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 28,
        autoFirstPage: true,
        info: {
          Title: `2DAWN Pass - ${eventTitle} (${ticketCode})`,
          Author: '2DAWN (twodawn.com.ng)',
          Subject: 'Official Event Pass',
        },
      });

      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;

      // Soft architectural background
      doc.rect(0, 0, pageWidth, pageHeight).fill('#f1f5f9');

      // Main Ticket Pass Container
      const cardX = 36;
      const cardY = 28;
      const cardW = pageWidth - 72; // ~523 pt
      const cardH = 780;

      // Outer Ticket Card with subtle shadow border
      doc.roundedRect(cardX, cardY, cardW, cardH, 16).fillAndStroke('#ffffff', '#cbd5e1');

      // =========================================================================
      // 1. HERO SECTION (Midnight Obsidian Studio Theme with Flyer Space)
      // =========================================================================
      const heroH = 295;
      doc.roundedRect(cardX + 1, cardY + 1, cardW - 2, heroH, 15).fill('#0f0b1e');

      // Top Masthead bar
      const isContestant = Boolean(regData?.stage_name || ticketType.toLowerCase().includes('contestant') || ticketType.toLowerCase().includes('rapper'));

      doc
        .fillColor(isContestant ? '#f97316' : '#a855f7')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('2DAWN', cardX + 24, cardY + 18, { continued: true })
        .fillColor('#94a3b8')
        .font('Helvetica')
        .fontSize(9)
        .text(isContestant ? '  |  OFFICIAL CONTESTANT PASS' : '  |  OFFICIAL EVENT PASS', { characterSpacing: 1 });

      // Verified Badge (top right)
      const badgeW = isContestant ? 120 : 104;
      doc.roundedRect(cardX + cardW - badgeW - 24, cardY + 14, badgeW, 20, 10).fill(isContestant ? '#7c2d12' : '#064e3b');
      doc
        .fillColor(isContestant ? '#fed7aa' : '#34d399')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text(isContestant ? 'RAPPER CONTESTANT' : 'VERIFIED PASS', cardX + cardW - badgeW - 24, cardY + 19, {
          width: badgeW,
          align: 'center',
          characterSpacing: 0.5,
        });

      // -------------------------------------------------------------------------
      // EVENT FLYER FRAME (Left side of Hero)
      // -------------------------------------------------------------------------
      const flyerX = cardX + 24;
      const flyerY = cardY + 44;
      const flyerW = 145;
      const flyerH = 198;

      // Frame background & border
      doc.roundedRect(flyerX - 2, flyerY - 2, flyerW + 4, flyerH + 4, 10).fillAndStroke('#1e1b4b', '#4338ca');

      if (flyerBuffer) {
        // Embed real event flyer image
        try {
          doc.image(flyerBuffer, flyerX, flyerY, {
            fit: [flyerW, flyerH],
            align: 'center',
            valign: 'center',
          });
        } catch (_) {
          // If buffer format issue, render stylized fallback
          renderFlyerPlaceholder(doc, flyerX, flyerY, flyerW, flyerH);
        }
      } else {
        // Stylized Pro Fallback Flyer Art
        renderFlyerPlaceholder(doc, flyerX, flyerY, flyerW, flyerH);
      }

      // -------------------------------------------------------------------------
      // EVENT DETAILS (Right side of Flyer)
      // -------------------------------------------------------------------------
      const eventX = flyerX + flyerW + 20;
      const eventW = cardX + cardW - eventX - 24;

      // Event Title
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(18)
        .text(eventTitle, eventX, flyerY + 4, {
          width: eventW,
          height: 48,
          lineGap: 2,
          ellipsis: true,
        });

      let dY = flyerY + 58;

      // Date & Time block
      doc
        .fillColor('#a855f7')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('DATE & TIME', eventX, dY, { characterSpacing: 0.8 });
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(startDate, eventX, dY + 12);
      doc
        .fillColor('#cbd5e1')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`${startTime} (Doors Open Early)`, eventX, dY + 26);

      dY += 46;

      // Venue block
      doc
        .fillColor('#a855f7')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('VENUE / LOCATION', eventX, dY, { characterSpacing: 0.8 });
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(venue, eventX, dY + 12, { width: eventW, ellipsis: true });
      doc
        .fillColor('#cbd5e1')
        .font('Helvetica')
        .fontSize(9.5)
        .text(state ? state.replace(/^, /, '') : 'Nigeria', eventX, dY + 26);

      dY += 46;

      // Tier & Price Badges row
      const pillW = 112;
      doc.roundedRect(eventX, dY + 4, pillW, 24, 6).fill('#2e1065');
      doc
        .fillColor('#d8b4fe')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(`${ticketType.toUpperCase()}  x  ${quantity}`, eventX, dY + 11, {
          width: pillW,
          align: 'center',
          ellipsis: true,
        });

      doc.roundedRect(eventX + pillW + 10, dY + 4, pillW, 24, 6).fill('#14532d');
      doc
        .fillColor('#86efac')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(amountStr, eventX + pillW + 10, dY + 11, {
          width: pillW,
          align: 'center',
        });

      // Bottom sub-strip of Hero
      doc.roundedRect(cardX + 24, cardY + heroH - 34, cardW - 48, 22, 6).fill('#181433');
      doc
        .fillColor('#94a3b8')
        .font('Helvetica')
        .fontSize(8)
        .text(
          'Official Admission Pass  -  Valid for admission at main gates and designated ticket areas.',
          cardX + 36,
          cardY + heroH - 28
        );

      // =========================================================================
      // 2. ATTENDEE & ORDER INFO (Clean Modern Trio Grid)
      // =========================================================================
      const midY = cardY + heroH + 18;
      const colW = (cardW - 48 - 20) / 3;

      const infoCards = isContestant
        ? [
            {
              label: 'STAGE NAME',
              val: regData?.stage_name || buyerName,
              sub: `Real: ${buyerName}`,
            },
            {
              label: 'REPPING / SIDE',
              val: `${regData?.rep_side || 'Local'} (${regData?.rapping_duration || 'Rapper'})`,
              sub: regData?.instagram ? `IG: ${regData.instagram}` : 'Verified Competitor',
            },
            {
              label: 'CONTESTANT PASS REF',
              val: reference || ticketCode,
              sub: 'Eko Cypher Battle Ring',
            },
          ]
        : [
            { label: 'TICKET HOLDER', val: buyerName, sub: `Admits ${quantity} ${quantity === 1 ? 'Person' : 'People'}` },
            { label: 'CONTACT INFO', val: buyerEmail, sub: buyerPhone !== 'Not provided' ? buyerPhone : 'Digital Ticket Holder' },
            { label: 'ORDER REFERENCE', val: reference || ticketCode, sub: 'Direct Split Verified' },
          ];

      infoCards.forEach((c, i) => {
        const bX = cardX + 24 + i * (colW + 10);
        doc.roundedRect(bX, midY, colW, 64, 8).fillAndStroke('#f8fafc', '#e2e8f0');

        doc
          .fillColor('#64748b')
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .text(c.label, bX + 12, midY + 10, { characterSpacing: 0.5 });

        doc
          .fillColor('#0f172a')
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .text(c.val, bX + 12, midY + 24, { width: colW - 24, ellipsis: true });

        doc
          .fillColor('#94a3b8')
          .font('Helvetica')
          .fontSize(8)
          .text(c.sub, bX + 12, midY + 44, { width: colW - 24, ellipsis: true });
      });

      // =========================================================================
      // 3. PERFORATED TICKET NOTCH & TEAR LINE
      // =========================================================================
      const notchY = midY + 82;
      doc.save();

      // Semicircular cutouts on ticket edges matching page canvas
      doc.circle(cardX, notchY, 12).fill('#f1f5f9');
      doc.circle(cardX + cardW, notchY, 12).fill('#f1f5f9');

      // Crisp dashed perforation
      doc
        .moveTo(cardX + 20, notchY)
        .lineTo(cardX + cardW - 20, notchY)
        .dash(4, { space: 4 })
        .strokeColor('#cbd5e1')
        .lineWidth(1.2)
        .stroke();
      doc.undash();
      doc.restore();

      // =========================================================================
      // 4. GATE ENTRANCE VERIFICATION STUB (Bottom)
      // =========================================================================
      const stubY = notchY + 18;
      const qrSize = 130;
      const qrX = cardX + 28;
      const qrY = stubY + 8;

      // Scannable QR Frame with subtle shadow border
      doc.roundedRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 10).fillAndStroke('#ffffff', '#e2e8f0');
      doc.image(qrPngBuffer, qrX, qrY, { width: qrSize, height: qrSize });

      // Stub Information
      const sX = qrX + qrSize + 28;
      const sW = cardX + cardW - sX - 24;

      doc
        .fillColor('#7c3aed')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('GATE ENTRY VERIFICATION PASS', sX, qrY + 2, { characterSpacing: 1 });

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(22)
        .text(ticketCode, sX, qrY + 18, { width: sW });

      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text(
          'Present this QR pass on your smartphone or printed on paper at the entrance. Each QR code is cryptographically unique and permits instant check-in.',
          sX,
          qrY + 48,
          { width: sW, lineGap: 2.5 }
        );

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(`ADMISSION: ${quantity} ${quantity === 1 ? 'Person' : 'People'}  -  ${ticketType}`, sX, qrY + 98);

      doc
        .fillColor('#94a3b8')
        .font('Helvetica')
        .fontSize(8.5)
        .text('twodawn.com.ng  -  Contact: hello@twodawn.com.ng', sX, qrY + 116);

      // =========================================================================
      // 5. SECURITY ACCENT STRIPE & FOOTER
      // =========================================================================
      const barY = cardY + cardH - 30;
      doc
        .fillColor('#94a3b8')
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text('SECURE DIGITAL TICKET PASS  -  DO NOT SHARE QR CODE PUBLICLY', cardX + 24, barY - 14, {
          characterSpacing: 0.8,
        });

      doc.save();
      doc.rect(cardX + 24, barY, cardW - 48, 4).fill('#e2e8f0');
      doc.restore();

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Renders a sleek, geometric fallback flyer artwork when no image is uploaded.
 */
function renderFlyerPlaceholder(doc, flyerX, flyerY, flyerW, flyerH) {
  doc.roundedRect(flyerX, flyerY, flyerW, flyerH, 8).fillAndStroke('#1e1238', '#4c1d95');
  doc.circle(flyerX + flyerW / 2, flyerY + 70, 26).fillAndStroke('#2e1065', '#7c3aed');

  doc
    .fillColor('#e9d5ff')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text('2D', flyerX + flyerW / 2 - 12, flyerY + 63);

  doc
    .fillColor('#c084fc')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('2DAWN EVENT PASS', flyerX, flyerY + 115, {
      width: flyerW,
      align: 'center',
      characterSpacing: 1,
    });

  doc
    .fillColor('#94a3b8')
    .font('Helvetica')
    .fontSize(8)
    .text('Official Admission Pass', flyerX, flyerY + 132, {
      width: flyerW,
      align: 'center',
    });
}

module.exports = {
  generateTicketPdfBuffer,
  resolveAmountNaira,
};
