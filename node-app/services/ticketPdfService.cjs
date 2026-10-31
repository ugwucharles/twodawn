const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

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
 * Generates a clean, single-page, universally compatible PDF ticket pass.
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
  const reference = String(order.paystack_reference || '').trim();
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
        margin: 36,
        autoFirstPage: true,
        info: {
          Title: `2DAWN Ticket - ${eventTitle} (${ticketCode})`,
          Author: '2DAWN (twodawn.com.ng)',
          Subject: 'Official Event Ticket',
        },
      });

      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const cardX = 36;
      const cardY = 36;
      const cardW = 523;
      const cardH = 590;

      // Outer card border & background
      doc.roundedRect(cardX, cardY, cardW, cardH, 12).fillAndStroke('#ffffff', '#e2e8f0');

      // Top banner
      doc.roundedRect(cardX + 1, cardY + 1, cardW - 2, 105, 11).fill('#581c87');

      // Brand
      doc
        .fillColor('#e9d5ff')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('2DAWN  |  OFFICIAL EVENT PASS', cardX + 24, cardY + 20, { characterSpacing: 1 });

      // Verified Badge
      doc.roundedRect(cardX + cardW - 130, cardY + 16, 106, 22, 11).fill('#10b981');
      doc
        .fillColor('#064e3b')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('VERIFIED PASS', cardX + cardW - 130, cardY + 22, {
          width: 106,
          align: 'center',
          characterSpacing: 0.5,
        });

      // Event title
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(19)
        .text(eventTitle, cardX + 24, cardY + 44, {
          width: cardW - 48,
          height: 42,
          lineGap: 2,
          ellipsis: true,
        });

      // Date / Time in header
      doc
        .fillColor('#d8b4fe')
        .font('Helvetica')
        .fontSize(10.5)
        .text(`${startDate}  -  ${startTime}`, cardX + 24, cardY + 86);

      let cursorY = cardY + 122;
      const colW = (cardW - 48 - 14) / 2;

      // Date & Time Box
      doc.roundedRect(cardX + 24, cursorY, colW, 64, 8).fillAndStroke('#f8fafc', '#f1f5f9');
      doc
        .fillColor('#64748b')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('DATE & TIME', cardX + 36, cursorY + 12, { characterSpacing: 0.5 });
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(startDate, cardX + 36, cursorY + 27, { width: colW - 24 });
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text(startTime, cardX + 36, cursorY + 43);

      // Venue Box
      const rightColX = cardX + 24 + colW + 14;
      doc.roundedRect(rightColX, cursorY, colW, 64, 8).fillAndStroke('#f8fafc', '#f1f5f9');
      doc
        .fillColor('#64748b')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('VENUE / LOCATION', rightColX + 12, cursorY + 12, { characterSpacing: 0.5 });
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(`${venue}${state}`, rightColX + 12, cursorY + 27, {
          width: colW - 24,
          height: 32,
          ellipsis: true,
        });

      cursorY += 76;

      // Ticket Tier & Amount Row
      doc.roundedRect(cardX + 24, cursorY, colW, 58, 8).fillAndStroke('#faf5ff', '#f3e8ff');
      doc.roundedRect(rightColX, cursorY, colW, 58, 8).fillAndStroke('#faf5ff', '#f3e8ff');

      doc
        .fillColor('#7c3aed')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('TICKET TIER & QUANTITY', cardX + 36, cursorY + 12, { characterSpacing: 0.5 });
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(13)
        .text(`${ticketType}  x  ${quantity}`, cardX + 36, cursorY + 28, { width: colW - 24 });

      doc
        .fillColor('#7c3aed')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('AMOUNT PAID', rightColX + 12, cursorY + 12, { characterSpacing: 0.5 });
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(13)
        .text(amountStr, rightColX + 12, cursorY + 28);

      cursorY += 70;

      // Attendee Details
      doc.roundedRect(cardX + 24, cursorY, cardW - 48, 70, 8).fillAndStroke('#f8fafc', '#f1f5f9');
      doc
        .fillColor('#64748b')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('ATTENDEE & ORDER DETAILS', cardX + 36, cursorY + 12, { characterSpacing: 0.5 });

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('Name: ', cardX + 36, cursorY + 28, { continued: true })
        .font('Helvetica')
        .text(buyerName);

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('Email: ', cardX + 36, cursorY + 46, { continued: true })
        .font('Helvetica')
        .text(buyerEmail);

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('Phone: ', rightColX + 12, cursorY + 28, { continued: true })
        .font('Helvetica')
        .text(buyerPhone);

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('Order Ref: ', rightColX + 12, cursorY + 46, { continued: true })
        .font('Helvetica')
        .text(reference);

      cursorY += 84;

      // Tear line (resetting dash explicitly with undash)
      doc.save();
      doc
        .moveTo(cardX + 16, cursorY)
        .lineTo(cardX + cardW - 16, cursorY)
        .dash(4, { space: 4 })
        .strokeColor('#cbd5e1')
        .lineWidth(1.2)
        .stroke();
      doc.undash();
      doc.restore();

      cursorY += 16;

      // QR Code box
      const qrSize = 135;
      const qrX = cardX + 32;
      const qrY = cursorY + 4;

      doc.roundedRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 8).fillAndStroke('#ffffff', '#e2e8f0');
      doc.image(qrPngBuffer, qrX, qrY, { width: qrSize, height: qrSize });

      const stubX = qrX + qrSize + 26;
      const stubW = cardX + cardW - stubX - 24;

      doc
        .fillColor('#7c3aed')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('GATE ENTRY QR CODE', stubX, qrY + 4, { characterSpacing: 0.8 });

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(17)
        .text(ticketCode, stubX, qrY + 20, { width: stubW });

      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text(
          'Present this PDF pass (on your phone screen or printed out) at the event entrance for fast scanning and immediate entry.',
          stubX,
          qrY + 48,
          { width: stubW, lineGap: 2.5 }
        );

      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(`Admits: ${quantity} ${quantity === 1 ? 'Person' : 'People'} (${ticketType})`, stubX, qrY + 104);

      doc
        .fillColor('#94a3b8')
        .font('Helvetica')
        .fontSize(8.5)
        .text('twodawn.com.ng  -  support: hello@twodawn.com.ng', stubX, qrY + 124);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateTicketPdfBuffer,
  resolveAmountNaira,
};
