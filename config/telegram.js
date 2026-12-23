
require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;

let bot = null;

if (!token) {
    console.warn(
        'Telegram bot tidak aktif: TELEGRAM_BOT_TOKEN belum diatur.'
    );
} else {
    bot = new TelegramBot(token, {
        polling: true
    });

    bot.on('polling_error', (error) => {
        console.error('Telegram polling error:', error.message);
    });

    console.log('Telegram bot berhasil diinisialisasi.');
}

module.exports = bot;
