const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/authController');

// Admin login
router.post('/admin/login',      controller.adminLogin);

// Shop owner register + login
router.post('/owner/register',   controller.ownerRegister);
router.post('/owner/login',      controller.ownerLogin);

module.exports = router;
