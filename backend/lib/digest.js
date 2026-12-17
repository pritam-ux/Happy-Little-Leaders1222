// The principal's weekly summary: what each teacher did, how admissions are
// going, fees outstanding and what is coming up. Built from the database,
// emailed on Monday mornings (see startDigestSchedule) or on demand.
const mongoose = require('mongoose');
const config = require('../config');
const { sendMail, mailReady } = require('./mailer');

const DAY = 24 * 60 * 60 * 1000;
const ymd = (d) => new Date(d).toISOString().slice(0, 10);
const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function buildDigest(now = new Date()) {
  const M = (name) => mongoose.model(name);
  const since = new Date(now.getTime() - 7 * DAY);
  const today = ymd(now);
  const nextWeek = ymd(now.getTime() + 7 * DAY);
  const twoWeeks = ymd(now.getTime() + 14 * DAY);
  const gte = (v) => mongoose.trusted({ $gte: v });

  const [teachers, activity, enquiries, visits, fees, pendingReviews, events, attendance] = await Promise.all([
    M('User').find({ role: 'teacher' }).sort({ name: 1 }),
    M('Activity').find({ createdAt: gte(since) }).lean(),
    M('Inquiry').countDocuments({ createdAt: gte(since) }),
    M('Visit').find({ preferredDate: gte(today) }).lean(),
    M('Fee').find().lean(),
    M('Testimonial').countDocuments({ status: 'pending' }),
    M('Event').find({ date: gte(today) }).sort({ date: 1 }).lean(),
    M('Attendance').find({ date: gte(ymd(since)) }).lean(),
  ]);

  const perTeacher = teachers.map((t) => {
    const mine = activity.filter((a) => String(a.actor) === String(t._id));
    const count = (action) => mine.filter((a) => a.action === action).length;
    const days = new Set(mine.map((a) => ymd(a.createdAt)));
    return {
      name: t.name,
      classroom: t.classroom || '—',
      logins: count('login'),
      attendance: count('attendance'),
      // Days written, not saves: editing a day again is logged too
      diary: new Set(mine.filter((a) => a.action === 'diary').map((a) => (a.detail || '').slice(-10))).size,
      reports: count('report'),
      announcements: count('announcement'),
      activeDays: days.size,
    };
  });

  const overdue = fees.filter((f) => !f.paidOn && f.dueDate < today);
  const collected = fees.filter((f) => f.paidOn && f.paidOn >= ymd(since));
  const present = attendance.filter((a) => a.status !== 'absent').length;

  return {
    from: ymd(since),
    to: today,
    teachers: perTeacher,
    quiet: perTeacher.filter((t) => t.activeDays === 0).map((t) => t.name),
    attendance: { marked: attendance.length, pct: attendance.length ? Math.round((present / attendance.length) * 100) : null },
    admissions: {
      newEnquiries: enquiries,
      visitsThisWeek: visits.filter((v) => v.preferredDate <= nextWeek).length,
    },
    fees: {
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, f) => s + f.amount, 0),
      collectedAmount: collected.reduce((s, f) => s + f.amount, 0),
    },
    pendingReviews,
    upcoming: events.filter((e) => e.date <= twoWeeks).map((e) => ({ title: e.title, date: e.date, kind: e.kind })),
  };
}

