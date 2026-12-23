
const bot = require('../config/telegram');

async function sendTelegramMessage(
    message,
    chatId = process.env.TELEGRAM_CHAT_ID
) {
    if (!bot) {
        console.warn('Telegram bot belum dikonfigurasi.');
        return false;
    }

    if (!chatId) {
        console.warn('Telegram Chat ID belum dikonfigurasi.');
        return false;
    }

    try {
        await bot.sendMessage(chatId, message);

        console.log('Notifikasi Telegram berhasil dikirim.');

        return true;

    } catch (error) {
        console.error(
            'Gagal mengirim notifikasi Telegram:',
            error.message
        );

        return false;
    }
}

module.exports = {
    sendTelegramMessage
};
