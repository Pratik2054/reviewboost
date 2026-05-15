/*
 * Interakt WhatsApp Service
 *
 * Before this works you must:
 * 1. Create an account at app.interakt.ai
 * 2. Add your API key to INTERAKT_API_KEY in .env
 * 3. Create a WhatsApp message template in Interakt with the name stored in INTERAKT_TEMPLATE_NAME
 *
 * Suggested template body (name it "negative_review_alert"):
 * ─────────────────────────────────────────────────────────
 * Hello {{1}},
 *
 * 🔔 New private feedback received for *{{2}}*!
 *
 * Rating: {{3}}
 * Review: "{{4}}"
 * {{5}}
 *
 * Log in to your ReviewBoost dashboard to view and respond.
 * ─────────────────────────────────────────────────────────
 * Body variables: 1=owner name, 2=shop name, 3=stars, 4=comment, 5=reviewer info
 */

const INTERAKT_URL = 'https://api.interakt.ai/v1/public/message/';

const parsePhone = (raw) => {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');

  // +91 or 91 prefix with 10-digit number
  if (digits.length === 12 && digits.startsWith('91'))
    return { countryCode: '+91', phoneNumber: digits.slice(2) };

  // Plain 10-digit Indian number
  if (digits.length === 10)
    return { countryCode: '+91', phoneNumber: digits };

  // International: first 1–3 digits as country code, last 10 as number
  if (digits.length > 10) {
    const phoneNumber = digits.slice(-10);
    const countryCode = '+' + digits.slice(0, digits.length - 10);
    return { countryCode, phoneNumber };
  }

  return null;
};

exports.sendNegativeReviewAlert = async ({ ownerPhone, ownerName, shopName, stars, comment, reviewerName }) => {
  const apiKey = process.env.INTERAKT_API_KEY;
  if (!apiKey) {
    console.log('[WhatsApp] INTERAKT_API_KEY not configured — skipping alert');
    return;
  }

  const parsed = parsePhone(ownerPhone);
  if (!parsed) {
    console.warn('[WhatsApp] Could not parse phone number:', ownerPhone);
    return;
  }

  const templateName = process.env.INTERAKT_TEMPLATE_NAME || 'negative_review_alert';
  const starStr      = '⭐'.repeat(Math.min(parseInt(stars) || 1, 5));
  const reviewerStr  = reviewerName ? `From: ${reviewerName}` : 'Reviewer: Anonymous';
  const shortComment = comment.length > 200 ? comment.slice(0, 197) + '...' : comment;

  const body = {
    countryCode:  parsed.countryCode,
    phoneNumber:  parsed.phoneNumber,
    callbackData: `neg_review_${Date.now()}`,
    type:         'Template',
    template: {
      name:         templateName,
      languageCode: 'en',
      bodyValues:   [ownerName, shopName, starStr, shortComment, reviewerStr],
    },
  };

  try {
    const res = await fetch(INTERAKT_URL, {
      method:  'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(apiKey).toString('base64')}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`[WhatsApp] Interakt API error ${res.status}:`, err);
      return;
    }

    console.log(`[WhatsApp] Alert sent → ${parsed.countryCode}${parsed.phoneNumber} | Shop: ${shopName}`);
  } catch (err) {
    // Never let WA failure block the review submission
    console.error('[WhatsApp] Request failed:', err.message);
  }
};
