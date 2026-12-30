const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const { generateCaption } = require('../controllers/aiController');
const chatController = require('../controllers/chatController');

router.get('/status', productController.getStatus);
router.get('/produk', productController.getAllRoti);
router.get('/server', productController.getAllRoti);
router.get('/produk/:id', productController.getRotiById);
router.post('/produk', productController.createRoti);
router.put('/produk/:id', productController.updateRoti);
router.delete('/produk/:id', productController.deleteRoti);

router.post('/chat', chatController.handleChat);
router.post('/caption', generateCaption);

module.exports = router;
