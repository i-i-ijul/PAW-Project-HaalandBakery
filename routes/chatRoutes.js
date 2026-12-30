
const express = require('express');
const router = express.Router();

// Halaman chatbot
router.get('/', (req, res) => {
    res.render('chat', {
        title: 'Chatbot'
    });
});

module.exports = router;
