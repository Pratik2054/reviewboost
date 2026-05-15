const express       = require('express');
const router        = express.Router();
const controller    = require('../controllers/aiController');
const authenticate  = require('../middleware/auth');

// Public: generate 5 comment options based on star rating (+ optional user text)
router.post('/generate-comments', controller.generateComments);

// Shop owner: generate AI reply for a negative review
router.post('/generate-reply', authenticate(['owner']), controller.generateReply);

// Shop owner: get AI summary of all comments for a shop
router.post('/shop-summary', authenticate(['owner']), controller.shopSummary);

module.exports = router;
