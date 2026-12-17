// Emails for "Forgot password": the one-time code, and the notice sent once
// the password has actually changed (so an owner who didn't ask can react).

const BRAND = '#FF6A00';

function shell(title, bodyHtml) {
  return `<!doctype html>
<html><body style="margin:0;background:#FFF8F0;font-family:Arial,Helvetica,sans-serif;color:#1F2A44">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden">
        <tr><td style="height:6px;background:linear-gradient(90deg,#FF6B6B,#FF9F68,#FFD93D,#4ECDC4,#6C63FF)"></td></tr>
        <tr><td style="padding:28px 28px 8px">
          <div style="font-size:14px;font-weight:bold;color:${BRAND}">Happy Little Leaders</div>
          <h1 style="margin:8px 0 0;font-size:22px">${title}</h1>
        </td></tr>
        <tr><td style="padding:8px 28px 28px;font-size:15px;line-height:1.55">${bodyHtml}</td></tr>
      </table>
      <p style="font-size:12px;color:#8a8f9c;margin:16px 0 0">Happy Little Leaders preschool, Hyderabad</p>
    </td></tr>
  </table>
</body></html>`;
}

function codeEmail({ name, code, minutes }) {
  const hello = name ? `Hi ${escapeHtml(name.split(' ')[0])},` : 'Hi,';
  return {
    subject: `${code} is your Happy Little Leaders password reset code`,
    text:
      `${hello}\n\nYour code to reset your password is: ${code}\n\n` +
      `It works for ${minutes} minutes. If you didn't ask to reset your password, you can ignore this email: ` +
      'your password stays the same.\n\nHappy Little Leaders',
    html: shell(
      'Reset your password',
      `<p>${hello}</p>
       <p>Enter this code on the website to choose a new password:</p>
       <div style="margin:18px 0;padding:16px;border-radius:12px;background:#FFF3E6;text-align:center;font-size:32px;font-weight:bold;letter-spacing:10px;color:#1F2A44">${code}</div>
       <p>It works for <b>${minutes} minutes</b>.</p>
       <p style="color:#5b6270">If you didn't ask to reset your password, you can ignore this email. Your password stays the same.</p>`
    ),
  };
}

function changedEmail({ name }) {
  const hello = name ? `Hi ${escapeHtml(name.split(' ')[0])},` : 'Hi,';
  return {
    subject: 'Your Happy Little Leaders password was changed',
    text:
      `${hello}\n\nThe password for your Happy Little Leaders account was just changed, and you were signed out on other devices.\n\n` +
      "If this wasn't you, please call the school office straight away.\n\nHappy Little Leaders",
    html: shell(
      'Your password was changed',
      `<p>${hello}</p>
       <p>The password for your Happy Little Leaders account was just changed, and you were signed out on your other devices.</p>
       <p style="color:#5b6270">If this wasn't you, please call the school office straight away.</p>`
    ),
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

module.exports = { codeEmail, changedEmail };
