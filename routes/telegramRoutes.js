const express = require('express');
const router = express.Router();
const bot = require('../config/telegram');

/**
 * Endpoint penerima update dari Telegram saat mode WEBHOOK aktif.
 * Default app ini masih pakai long polling; route ini baru aktif kalau
 * mount-nya di app.js di-uncomment.
 */
router.post('/webhook', (req, res) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers['x-telegram-bot-api-secret-token'] !== secret) {
    return res.sendStatus(403);
  }

  if (!req.body || typeof req.body !== 'object') {
    return res.sendStatus(400);
  }

  if (!bot) {
    return res.sendStatus(503);
  }

  bot.processUpdate(req.body);
  return res.sendStatus(200);
});

module.exports = router;