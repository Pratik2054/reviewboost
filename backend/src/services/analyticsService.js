const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Shop }  = require('../models');

exports.getAnalytics = async (shopId, ownerId) => {
  const shop = await Shop.findOne({ where: { id: shopId, owner_id: ownerId }, attributes: ['id'] });
  if (!shop) return null;

  const [stats] = await sequelize.query(
    `SELECT
       COUNT(*)                                                   AS total,
       ROUND(AVG(stars), 1)                                       AS avg_rating,
       SUM(CASE WHEN sentiment = 'positive' THEN 1 ELSE 0 END)   AS positive_count,
       SUM(CASE WHEN sentiment = 'negative' THEN 1 ELSE 0 END)   AS negative_count
     FROM reviews WHERE shop_id = :shopId`,
    { replacements: { shopId }, type: QueryTypes.SELECT }
  );

  const reviewsPerDay = await sequelize.query(
    `SELECT DATE(created_at) AS date, COUNT(*) AS count
     FROM reviews
     WHERE shop_id = :shopId AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
     GROUP BY DATE(created_at)
     ORDER BY date ASC`,
    { replacements: { shopId }, type: QueryTypes.SELECT }
  );

  const ratingDistribution = await sequelize.query(
    `SELECT stars, COUNT(*) AS count
     FROM reviews WHERE shop_id = :shopId
     GROUP BY stars ORDER BY stars ASC`,
    { replacements: { shopId }, type: QueryTypes.SELECT }
  );

  const peakHours = await sequelize.query(
    `SELECT HOUR(created_at) AS hour, COUNT(*) AS count
     FROM reviews WHERE shop_id = :shopId
     GROUP BY HOUR(created_at) ORDER BY hour ASC`,
    { replacements: { shopId }, type: QueryTypes.SELECT }
  );

  // Fill missing stars 1-5 with 0
  const distMap = Object.fromEntries(ratingDistribution.map(r => [r.stars, parseInt(r.count)]));
  const fullDist = [1, 2, 3, 4, 5].map(s => ({ stars: s, count: distMap[s] || 0 }));

  // Fill missing hours 0-23 with 0
  const hourMap = Object.fromEntries(peakHours.map(r => [r.hour, parseInt(r.count)]));
  const fullHours = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: hourMap[h] || 0 }));

  return {
    stats: {
      total:          parseInt(stats.total) || 0,
      avg_rating:     parseFloat(stats.avg_rating) || 0,
      positive_count: parseInt(stats.positive_count) || 0,
      negative_count: parseInt(stats.negative_count) || 0,
    },
    reviews_per_day:     reviewsPerDay.map(r => ({ date: r.date, count: parseInt(r.count) })),
    rating_distribution: fullDist,
    peak_hours:          fullHours,
  };
};
