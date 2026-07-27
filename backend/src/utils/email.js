'use strict';

const nodemailer = require('nodemailer');
const config = require('../config');

/**
 * Email service using Gmail SMTP via nodemailer.
 *
 * Auth uses an "App Password" (16-char code) issued at
 * https://myaccount.google.com/apppasswords. Regular Google account passwords
 * are not accepted by SMTP; 2-Step Verification must be enabled.
 */

let cachedTransporter = null;

function isEmailConfigured() {
  return Boolean(
    config.GMAIL_USER &&
      config.GMAIL_APP_PASSWORD &&
      config.GMAIL_USER !== 'your-email@gmail.com' &&
      config.GMAIL_APP_PASSWORD !== 'your-16-char-app-password'
  );
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  if (!isEmailConfigured()) return null;

  cachedTransporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // SSL
    auth: {
      user: config.GMAIL_USER,
      // App passwords are shown with spaces every 4 chars in the Google UI;
      // Gmail's SMTP server accepts them either with or without spaces.
      pass: config.GMAIL_APP_PASSWORD.replace(/\s+/g, ''),
    },
  });

  return cachedTransporter;
}

/**
 * Send an email via Gmail SMTP. Returns true on success, false otherwise.
 * Never throws — callers use fire-and-forget semantics for notifications.
 */
async function sendEmail({ toEmail, toName, subject, htmlContent }) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('[email] Gmail SMTP not configured — skipping send:', subject);
    return false;
  }

  try {
    const info = await transporter.sendMail({
      from: `"${config.EMAIL_FROM_NAME}" <${config.GMAIL_USER}>`,
      to: toName ? `"${toName}" <${toEmail}>` : toEmail,
      subject,
      html: htmlContent,
    });
    console.log(`[email] sent to ${toEmail}: ${subject} (id=${info.messageId})`);
    return true;
  } catch (err) {
    console.error(`[email] failed to send to ${toEmail}:`, err.message || err);
    return false;
  }
}

function titleCase(str) {
  return String(str || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function sendNewReportNotification({ adminEmail, reporterName, crimeType, location, incidentDate }) {
  const subject = `New Crime Report Submitted - ${titleCase(crimeType)}`;
  const htmlContent = `
    <html><body>
      <h2>New Crime Report Submitted</h2>
      <p>A new crime report has been submitted with the following details:</p>
      <ul>
        <li><strong>Reporter:</strong> ${reporterName}</li>
        <li><strong>Crime Type:</strong> ${titleCase(crimeType)}</li>
        <li><strong>Location:</strong> ${location}</li>
        <li><strong>Incident Date:</strong> ${incidentDate}</li>
      </ul>
      <p>Please log in to the admin dashboard to review this report.</p>
    </body></html>`;
  return sendEmail({ toEmail: adminEmail, toName: 'Admin', subject, htmlContent });
}

async function sendStatusUpdateNotification({ reporterEmail, reporterName, reportId, newStatus, adminNotes }) {
  const subject = `Report Status Update - ${titleCase(newStatus)}`;
  const notesHtml = adminNotes ? `<p><strong>Admin Notes:</strong> ${adminNotes}</p>` : '';
  const htmlContent = `
    <html><body>
      <h2>Report Status Updated</h2>
      <p>Dear ${reporterName},</p>
      <p>Your crime report (ID: ${reportId}) status has been updated to:
        <strong>${titleCase(newStatus)}</strong></p>
      ${notesHtml}
      <p>You can view the full details in your dashboard.</p>
    </body></html>`;
  return sendEmail({ toEmail: reporterEmail, toName: reporterName, subject, htmlContent });
}

async function sendWelcomeEmail({ userEmail, userName }) {
  const subject = 'Welcome to the Crime Reporting System';
  const htmlContent = `
    <html><body>
      <h2>Welcome, ${userName}!</h2>
      <p>Your account has been successfully created.</p>
      <p>You can now submit crime reports and track their status through your dashboard.</p>
      <p>If you have any questions, please contact the administration.</p>
    </body></html>`;
  return sendEmail({ toEmail: userEmail, toName: userName, subject, htmlContent });
}

async function sendResolutionNotification({ reporterEmail, reporterName, reportId }) {
  const subject = 'Your Crime Report Has Been Resolved';
  const htmlContent = `
    <html><body>
      <h2>Report Resolved</h2>
      <p>Dear ${reporterName},</p>
      <p>Your crime report (ID: ${reportId}) has been resolved.</p>
      <p>You can view the judgment report and lessons learned in your dashboard.</p>
      <p><a href="${config.FRONTEND_URL}/reports/${reportId}">View Report</a></p>
    </body></html>`;
  return sendEmail({ toEmail: reporterEmail, toName: reporterName, subject, htmlContent });
}

module.exports = {
  sendEmail,
  sendNewReportNotification,
  sendStatusUpdateNotification,
  sendWelcomeEmail,
  sendResolutionNotification,
};
