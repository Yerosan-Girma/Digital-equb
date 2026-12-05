const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const { pool } = require('../config/db');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Configure Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 10000, // 10 seconds
  greetingTimeout: 10000, // 10 seconds
  socketTimeout: 15000, // 15 seconds
});

/**
 * @route   POST /api/contact
 * @desc    Submit a contact inquiry
 * @access  Public
 */
router.post('/', async (req, res, next) => {
  const { name, email, message } = req.body;

  // Basic validation
  if (!email || !message) {
    return res.status(400).json({ 
      success: false, 
      message: 'Please provide both an email and a message.' 
    });
  }

  try {
    // 1. Store in Database
    const [result] = await pool.execute(
      'INSERT INTO contact_messages (name, email, message, created_at) VALUES (?, ?, ?, NOW())',
      [name || 'Anonymous', email, message]
    );

    const safeName = escapeHtml(name || 'Anonymous');
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');

    // 2. Dispatch email asynchronously so HTTP response does not block on SMTP latency
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.ADMIN_EMAIL) {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: process.env.ADMIN_EMAIL,
        replyTo: email,
        subject: `New Contact Inquiry from ${name || 'Anonymous'}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #1E3A8A;">New Contact Message</h2>
            <p><strong>Name:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <hr />
            <p><strong>Message:</strong></p>
            <p style="background: #f9f9f9; padding: 15px; border-left: 4px solid #1E3A8A;">${safeMessage}</p>
          </div>
        `,
      };

      setImmediate(() => {
        transporter.sendMail(mailOptions).catch((emailError) => {
          console.error('Contact notification email failed:', emailError.message);
        });
      });
    }

    res.status(201).json({
      success: true,
      message: 'Your message has been received! We will contact you soon.',
      id: result.insertId
    });
  } catch (error) {
    // Check if table exists (in case user hasn't run the migration yet)
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.error('Contact messages table missing. Falling back to success response (simulation).');
      return res.status(201).json({
        success: true,
        message: 'Inquiry received (storage simulated).',
        note: 'Contact messages table not found. Please run migration_v3.sql.'
      });
    }
    next(error);
  }
});

module.exports = router;
