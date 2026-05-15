const Groq = require('groq-sdk');
const { Shop, Review } = require('../models');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = 'llama-3.3-70b-versatile';

const parseJson = (text) => {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  return JSON.parse(cleaned);
};

const chat = async (systemPrompt, userPrompt) => {
  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userPrompt   },
    ],
    temperature: 0.8,
  });
  return completion.choices[0].message.content;
};

const toneGuide = (stars) => {
  if (stars === 5) return 'very happy and enthusiastic';
  if (stars === 4) return 'happy and satisfied';
  if (stars === 3) return 'neutral, mixed experience';
  if (stars === 2) return 'disappointed but calm';
  return 'very disappointed';
};

exports.generateComments = async (stars, userText, shopContext, language = 'en') => {
  const sentiment = stars >= 4 ? 'positive' : 'negative';
  const starEmoji = '⭐'.repeat(stars);

  const hasContext = !!(shopContext?.description || shopContext?.services);
  const langNote = language && language !== 'en'
    ? ` Write all 5 reviews in ${language} language only.`
    : '';

  const businessBlock = hasContext
    ? [
        shopContext.description ? `Business description: ${shopContext.description}` : '',
        shopContext.services    ? `Services they offer: ${shopContext.services}`      : '',
      ].filter(Boolean).join('\n')
    : '';

  const systemPrompt = hasContext
    ? `You are a review writing assistant for a specific business. You MUST write reviews that reference this specific business — mention the actual services or what the business does. Each review should be 1-3 sentences and sound like a genuine customer who visited this place. Include 1-2 relevant emojis naturally within each review to make them feel expressive and relatable.${langNote} Always return ONLY a valid JSON array of exactly 5 strings. No extra text, no markdown, just the JSON array.`
    : `You are a review writing assistant. Generate short, natural-sounding Google Maps reviews. Each review should be 1-3 sentences, honest, and sound like a real customer wrote it. Include 1-2 relevant emojis naturally within each review to make them feel expressive and relatable.${langNote} Always return ONLY a valid JSON array of exactly 5 strings. No extra text, no markdown, just the JSON array.`;

  const userPrompt = hasContext
    ? userText
      ? `Business context:\n${businessBlock}\n\nThe customer rated this business ${stars} star(s) (${starEmoji}) and wrote: "${userText}"\n\nRephrase and improve this into 5 different polished review options that keep the customer's key points AND reference the specific services or business above.\nTone: ${toneGuide(stars)}.\nReturn ONLY a JSON array of 5 strings.`
      : `Business context:\n${businessBlock}\n\nA customer rated this business ${stars} star(s) (${starEmoji}).\n\nWrite 5 different review options. Each review MUST mention at least one specific service or aspect of this business listed above. Make them sound like real, varied customers.\nTone: ${toneGuide(stars)}.\nReturn ONLY a JSON array of 5 strings.`
    : userText
      ? `The customer gave ${stars} star(s) (${starEmoji}) and wrote: "${userText}"\nRephrase and improve this into 5 different polished review options that keep the customer's key points.\nTone: ${toneGuide(stars)}.\nReturn ONLY a JSON array of 5 strings.`
      : `Generate 5 different review options for a shop that received ${stars} star(s) (${starEmoji}).\nTone: ${toneGuide(stars)}.\nReturn ONLY a JSON array of 5 strings.`;

  const text     = await chat(systemPrompt, userPrompt);
  const comments = parseJson(text);

  if (!Array.isArray(comments) || comments.length !== 5)
    throw new Error('Invalid AI response format');

  return { comments, sentiment };
};

