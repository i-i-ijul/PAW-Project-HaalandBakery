const express = require('express');
const router = express.Router();

router.use('/', require('./authRoutes'));
router.use('/', require('./homeRoutes'));
router.use('/', require('./buyerRoutes'));
router.use('/', require('./sellerRoutes'));
router.use('/', require('./storeRoutes'));

module.exports = router;
