// Request validation. Every route states exactly which fields it accepts;
// anything else is dropped, and objects where a string is expected (the usual
// NoSQL-injection trick, e.g. {"email": {"$ne": null}}) are rejected.
const { z } = require('zod');

const text = (max, label = 'This field') =>
  z.string({ error: `${label} is required` }).trim().max(max, `${label} is too long (max ${max} characters)`);
const required = (max, label) => text(max, label).min(1, `${label} is required`);
const optional = (max, label) => text(max, label).optional().or(z.literal('').transform(() => undefined));

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
const email = z.string({ error: 'Email is required' }).trim().toLowerCase().max(254).email('Enter a valid email address');
const phone = z.string({ error: 'Phone number is required' }).trim().regex(/^\+?[0-9][0-9\s()-]{6,18}$/, 'Enter a valid phone number');
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-01-31');
const password = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .refine((p) => /[a-z]/i.test(p) && /\d/.test(p), 'Password needs at least one letter and one number');

const resetCode = z.string({ error: 'Enter the 6-digit code' }).trim().regex(/^\d{6}$/, 'The code is 6 digits');
// A slot on the visit booker: 09:00 to 17:59, on the hour or half hour
const slotTime = z.string().regex(/^(0[89]|1[0-7]):[03]0$/, 'Pick a time slot');