exports.getShopSummary = async (shopId, userId) => {
  const shop     = await Shop.findOne({ where: { id: shopId, owner_id: userId }, attributes: ['name'] });
  const shopName = shop?.name || 'this shop';

  const reviews = await Review.findAll({
    where:      { shop_id: shopId },
    attributes: ['stars', 'comment'],
    order:      [['created_at', 'DESC']],
    limit:      100,
  });

  if (!reviews.length) return { summary: 'No reviews yet.', top_comments: [] };

  const reviewText = reviews
    .map((r, i) => `${i + 1}. [${r.stars}★] ${r.comment}`)
    .join('\n');

  const avgStars = (reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length).toFixed(1);

  const systemPrompt = `You analyze customer reviews and return structured JSON summaries. Always return ONLY valid JSON with no markdown or extra text.`;

  const userPrompt = `You are analyzing customer reviews for "${shopName}". Average rating: ${avgStars}/5.

Reviews:
${reviewText}

Return ONLY this JSON (no markdown):
{
  "summary": "2-3 sentence overall sentiment summary",
  "top_comments": ["quote1", "quote2", "quote3"]
}`;

  const text = await chat(systemPrompt, userPrompt);
  return parseJson(text);
};

exports.generateInsight = async ({ shopName, reviews }) => {
  if (!reviews.length) return null;

  const reviewText = reviews
    .slice(0, 50)
    .map((r, i) => `${i + 1}. [${r.stars}★] ${r.comment}`)
    .join('\n');

  const systemPrompt = `You analyze customer reviews and return structured JSON. Return ONLY valid JSON, no markdown.`;
  const userPrompt = `Analyze these reviews from the last 7 days for "${shopName}":

${reviewText}

Return ONLY this JSON:
{
  "summary": "2-3 sentence insight about overall customer sentiment this week",
  "highlights": ["positive aspect 1", "positive aspect 2"],
  "concerns": ["concern or complaint 1"],
  "suggestion": "one specific actionable tip for the owner to improve"
}`;

  const text = await chat(systemPrompt, userPrompt);
  return parseJson(text);
};

exports.generateReply = async ({ shopName, stars, comment, reviewerName }) => {
  const systemPrompt = `You are a shop owner writing a professional, empathetic reply to a customer review. Keep it under 80 words. Sound genuine and personal, not corporate. Do NOT include quotes, labels, or any prefix — return only the reply text.`;

  const reviewer = reviewerName ? `Customer: ${reviewerName}` : '';
  const userPrompt = `Shop: "${shopName}"
${reviewer}
Rating: ${stars}/5 stars
Review: "${comment}"

Write a professional, empathetic reply that:
1. Acknowledges the customer's concern sincerely
2. Apologises where appropriate
3. Offers to make it right (invite them back / contact you)
4. Sounds personal and genuine

Return only the reply text, no quotes or labels.`;

  return chat(systemPrompt, userPrompt);
};

exports.getFallbackComments = (stars) => {
  const map = {
    5: [
      'Absolutely amazing experience! Highly recommend to everyone.',
      'Outstanding service and quality. Will definitely come back!',
      'One of the best shops I have visited. 5 stars well deserved!',
      'Exceptional quality and friendly staff. Loved every bit of it.',
      'Perfect experience from start to finish. Cannot praise enough!',
    ],
    4: [
      'Great experience overall. Really enjoyed my visit.',
      'Very good service and quality. Would recommend.',
      'Had a wonderful time. Minor things could be improved but overall excellent.',
      'Really satisfied with my visit. Good quality and helpful staff.',
      'Solid experience. Would definitely visit again.',
    ],
    3: [
      'Decent experience. Some things were good, others could be better.',
      'Average visit. Nothing spectacular but nothing bad either.',
      'Mixed feelings. Some positives but also room for improvement.',
      'It was okay. Expected a bit more but not disappointed.',
      'Reasonable experience. Could be improved in a few areas.',
    ],
    2: [
      'Disappointing visit. Expected better based on the reviews.',
      'Not quite what I hoped for. Several things need improvement.',
      'Below average experience. Staff could be more attentive.',
      'Had issues during my visit that were not resolved properly.',
      'Not satisfied with the overall experience. Needs significant improvement.',
    ],
    1: [
      'Very poor experience. Would not recommend.',
      'Extremely disappointed. Many issues and no resolution.',
      'Terrible service. Will not be returning.',
      'Worst experience I have had. Needs complete overhaul.',
      'Absolutely not satisfied. Everything was below expectations.',
    ],
  };
  return map[stars] || map[3];
};
