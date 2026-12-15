// Outgoing email over SMTP (for Gmail: smtp.gmail.com, port 465, and an app
// password). Without SMTP settings nothing is sent and mailReady() is false.
const nodemailer = require('nodemailer');
const config = require('../config');

let transport = null;
const sent = []; // in tests, messages land here instead of going out

function mailReady() {
  return config.isTest || Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

function getTransport() {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  }
  return transport;
}

async function sendMail({ to, subject, text, html }) {
  if (config.isTest) {
    sent.push({ to, subject, text, html });
    return;
  }
  if (!mailReady()) {
    const err = new Error('Email is not set up on the server yet (SMTP settings are missing)');
    err.status = 503;
    throw err;
  }
  await getTransport().sendMail({ from: config.smtp.from || config.smtp.user, to, subject, text, html });
}

module.exports = { mailReady, sendMail, sent };
