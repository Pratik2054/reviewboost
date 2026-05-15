const analyticsService = require('../services/analyticsService');

exports.getAnalytics = async (req, res) => {
  const { shopId } = req.params;
  try {
    const data = await analyticsService.getAnalytics(shopId, req.user.id);
    if (!data) return res.status(404).json({ error: 'Shop not found' });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
