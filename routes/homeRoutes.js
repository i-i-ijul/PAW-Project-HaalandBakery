const homeController = require('../controllers/homeController');

const express = require('express');
const router = express.Router();

router.get('/dashboard', homeController.index);

// ==========================================
// HALAMAN PESANAN SAYA - PEMBELI
// ==========================================

module.exports = router;
