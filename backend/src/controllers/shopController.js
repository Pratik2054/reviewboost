const shopService = require('../services/shopService');

exports.getShopByQrToken = async (req, res) => {
  try {
    const shop = await shopService.getShopByQrToken(req.params.token);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });
    res.json(shop);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createShop = async (req, res) => {
  const { name, address, place_id, description, services, logo_url, brand_color } = req.body;
  if (!name) return res.status(400).json({ error: 'Shop name required' });

  try {
    // Free plan: max 1 shop
    if (req.user.plan === 'free') {
      const count = await shopService.getOwnerShopCount(req.user.id);
      if (count >= 1) {
        return res.status(403).json({ error: 'free_limit', message: 'Free plan allows 1 shop. Upgrade to Pro for unlimited shops.' });
      }
    }
    const shop = await shopService.createShop(req.user.id, { name, address, place_id, description, services, logo_url, brand_color });
    res.status(201).json(shop);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getMyShops = async (req, res) => {
  try {
    const shops = await shopService.getOwnerShops(req.user.id);
    res.json(shops);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateShop = async (req, res) => {
  const { name, address, place_id, description, services, logo_url, brand_color } = req.body;
  try {
    const shop = await shopService.findShopByOwner(req.params.id, req.user.id);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });

    await shopService.updateShop(req.params.id, { name, address, place_id, description, services, logo_url, brand_color });
    res.json({ message: 'Shop updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getWall = async (req, res) => {
  try {
    const data = await shopService.getWallData(req.params.token);
    if (!data) return res.status(404).json({ error: 'Shop not found' });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.upgradePlan = async (req, res) => {
  const { ownerId, plan } = req.body;
  if (!['free', 'pro'].includes(plan)) return res.status(400).json({ error: 'Invalid plan' });
  try {
    const { ShopOwner } = require('../models');
    await ShopOwner.update({ plan }, { where: { id: ownerId } });
    res.json({ message: `Plan updated to ${plan}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.deleteShop = async (req, res) => {
  try {
    const shop = await shopService.findShopByOwner(req.params.id, req.user.id);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });

    await shopService.deleteShop(req.params.id);
    res.json({ message: 'Shop deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.searchGooglePlace = async (req, res) => {
  try {
    const owned = await shopService.findShopByOwner(req.params.id, req.user.id);
    if (!owned) return res.status(404).json({ error: 'Shop not found' });

    const shop = await shopService.getShopById(req.params.id);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Google Maps API key not configured' });

    const query = `${shop.name}${shop.address ? ' ' + shop.address : ''}`;
    const url =
      `https://maps.googleapis.com/maps/api/place/textsearch/json` +
      `?query=${encodeURIComponent(query)}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'REQUEST_DENIED') {
      return res.status(400).json({ error: 'Google API key not authorised for Places API. Enable it in Google Cloud Console.' });
    }
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return res.status(400).json({ error: data.error_message || `Places API returned: ${data.status}` });
    }

    const results = (data.results || []).slice(0, 4).map(r => ({
      place_id:        r.place_id,
      name:            r.name,
      address:         r.formatted_address,
      rating:          r.rating,
      total_ratings:   r.user_ratings_total,
    }));

    res.json({ results });
  } catch (err) {
    console.error('searchGooglePlace error:', err);
    res.status(500).json({ error: 'Failed to search Google Places' });
  }
};

exports.getGoogleReviews = async (req, res) => {
  try {
    const owned = await shopService.findShopByOwner(req.params.id, req.user.id);
    if (!owned) return res.status(404).json({ error: 'Shop not found' });

    const shop = await shopService.getShopById(req.params.id);
    if (!shop?.place_id) {
      return res.status(400).json({ error: 'No Google Place ID linked to this shop. Link it first from the dashboard.' });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Google Maps API key not configured on server.' });

    const url =
      `https://maps.googleapis.com/maps/api/place/details/json` +
      `?place_id=${encodeURIComponent(shop.place_id)}` +
      `&fields=reviews,rating,user_ratings_total` +
      `&reviews_sort=newest` +
      `&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'REQUEST_DENIED') {
      return res.status(400).json({
        error: 'Google API key is not authorised for the Places API. Enable "Places API" in your Google Cloud Console.',
      });
    }
    if (data.status !== 'OK') {
      return res.status(400).json({ error: data.error_message || `Google Places API returned: ${data.status}` });
    }

    res.json({
      rating:  data.result.rating            ?? null,
      total:   data.result.user_ratings_total ?? 0,
      reviews: data.result.reviews           || [],
    });
  } catch (err) {
    console.error('getGoogleReviews error:', err);
    res.status(500).json({ error: 'Failed to fetch Google reviews' });
  }
};

exports.getAllShops = async (req, res) => {
  try {
    const shops = await shopService.getAllShops();
    res.json(shops);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
