const reviewService   = require('../services/reviewService');
const whatsappService = require('../services/whatsappService');

exports.submitReview = async (req, res) => {
  const { shop_id, stars, comment, reviewer_name } = req.body;

  if (!shop_id || !stars || !comment)
    return res.status(400).json({ error: 'shop_id, stars and comment are required' });

  if (stars < 1 || stars > 5)
    return res.status(400).json({ error: 'Stars must be between 1 and 5' });

  const sentiment = stars >= 4 ? 'positive' : 'negative';

  try {
    const shop = await reviewService.findActiveShop(shop_id);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });

    const redirectedToGoogle = sentiment === 'positive';
    await reviewService.submitReview({ shopId: shop_id, stars, comment, sentiment, redirectedToGoogle, reviewerName: reviewer_name || null });

    // Fire WhatsApp alert for negative reviews — non-blocking, never fails the request
    if (sentiment === 'negative' && shop.owner_phone) {
      whatsappService.sendNegativeReviewAlert({
        ownerPhone:   shop.owner_phone,
        ownerName:    shop.owner_name,
        shopName:     shop.shop_name,
        stars,
        comment,
        reviewerName: reviewer_name || null,
      });
    }

    res.status(201).json({
      sentiment,
      redirect_to_google: redirectedToGoogle,
      google_maps_url:    redirectedToGoogle ? shop.google_maps_url : null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getShopReviews = async (req, res) => {
  const { shopId } = req.params;
  try {
    const shop = await reviewService.findShopByOwner(shopId, req.user.id);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });

    const [reviews, stats] = await Promise.all([
      reviewService.getReviews(shopId),
      reviewService.getReviewStats(shopId),
    ]);

    res.json({ stats, reviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getNegativeReviews = async (req, res) => {
  const { shopId } = req.params;
  try {
    const shop = await reviewService.findShopByOwner(shopId, req.user.id);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });

    const reviews = await reviewService.getNegativeReviews(shopId);
    res.json(reviews);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.saveReply = async (req, res) => {
  const { reviewId, shopId } = req.params;
  const { reply } = req.body;

  try {
    const review = await reviewService.saveReply(reviewId, shopId, req.user.id, reply);
    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json({ owner_reply: review.owner_reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getAllReviews = async (_req, res) => {
  try {
    const reviews = await reviewService.getAllReviews();
    res.json(reviews);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
