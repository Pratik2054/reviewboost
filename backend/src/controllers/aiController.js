const aiService = require('../services/aiService');

exports.generateComments = async (req, res) => {
  const { stars, user_text, shop_description, services, language } = req.body;
  if (!stars || stars < 1 || stars > 5)
    return res.status(400).json({ error: 'stars (1–5) is required' });

  const shopContext = (shop_description || services) ? { description: shop_description, services } : null;

  try {
    const result = await aiService.generateComments(stars, user_text, shopContext, language || 'en');
    res.json(result);
  } catch (err) {
    console.error('AI error:', err.message);
    const sentiment = stars >= 4 ? 'positive' : 'negative';
    res.json({ comments: aiService.getFallbackComments(stars), sentiment, fallback: true });
  }
};

exports.generateReply = async (req, res) => {
  const { shop_name, stars, comment, reviewer_name } = req.body;
  if (!comment || !stars) return res.status(400).json({ error: 'comment and stars are required' });

  try {
    const reply = await aiService.generateReply({
      shopName:     shop_name || 'our shop',
      stars,
      comment,
      reviewerName: reviewer_name || null,
    });
    res.json({ reply });
  } catch (err) {
    console.error('AI reply error:', err.message);
    res.status(500).json({ error: 'Could not generate reply' });
  }
};

exports.shopSummary = async (req, res) => {
  const { shop_id } = req.body;
  if (!shop_id) return res.status(400).json({ error: 'shop_id required' });

  try {
    const result = await aiService.getShopSummary(shop_id, req.user?.id);
    res.json(result);
  } catch (err) {
    console.error('AI summary error:', err.message);
    res.status(500).json({ error: 'Could not generate summary' });
  }
};
