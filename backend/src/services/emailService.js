// =============================================================
// EMAIL SERVICE
// Phase 5 — Notification System
// Uses Nodemailer for email dispatch
// =============================================================
const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter
const transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// Verify connection on startup
transporter.verify((error) => {
    if (error) {
        console.warn('⚠️  Email service not configured:', error.message);
    } else {
        console.log('✅ Email service ready');
    }
});

// ─────────────────────────────────────────────
// SEND EMAIL
// ─────────────────────────────────────────────
const sendEmail = async ({ to, subject, html, text }) => {
    try {
        const info = await transporter.sendMail({
            from:    `"Grand Horizon Hotel" <${process.env.SMTP_USER}>`,
            to,
            subject,
            html:    html || `<p>${text}</p>`,
            text:    text || '',
        });
        console.log(`📧 Email sent to ${to}: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error(`❌ Email failed to ${to}:`, error.message);
        return { success: false, error: error.message };
    }
};

// ─────────────────────────────────────────────
// EMAIL TEMPLATES
// ─────────────────────────────────────────────
const templates = {

    bookingConfirmed: ({ guestName, roomNumber, style, checkIn, checkOut, totalAmount, bookingId }) => ({
        subject: '✅ Booking Confirmed — Grand Horizon Hotel',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0f; color: #e8e8f0; padding: 40px; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="color: #c9a84c; font-size: 1.8rem;">✦ Grand Horizon Hotel</h1>
                </div>
                <h2 style="color: #2ecc71; margin-bottom: 16px;">Booking Confirmed!</h2>
                <p>Dear <strong>${guestName}</strong>,</p>
                <p>Your booking has been confirmed. Here are your details:</p>
                <div style="background: #13131a; border: 1px solid #2a2a38; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Booking ID</td><td style="color: #c9a84c;">${bookingId?.slice(0, 8)}...</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Room</td><td>${roomNumber} — ${style}</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Check-In</td><td>${new Date(checkIn).toDateString()}</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Check-Out</td><td>${new Date(checkOut).toDateString()}</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Total Amount</td><td style="color: #c9a84c; font-weight: bold;">$${parseFloat(totalAmount).toFixed(2)}</td></tr>
                    </table>
                </div>
                <p style="color: #7a7a9a; font-size: 0.85rem;">We look forward to welcoming you to Grand Horizon Hotel.</p>
                <hr style="border-color: #2a2a38; margin: 24px 0;" />
                <p style="color: #7a7a9a; font-size: 0.75rem; text-align: center;">Grand Horizon Hotel · 14 Ocean Drive, Dar es Salaam, Tanzania</p>
            </div>
        `,
    }),

    bookingCancelled: ({ guestName, roomNumber, bookingId }) => ({
        subject: '❌ Booking Cancelled — Grand Horizon Hotel',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0f; color: #e8e8f0; padding: 40px; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="color: #c9a84c;">✦ Grand Horizon Hotel</h1>
                </div>
                <h2 style="color: #e74c3c;">Booking Cancelled</h2>
                <p>Dear <strong>${guestName}</strong>,</p>
                <p>Your booking <strong>${bookingId?.slice(0, 8)}...</strong> for Room <strong>${roomNumber}</strong> has been cancelled.</p>
                <p style="color: #7a7a9a;">We hope to welcome you in the future. If you have any questions, please contact us.</p>
                <hr style="border-color: #2a2a38; margin: 24px 0;" />
                <p style="color: #7a7a9a; font-size: 0.75rem; text-align: center;">Grand Horizon Hotel · 14 Ocean Drive, Dar es Salaam, Tanzania</p>
            </div>
        `,
    }),

    checkIn: ({ guestName, roomNumber, keyBarcode, checkOut }) => ({
        subject: '🏨 Check-In Successful — Grand Horizon Hotel',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0f; color: #e8e8f0; padding: 40px; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="color: #c9a84c;">✦ Grand Horizon Hotel</h1>
                </div>
                <h2 style="color: #2ecc71;">Welcome, ${guestName}!</h2>
                <p>You have successfully checked in to <strong>Room ${roomNumber}</strong>.</p>
                <div style="background: #13131a; border: 1px solid #2a2a38; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                    <p style="color: #7a7a9a; margin-bottom: 8px;">Your Room Key Barcode</p>
                    <p style="color: #c9a84c; font-size: 1.4rem; font-weight: bold; letter-spacing: 0.1em;">${keyBarcode}</p>
                </div>
                <p style="color: #7a7a9a;">Check-out date: <strong>${new Date(checkOut).toDateString()}</strong></p>
                <p>Enjoy your stay! 🌟</p>
            </div>
        `,
    }),

    paymentReceived: ({ guestName, amount, method, invoiceId, paymentDate }) => ({
        subject: '💳 Payment Confirmed — Grand Horizon Hotel',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0f; color: #e8e8f0; padding: 40px; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="color: #c9a84c;">✦ Grand Horizon Hotel</h1>
                </div>
                <h2 style="color: #2ecc71;">Payment Received</h2>
                <p>Dear <strong>${guestName}</strong>,</p>
                <p>We have successfully received your payment.</p>
                <div style="background: #13131a; border: 1px solid #2a2a38; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Invoice ID</td><td>${invoiceId?.slice(0, 8)}...</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Amount</td><td style="color: #c9a84c; font-weight: bold;">$${parseFloat(amount).toFixed(2)}</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Method</td><td>${method}</td></tr>
                        <tr><td style="padding: 8px 0; color: #7a7a9a;">Date</td><td>${new Date(paymentDate).toDateString()}</td></tr>
                    </table>
                </div>
                <p>Thank you for staying with us. We hope to see you again!</p>
            </div>
        `,
    }),
};

module.exports = { sendEmail, templates };
