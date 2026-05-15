const { QueryTypes } = require('sequelize');
const sequelize      = require('../config/database');
const { Shop, Review } = require('../models');

exports.findActiveShop = async (shopId) => {
  const [row] = await sequelize.query(
    `SELECT s.id, s.name AS shop_name, s.google_maps_url,
            so.name AS owner_name, so.phone AS owner_phone
     FROM shops s
     JOIN shop_owners so ON so.id = s.owner_id
     WHERE s.id = :shopId AND s.is_active = true
     LIMIT 1`,
    { replacements: { shopId }, type: QueryTypes.SELECT }
  );
  return row || null;
};

exports.findShopByOwner = async (shopId, ownerId) => {
  return Shop.findOne({ where: { id: shopId, owner_id: ownerId }, attributes: ['id'] });
};

exports.submitReview = async ({ shopId, stars, comment, sentiment, redirectedToGoogle, reviewerName }) => {
  await Review.create({
    shop_id:              shopId,
    reviewer_name:        reviewerName || null,
    stars,
    comment,
    sentiment,
    redirected_to_google: redirectedToGoogle,
  });
};

exports.getReviews = async (shopId) => {
  return Review.findAll({
    where:      { shop_id: shopId },
    attributes: ['id', 'reviewer_name', 'stars', 'comment', 'sentiment', 'redirected_to_google', 'created_at'],
    order:      [['created_at', 'DESC']],
  });
};

exports.getReviewStats = async (shopId) => {
  const [stats] = await sequelize.query(
    `SELECT
       COUNT(*)                                                        AS total,
       ROUND(AVG(stars), 1)                                            AS avg_rating,
       SUM(CASE WHEN sentiment = 'positive' THEN 1 ELSE 0 END)        AS positive_count,
       SUM(CASE WHEN sentiment = 'negative' THEN 1 ELSE 0 END)        AS negative_count
     FROM reviews WHERE shop_id = :shopId`,
    { replacements: { shopId }, type: QueryTypes.SELECT }
  );
  return stats;
};

exports.getNegativeReviews = async (shopId) => {
  return Review.findAll({
    where:      { shop_id: shopId, sentiment: 'negative' },
    attributes: ['id', 'reviewer_name', 'stars', 'comment', 'owner_reply', 'created_at'],
    order:      [['created_at', 'DESC']],
  });
};

exports.saveReply = async (reviewId, shopId, ownerId, reply) => {
  const shop = await Shop.findOne({ where: { id: shopId, owner_id: ownerId }, attributes: ['id'] });
  if (!shop) return null;

  const review = await Review.findOne({ where: { id: reviewId, shop_id: shopId } });
  if (!review) return null;

  review.owner_reply = reply || null;
  await review.save();
  return review;
};

exports.getAllReviews = async () => {
  const reviews = await Review.findAll({
    include: [{ model: Shop, as: 'shop', attributes: ['name'] }],
    order:   [['created_at', 'DESC']],
    limit:   500,
  });
  return reviews.map((r) => {
    const plain = r.get({ plain: true });
    const { shop, ...data } = plain;
    return { ...data, shop_name: shop?.name };
  });
};
