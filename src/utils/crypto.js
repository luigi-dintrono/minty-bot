import { createHmac, timingSafeEqual } from 'node:crypto';
import { BOT_CONFIG } from '../config/bot-config.js';

/**
 * Generate an HMAC-SHA256 signature for webhook payload verification.
 */
export function signPayload(payload, secret) {
  return createHmac('sha256', secret)
    .update(typeof payload === 'string' ? payload : JSON.stringify(payload))
    .digest('hex');
}

/**
 * Verify an incoming webhook signature against the expected HMAC.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifyWebhookSignature(payload, signature, secret) {
  if (!signature || !secret) return false;

  const expected = signPayload(payload, secret);

  try {
    return timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expected, 'hex'),
    );
  } catch {
    return false;
  }
}

/**
 * Generate a signed, time-limited tip link.
 *
 * The link embeds: creatorId, amount, requestedBy (Discord user), expiry timestamp.
 * The signature covers all parameters so they cannot be tampered with.
 */
export function generateSecureTipLink(creatorId, amount, requestedBy) {
  const { tipLinkBaseUrl, tipLinkSigningKey, tipLinkTtlSeconds } = BOT_CONFIG.mintstars;

  const expires = Math.floor(Date.now() / 1000) + tipLinkTtlSeconds;

  const params = new URLSearchParams({
    creator: creatorId,
    amount: String(amount),
    from: requestedBy,
    expires: String(expires),
  });

  const dataToSign = `${creatorId}:${amount}:${requestedBy}:${expires}`;
  const sig = createHmac('sha256', tipLinkSigningKey)
    .update(dataToSign)
    .digest('hex');

  params.set('sig', sig);

  return `${tipLinkBaseUrl}?${params.toString()}`;
}

/**
 * Verify a tip link signature to ensure it hasn't been tampered with and hasn't expired.
 */
export function verifyTipLink(creatorId, amount, requestedBy, expires, sig) {
  const { tipLinkSigningKey } = BOT_CONFIG.mintstars;

  const now = Math.floor(Date.now() / 1000);
  if (Number(expires) < now) {
    return { valid: false, reason: 'Link has expired' };
  }

  const dataToSign = `${creatorId}:${amount}:${requestedBy}:${expires}`;
  const expected = createHmac('sha256', tipLinkSigningKey)
    .update(dataToSign)
    .digest('hex');

  try {
    const isValid = timingSafeEqual(
      Buffer.from(sig, 'hex'),
      Buffer.from(expected, 'hex'),
    );
    return { valid: isValid, reason: isValid ? null : 'Invalid signature' };
  } catch {
    return { valid: false, reason: 'Invalid signature format' };
  }
}
