// Field-level encryption for personal details (phone numbers, children's
// names, messages). AES-256-GCM: each value gets its own random nonce and an
// authentication tag, so a copied or tampered value fails to decrypt.
// Stored form:  enc:v1:<base64(nonce | tag | ciphertext)>
const crypto = require('crypto');
const config = require('../config');

const PREFIX = 'enc:v1:';

function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

function encrypt(value, key = config.dataKey) {
  if (value === undefined || value === null || value === '') return value;
  if (!key || isEncrypted(value)) return value;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
}

function decrypt(value, key = config.dataKey) {
  if (!isEncrypted(value)) return value; // plain text written before encryption was switched on
  if (!key) return '';
  try {
    const raw = Buffer.from(value.slice(PREFIX.length), 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    return ''; // wrong key or tampered data: never hand back ciphertext as if it were the value
  }
}

/** Schema type for an encrypted string. Use with `toJSON: { getters: true }`. */
const encrypted = (extra = {}) => ({ type: String, set: (v) => encrypt(v), get: (v) => decrypt(v), ...extra });

module.exports = { encrypt, decrypt, isEncrypted, encrypted, PREFIX };