function renderDigest(d) {
  const subject = `Happy Little Leaders: your week, ${d.from} to ${d.to}`;
  const lines = [
    `Your week at Happy Little Leaders (${d.from} to ${d.to})`,
    '',
    'Teachers',
    ...d.teachers.map((t) =>
      `- ${t.name} (${t.classroom}): active ${t.activeDays} of 7 days, ${t.attendance} attendance marks, ${t.diary} diary days, ${t.reports} reports, ${t.announcements} announcements`),
    ...(d.quiet.length ? ['', `No activity this week: ${d.quiet.join(', ')}`] : []),
    '',
    `Attendance: ${d.attendance.marked} marks${d.attendance.pct === null ? '' : `, ${d.attendance.pct}% present or late`}`,
    `Admissions: ${d.admissions.newEnquiries} new enquiries, ${d.admissions.visitsThisWeek} campus visits in the coming week`,
    `Fees: ${rupees(d.fees.collectedAmount)} received this week; ${d.fees.overdueCount} overdue (${rupees(d.fees.overdueAmount)})`,
    `Reviews waiting for approval: ${d.pendingReviews}`,
    '',
    'Coming up',
    ...(d.upcoming.length ? d.upcoming.map((e) => `- ${e.date}: ${e.title}`) : ['- Nothing on the calendar in the next two weeks']),
  ];

  const cell = 'padding:6px 10px;border-bottom:1px solid #eee;text-align:left;font-size:14px';
  const html = `<div style="font-family:Arial,sans-serif;color:#0F2D4A;max-width:640px">
<h2 style="margin:0 0 4px">Your week at Happy Little Leaders</h2>
<p style="margin:0 0 16px;color:#666">${esc(d.from)} to ${esc(d.to)}</p>
<h3 style="margin:16px 0 6px">Teachers</h3>
<table style="border-collapse:collapse;width:100%"><tr>
${['Teacher', 'Class', 'Active days', 'Attendance', 'Diary', 'Reports', 'News'].map((h) => `<th style="${cell}">${h}</th>`).join('')}</tr>
${d.teachers.map((t) => `<tr${t.activeDays === 0 ? ' style="background:#FFF4E5"' : ''}>${[t.name, t.classroom, `${t.activeDays} / 7`, t.attendance, t.diary, t.reports, t.announcements].map((v) => `<td style="${cell}">${esc(v)}</td>`).join('')}</tr>`).join('')}
</table>
${d.quiet.length ? `<p style="color:#B45309">No activity this week: ${esc(d.quiet.join(', '))}</p>` : ''}
<h3 style="margin:16px 0 6px">The school</h3>
<ul style="padding-left:18px;font-size:14px;line-height:1.6">
<li>Attendance: ${d.attendance.marked} marks${d.attendance.pct === null ? '' : `, ${d.attendance.pct}% present or late`}</li>
<li>Admissions: ${d.admissions.newEnquiries} new enquiries, ${d.admissions.visitsThisWeek} campus visits in the coming week</li>
<li>Fees: ${rupees(d.fees.collectedAmount)} received this week; ${d.fees.overdueCount} overdue (${rupees(d.fees.overdueAmount)})</li>
<li>Reviews waiting for approval: ${d.pendingReviews}</li>
</ul>
<h3 style="margin:16px 0 6px">Coming up</h3>
<ul style="padding-left:18px;font-size:14px;line-height:1.6">
${d.upcoming.length ? d.upcoming.map((e) => `<li>${esc(e.date)}: ${esc(e.title)}</li>`).join('') : '<li>Nothing on the calendar in the next two weeks</li>'}
</ul></div>`;

  return { subject, text: lines.join('\n'), html };
}

/** Who gets the summary: DIGEST_TO if set, otherwise every admin account. */
async function digestRecipients() {
  if (config.digestTo.length) return config.digestTo;
  const admins = await mongoose.model('User').find({ role: 'admin' }).select('email');
  return admins.map((a) => a.email);
}

async function sendDigest(now = new Date()) {
  const to = await digestRecipients();
  if (!to.length) throw new Error('No one to send the summary to');
  const message = renderDigest(await buildDigest(now));
  await sendMail({ to, ...message });
  return { to, subject: message.subject };
}

// Monday from 8 am India time, once a week. Checked every 30 minutes; a
// database record of the week sent stops a second copy after a restart.
function weekKey(now) {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const monday = new Date(ist);
  monday.setUTCDate(ist.getUTCDate() - ((ist.getUTCDay() + 6) % 7));
  return { key: ymd(monday), isMondayMorning: ist.getUTCDay() === 1 && ist.getUTCHours() >= 8 };
}

async function maybeSendWeekly(now = new Date()) {
  const { key, isMondayMorning } = weekKey(now);
  if (!isMondayMorning) return false;
  const log = mongoose.connection.collection('digestlog');
  // Claim the week first, so two server instances cannot both send
  const claimed = await log.updateOne({ _id: key }, { $setOnInsert: { claimedAt: now } }, { upsert: true });
  if (!claimed.upsertedCount) return false;
  try {
    await sendDigest(now);
    return true;
  } catch (err) {
    await log.deleteOne({ _id: key }); // try again at the next check
    throw err;
  }
}

function startDigestSchedule() {
  if (!mailReady() || !config.digestWeekly) return null;
  const tick = () => maybeSendWeekly().catch((err) => console.error('Weekly summary not sent:', err.message));
  const timer = setInterval(tick, 30 * 60 * 1000);
  timer.unref();
  tick();
  console.log('Weekly summary email: on (Mondays from 8 am IST).');
  return timer;
}

module.exports = { buildDigest, renderDigest, sendDigest, digestRecipients, maybeSendWeekly, startDigestSchedule, weekKey };
