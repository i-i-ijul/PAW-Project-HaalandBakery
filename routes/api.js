
const express = require('express');
const router = express.Router();

const {
    getStatus,
    getAllRoti,
    getRotiById,
    createRoti,
    updateRoti,
    deleteRoti,
    generateCaption
} = require('../controllers/apiController');

const chatController = require('../controllers/chatControllers');

// ==========================================
// STATUS & PRODUK
// ==========================================
router.get('/status', getStatus);
router.get('/produk', getAllRoti);
router.get('/server', getAllRoti);
router.get('/produk/:id', getRotiById);

router.post('/produk', createRoti);
router.put('/produk/:id', updateRoti);
router.delete('/produk/:id', deleteRoti);

// ==========================================
// CHATBOT TOKO ROTI
// ==========================================
router.post('/chat', chatController.handleChat);

// ==========================================
// GENERATOR CAPTION
// ==========================================
router.post('/caption', generateCaption);

module.exports = router;
