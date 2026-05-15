const express      = require('express');
const router       = express.Router();
const controller   = require('../controllers/reviewController');
const authenticate = require('../middleware/auth');

// Public: submit a review (called after user picks stars + comment via QR)
router.post('/', controller.submitReview);

// Shop owner: see reviews for their shops
router.get('/shop/:shopId', authenticate(['owner']), controller.getShopReviews);

// Shop owner: see negative reviews inbox
router.get('/negative/:shopId', authenticate(['owner']), controller.getNegativeReviews);

// Shop owner: save/update reply to a negative review
router.put('/:shopId/:reviewId/reply', authenticate(['owner']), controller.saveReply);

// Admin: see all reviews
router.get('/', authenticate(['admin']), controller.getAllReviews);

module.exports = router;
