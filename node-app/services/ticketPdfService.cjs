const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

/**
 * Generates a single-page PDF ticket for the entire order with one QR code.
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
    errorCorrectionLevel: 'H',
    color: {
      dark: '#111827',
      light: '#ffffff',
    },
  });

  const eventTitle = String(event?.title || '2DAWN Event').trim();
  const startDate = event?.starts_at
    ? new Date(event.starts_at).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'TBD';
  const startTime = event?.starts_at
    ? new Date(event.starts_at).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'TBD';
  const venue = String(event?.venue || 'TBD').trim();
  const state = event?.state ? `, ${String(event.state).toUpperCase()}` : '';
  const buyerName = String(order.buyer_name || 'Guest').trim();
  const buyerEmail = String(order.buyer_email || 'Not provided').trim();
  const buyerPhone = String(order.buyer_phone || 'Not provided').trim();
  const ticketType = String(order.ticket_type || 'General Admission').trim();
  const quantity = Number(order.quantity || 1);
  const reference = String(order.paystack_reference || '').trim();
  const ticketCode = String(order.ticket_code || reference).trim();
  const amountNgn = ((Number(order.amount || 0)) / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `2DAWN Ticket - ${eventTitle} (${ticketCode})`,
          Author: '2DAWN (twodawn.com.ng)',
          Subject: `Event Ticket for ${eventTitle}`,
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width;
      const cardX = 40;
      const cardY = 40;
      const cardW = pageWidth - 80;
      const cardH = 740;

      // Outer card background & border
      doc.roundedRect(cardX, cardY, cardW, cardH, 16).fillAndStroke('#ffffff', '#e5e7eb');

      // Header Banner (Purple gradient style)
      doc.save();
      doc.roundedRect(cardX, cardY, cardW, 135, 16).clip();
      doc.rect(cardX, cardY, cardW, 135).fill('#7c3aed');
      doc.restore();

      // Brand & status badge
      doc
        .fillColor('#ede9fe')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('2DAWN • OFFICIAL EVENT PASS', cardX + 28, cardY + 24, { characterSpacing: 1.5 });

      doc
        .roundedRect(cardX + cardW - 138, cardY + 20, 110, 24, 12)
        .fill('#10b981');
      doc
        .fillColor('#064e3b')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('VERIFIED PASS', cardX + cardW - 138, cardY + 27, {
          width: 110,
          align: 'center',
          characterSpacing: 0.8,
        });

      // Event Title in banner
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(22)
        .text(eventTitle, cardX + 28, cardY + 52, {
          width: cardW - 56,
          lineGap: 2,
          ellipsis: true,
          height: 55,
        });

      doc
        .fillColor('#ddd6fe')
        .font('Helvetica')
        .fontSize(11)
        .text(`${startDate}  •  ${startTime}`, cardX + 28, cardY + 108);

      let cursorY = cardY + 160;

      // Two-column info boxes: Date/Time & Venue
      const colW = (cardW - 56 - 16) / 2;
      doc.roundedRect(cardX + 28, cursorY, colW, 74, 10).fill('#f9fafb');
      doc.roundedRect(cardX + 28 + colW + 16, cursorY, colW, 74, 10).fill('#f9fafb');

      doc
        .fillColor('#6b7280')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('DATE & TIME', cardX + 42, cursorY + 14, { characterSpacing: 0.8 });
      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(startDate, cardX + 42, cursorY + 30, { width: colW - 28 });
      doc
        .fillColor('#374151')
        .font('Helvetica')
        .fontSize(10)
        .text(startTime, cardX + 42, cursorY + 47);

      const rightColX = cardX + 28 + colW + 16;
      doc
        .fillColor('#6b7280')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('VENUE / LOCATION', rightColX + 14, cursorY + 14, { characterSpacing: 0.8 });
      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`${venue}${state}`, rightColX + 14, cursorY + 30, {
          width: colW - 28,
          height: 36,
          ellipsis: true,
        });

      cursorY += 90;

      // Ticket & Amount row
      doc.roundedRect(cardX + 28, cursorY, colW, 68, 10).fill('#f5f3ff');
      doc.roundedRect(rightColX, cursorY, colW, 68, 10).fill('#f5f3ff');

      doc
        .fillColor('#6d28d9')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('TICKET TIER & QUANTITY', cardX + 42, cursorY + 14, { characterSpacing: 0.8 });
      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(14)
        .text(`${ticketType}  ×  ${quantity}`, cardX + 42, cursorY + 33, { width: colW - 28 });

      doc
        .fillColor('#6d28d9')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('AMOUNT PAID', rightColX + 14, cursorY + 14, { characterSpacing: 0.8 });
      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(14)
        .text(Number(order.amount || 0) > 0 ? `NGN ${amountNgn}` : 'FREE PASS', rightColX + 14, cursorY + 33);

      cursorY += 84;

      // Attendee Details Box
      doc.roundedRect(cardX + 28, cursorY, cardW - 56, 86, 10).fill('#f9fafb');
      doc
        .fillColor('#6b7280')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('ATTENDEE / BUYER DETAILS', cardX + 42, cursorY + 14, { characterSpacing: 0.8 });

      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`Name: `, cardX + 42, cursorY + 32, { continued: true })
        .font('Helvetica')
        .text(buyerName);

      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`Email: `, cardX + 42, cursorY + 50, { continued: true })
        .font('Helvetica')
        .text(buyerEmail);

      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`Phone: `, rightColX + 14, cursorY + 32, { continued: true })
        .font('Helvetica')
        .text(buyerPhone);

      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`Order Ref: `, rightColX + 14, cursorY + 50, { continued: true })
        .font('Helvetica')
        .text(reference);

      cursorY += 108;

      // Perforated tear line
      doc
        .save()
        .moveTo(cardX + 20, cursorY)
        .lineTo(cardX + cardW - 20, cursorY)
        .dash(6, { space: 5 })
        .strokeColor('#d1d5db')
        .lineWidth(1.5)
        .stroke()
        .restore();

      cursorY += 22;

      // QR Code & Pass ID Stub
      const qrSize = 165;
      const qrX = cardX + 42;
      const qrY = cursorY + 8;

      doc
        .roundedRect(qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 12)
        .fillAndStroke('#ffffff', '#e5e7eb');
      doc.image(qrPngBuffer, qrX, qrY, { width: qrSize, height: qrSize });

      const stubTextX = qrX + qrSize + 32;
      const stubTextW = cardX + cardW - stubTextX - 28;

      doc
        .fillColor('#7c3aed')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('GATE ENTRY QR CODE', stubTextX, qrY + 6, { characterSpacing: 1 });

      doc
        .fillColor('#111827')
        .font('Helvetica-Bold')
        .fontSize(20)
        .text(ticketCode, stubTextX, qrY + 26, { width: stubTextW });

      doc
        .fillColor('#4b5563')
        .font('Helvetica')
        .fontSize(10.5)
        .text(
          'Present this PDF ticket (digital or printed) at the event entrance. Our scanner will verify the QR code above for instant check-in.',
          stubTextX,
          qrY + 58,
          { width: stubTextW, lineGap: 3 }
        );

      doc
        .fillColor('#6b7280')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(`Admits: ${quantity} ${quantity === 1 ? 'Person' : 'People'} (${ticketType})`, stubTextX, qrY + 124);

      doc
        .fillColor('#9ca3af')
        .font('Helvetica')
        .fontSize(9)
        .text('twodawn.com.ng  •  support: info@twodawn.com.ng', stubTextX, qrY + 144);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateTicketPdfBuffer,
};
