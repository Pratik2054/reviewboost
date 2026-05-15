const QRCode         = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { QueryTypes }  = require('sequelize');
const sequelize       = require('../config/database');
const { Shop, ShopOwner, Review } = require('../models');

const buildMapsUrl = (placeId) =>
  placeId ? `https://search.google.com/local/writereview?placeid=${placeId}` : null;

const buildQrUrl = (qrToken) => {
  const base = (process.env.FRONTEND_URL || 'http://localhost:3001').split(',')[0].trim();
  return `${base}/review/${qrToken}`;
};

exports.getShopByQrToken = async (token) => {
  return Shop.findOne({
    where:      { qr_token: token, is_active: true },
    attributes: ['id', 'name', 'address', 'place_id', 'google_maps_url', 'description', 'services', 'logo_url', 'brand_color', 'qr_token'],
  });
};

exports.createShop = async (ownerId, { name, address, place_id, description, services, logo_url, brand_color }) => {
  const qrToken = uuidv4();
  const qrUrl   = buildQrUrl(qrToken);
  const mapsUrl = buildMapsUrl(place_id);
  const qrImage = await QRCode.toDataURL(qrUrl);

  const shop = await Shop.create({
    owner_id:        ownerId,
    name,
    address:         address || null,
    place_id:        place_id || null,
    google_maps_url: mapsUrl,
    description:     description || null,
    services:        services || null,
    logo_url:        logo_url || null,
    brand_color:     brand_color || null,
    qr_token:        qrToken,
  });

  return {
    id:              shop.id,
    name,
    address,
    place_id:        place_id || null,
    google_maps_url: mapsUrl,
    description:     description || null,
    services:        services || null,
    logo_url:        logo_url || null,
    brand_color:     brand_color || null,
    qr_token:        qrToken,
    qr_url:          qrUrl,
    qr_image:        qrImage,
  };
};

exports.getOwnerShops = async (ownerId) => {
  const rows = await sequelize.query(
    `SELECT s.*,
            COUNT(r.id)                                               AS total_reviews,
            ROUND(AVG(r.stars), 1)                                    AS avg_rating,
            SUM(CASE WHEN r.sentiment = 'negative' THEN 1 ELSE 0 END) AS negative_count
     FROM shops s
     LEFT JOIN reviews r ON r.shop_id = s.id
     WHERE s.owner_id = :ownerId
     GROUP BY s.id
     ORDER BY s.created_at DESC`,
    { replacements: { ownerId }, type: QueryTypes.SELECT }
  );

  return Promise.all(
    rows.map(async (shop) => {
      const qrUrl   = buildQrUrl(shop.qr_token);
      const qrImage = await QRCode.toDataURL(qrUrl);
      return { ...shop, qr_url: qrUrl, qr_image: qrImage };
    })
  );
};

exports.findShopByOwner = async (shopId, ownerId) => {
  return Shop.findOne({ where: { id: shopId, owner_id: ownerId }, attributes: ['id'] });
};

exports.getShopById = async (shopId) => {
  return Shop.findOne({ where: { id: shopId }, attributes: ['id', 'place_id', 'name', 'address', 'description', 'services', 'logo_url', 'brand_color', 'qr_token'] });
};

exports.updateShop = async (shopId, { name, address, place_id, description, services, logo_url, brand_color }) => {
  await Shop.update(
    {
      name, address,
      place_id:        place_id || null,
      google_maps_url: buildMapsUrl(place_id),
      description:     description ?? undefined,
      services:        services ?? undefined,
      logo_url:        logo_url !== undefined ? (logo_url || null) : undefined,
      brand_color:     brand_color !== undefined ? (brand_color || null) : undefined,
    },
    { where: { id: shopId } }
  );
};

exports.deleteShop = async (shopId) => {
  await Shop.destroy({ where: { id: shopId } });
};

exports.getOwnerShopCount = async (ownerId) => {
  return Shop.count({ where: { owner_id: ownerId } });
};

exports.getWallData = async (token) => {
  const shop = await Shop.findOne({
    where:      { qr_token: token, is_active: true },
    attributes: ['id', 'name', 'address', 'logo_url', 'brand_color', 'qr_token'],
  });
  if (!shop) return null;

  const reviews = await require('./reviewService').getReviews(shop.id);
  const positive = reviews
    .filter(r => r.sentiment === 'positive')
    .map(r => ({
      id:            r.id,
      reviewer_name: r.reviewer_name,
      stars:         r.stars,
      comment:       r.comment,
      created_at:    r.created_at,
    }));

  return { shop, reviews: positive };
};

exports.getAllShops = async () => {
  const rows = await sequelize.query(
    `SELECT s.*, so.name AS owner_name, so.email AS owner_email,
            COUNT(r.id)            AS total_reviews,
            ROUND(AVG(r.stars), 1) AS avg_rating
     FROM shops s
     JOIN shop_owners so ON so.id = s.owner_id
     LEFT JOIN reviews r ON r.shop_id = s.id
     GROUP BY s.id, so.id
     ORDER BY s.created_at DESC`,
    { type: QueryTypes.SELECT }
  );

  return Promise.all(
    rows.map(async (shop) => {
      const qrUrl   = buildQrUrl(shop.qr_token);
      const qrImage = await QRCode.toDataURL(qrUrl);
      return { ...shop, qr_url: qrUrl, qr_image: qrImage };
    })
  );
};
