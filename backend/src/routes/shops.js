const express             = require('express');
const router              = express.Router();
const controller          = require('../controllers/shopController');
const analyticsController = require('../controllers/analyticsController');
const authenticate        = require('../middleware/auth');

// Public: resolve QR token → shop info (used when user scans QR)
router.get('/qr/:token', controller.getShopByQrToken);

// Public: review wall for a shop (positive reviews, branding)
router.get('/wall/:token', controller.getWall);

// Shop owner: CRUD for their own shops
router.post('/',                    authenticate(['owner']), controller.createShop);
router.get('/mine',                 authenticate(['owner']), controller.getMyShops);
router.get('/:id/google-reviews',   authenticate(['owner']), controller.getGoogleReviews);
router.get('/:id/search-place',     authenticate(['owner']), controller.searchGooglePlace);
router.put('/:id',                  authenticate(['owner']), controller.updateShop);
router.delete('/:id',               authenticate(['owner']), controller.deleteShop);

// Shop owner: analytics for a shop
router.get('/:shopId/analytics', authenticate(['owner']), analyticsController.getAnalytics);

// Admin: change owner plan
router.post('/admin/plan', authenticate(['admin']), controller.upgradePlan);

// Admin: see all shops
router.get('/',      authenticate(['admin']), controller.getAllShops);

module.exports = router;