const schemas = {
  register: z.object({
    name: required(80, 'Name'),
    email,
    password,
    childName: optional(80, "Child's name"),
    phone: phone.optional().or(z.literal('').transform(() => undefined)),
  }),
  login: z.object({ email, password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(128) }),
  changePassword: z.object({ currentPassword: z.string().min(1).max(128), newPassword: password }),
  // Forgot password: request a code by email, check it, then set a new password with it
  forgotPassword: z.object({ email }),
  verifyResetCode: z.object({ email, code: resetCode }),
  resetPassword: z.object({ email, code: resetCode, newPassword: password }),
  // Admissions document checklist, saved to the parent's account
  docChecklist: z.object({ items: z.array(z.string().trim().min(1).max(40)).max(20) }),
  createUser: z.object({
    name: required(80, 'Name'),
    email,
    password,
    role: z.enum(['parent', 'teacher', 'admin']),
    childName: optional(80, "Child's name"),
    classroom: optional(40, 'Classroom'),
    phone: phone.optional().or(z.literal('').transform(() => undefined)),
  }),
  role: z.object({ role: z.enum(['parent', 'teacher', 'admin']) }),
  id: z.object({ id: objectId }),
  inquiry: z.object({
    name: required(80, 'Name'),
    phone,
    email: email.optional().or(z.literal('').transform(() => undefined)),
    message: optional(1000, 'Message'),
    childName: optional(80, "Child's name"),
    childAge: z.union([z.string(), z.number()]).transform(String).pipe(z.string().trim().max(10)).optional(),
    program: optional(40, 'Programme'),
    campus: optional(40, 'Campus'),
    intent: z.enum(['enquiry', 'visit']).optional(),
    source: z.enum(['contact', 'admissions']).optional(),
    website: z.string().max(200).optional(), // honeypot: hidden from people, so only bots fill it
  }),
  visit: z.object({
    name: required(80, 'Name'),
    phone,
    preferredDate: required(40, 'Preferred date'),
    preferredTime: optional(20, 'Time'),
    branch: z.enum(['Chintalkunta', 'Vanasthalipuram'], { error: 'Choose a campus' }),
    childName: optional(80, "Child's name"),
    notes: optional(500, 'Notes'),
    // Set by the slot booker; the database allows one visit per campus, date and slot
    slotTime: slotTime.optional(),
    website: z.string().max(200).optional(),
  }).refine((v) => !v.slotTime || /^\d{4}-\d{2}-\d{2}$/.test(v.preferredDate), {
    message: 'Date must look like 2026-01-31', path: ['preferredDate'],
  }),
  visitSlotsQuery: z.object({ branch: z.enum(['Chintalkunta', 'Vanasthalipuram']).optional() }),
  newsletter: z.object({ email }),
  announcement: z.object({
    title: required(120, 'Title'),
    body: required(2000, 'Message'),
    audience: z.enum(['all', 'parents', 'teachers']).default('all'),
  }),
  attendance: z.object({
    studentId: objectId,
    date: day,
    status: z.enum(['present', 'absent', 'late']).default('present'),
    classroom: optional(40, 'Classroom'),
    note: optional(300, 'Note'),
  }),
  attendanceQuery: z.object({ studentId: objectId.optional(), classroom: text(40).optional() }),
  activityQuery: z.object({
    teacherId: objectId.optional(),
    days: z.coerce.number().int().min(1).max(365).default(30),
  }),
  report: z.object({
    studentId: objectId,
    term: required(40, 'Term'),
    summary: optional(2000, 'Summary'),
    skills: z.record(z.string().regex(/^[a-z]{2,20}$/i), z.number().min(0).max(5)).optional(),
  }),
  reportQuery: z.object({ studentId: objectId.optional() }),

  // Daily diary: one entry per classroom per day
  diary: z.object({
    date: day,
    classroom: optional(40, 'Classroom'), // admins only; a teacher always writes for their own class
    sections: z
      .object(Object.fromEntries(['theme', 'story', 'music', 'art', 'outdoor', 'snack', 'note'].map((k) => [k, optional(600, 'This section')])))
      .default({}),
    photos: z.array(objectId).max(6, 'Up to 6 photos a day').default([]),
  }),
  diaryQuery: z.object({
    classroom: text(40).optional(),
    days: z.coerce.number().int().min(1).max(120).default(30),
  }),

  // Photos: the image itself is the request body; these come in the query string
  photoUpload: z.object({
    kind: z.enum(['gallery', 'diary']),
    category: optional(40, 'Album'),
    label: optional(120, 'Caption'),
    classroom: optional(40, 'Classroom'),
    width: z.coerce.number().int().min(1).max(20000).optional(),
    height: z.coerce.number().int().min(1).max(20000).optional(),
  }),
  photoEdit: z.object({
    category: optional(40, 'Album'),
    label: optional(120, 'Caption'),
  }),

  event: z.object({
    title: required(120, 'Title'),
    date: day,
    endDate: day.optional().or(z.literal('').transform(() => undefined)),
    kind: z.enum(['holiday', 'meeting', 'celebration', 'event']).default('event'),
    branch: z.enum(['Both', 'Chintalkunta', 'Vanasthalipuram']).default('Both'),
    notes: optional(500, 'Notes'),
  }).refine((e) => !e.endDate || e.endDate >= e.date, { message: 'The last day must be on or after the first day', path: ['endDate'] }),

  fee: z.object({
    parentId: objectId,
    title: required(80, 'What the fee is for'),
    amount: z.coerce.number({ error: 'Amount is required' }).int('Use whole rupees').min(0).max(10000000),
    dueDate: day,
    note: optional(200, 'Note'),
  }),
  feeEdit: z.object({
    title: optional(80, 'What the fee is for'),
    amount: z.coerce.number().int('Use whole rupees').min(0).max(10000000).optional(),
    dueDate: day.optional(),
    // A date marks it paid; null marks it unpaid again
    paidOn: day.nullable().optional(),
    note: optional(200, 'Note'),
  }),
  feeQuery: z.object({ parentId: objectId.optional() }),

  testimonial: z.object({
    displayName: required(40, 'Your name as shown'),
    text: required(400, 'Your review').refine((t) => t.length >= 20, 'Please write a little more (at least 20 characters)'),
    rating: z.coerce.number().int().min(1).max(5),
  }),
  testimonialStatus: z.object({ status: z.enum(['pending', 'approved', 'hidden']) }),
};

/** validate(schemas.login) or validate(schemas.id, 'params'): parsed data lands in req.valid[source]. */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      return res.status(400).json({ message: issue.message, field: issue.path.join('.') || undefined });
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
  };
}

/** Express 4 does not catch rejected promises; this passes them to the error handler. */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { schemas, validate, wrap };
