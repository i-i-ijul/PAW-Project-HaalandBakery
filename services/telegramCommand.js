
const bot = require('../config/telegram');
const db = require('../models');

if (bot) {

    // ==========================================
    // COMMAND START
    // ==========================================

    bot.onText(/^\/start(?:@\w+)?$/, async (msg) => {
        const chatId = msg.chat.id;

        try {
            await bot.sendMessage(
                chatId,
                `🍞 SELAMAT DATANG DI BOT TOKO ROTI!

Bot ini digunakan untuk membantu admin memantau aktivitas toko.

COMMAND TERSEDIA:

/start - Menampilkan informasi bot
/stok - Melihat seluruh stok produk

Gunakan command sesuai kebutuhan.`
            );
        } catch (error) {
            console.error('Error command /start:', error.message);
        }
    });


    // ==========================================
    // COMMAND STOK
    // ==========================================

    bot.onText(/^\/stok(?:@\w+)?$/, async (msg) => {
        const chatId = String(msg.chat.id);
        const adminChatId = String(
            process.env.TELEGRAM_CHAT_ID || ''
        );

        // Validasi admin
        if (!adminChatId || chatId !== adminChatId) {
            try {
                await bot.sendMessage(
                    msg.chat.id,
                    '⛔ Maaf, command /stok hanya dapat digunakan oleh admin.'
                );
            } catch (error) {
                console.error('Error akses command:', error.message);
            }

            return;
        }

        try {
            // Ambil seluruh produk dari database
            const rotis = await db.Roti.findAll({
                attributes: [
                    'id',
                    'nama',
                    'stok',
                    'storeId'
                ],
                order: [['nama', 'ASC']]
            });

            if (rotis.length === 0) {
                return bot.sendMessage(
                    msg.chat.id,
                    '📦 Belum ada produk roti yang terdaftar.'
                );
            }

            // Ambil informasi toko
            const storeIds = [
                ...new Set(rotis.map(roti => roti.storeId))
            ];

            const stores = storeIds.length
                ? await db.StoreProfile.findAll({
                    where: {
                        id: storeIds
                    },
                    attributes: [
                        'id',
                        'nama_toko'
                    ]
                })
                : [];

            const storeMap = new Map(
                stores.map(store => [
                    Number(store.id),
                    store.nama_toko
                ])
            );

            // Susun informasi stok
            const detailStok = rotis.map(roti => {
                const namaToko =
                    storeMap.get(Number(roti.storeId)) ||
                    'Toko tidak diketahui';

                return (
                    `🍞 ${roti.nama}\n` +
                    `🏪 Toko: ${namaToko}\n` +
                    `📦 Stok: ${roti.stok}`
                );
            }).join('\n\n');

            const message =
                `📊 DATA STOK PRODUK TOKO ROTI\n\n` +
                `${detailStok}\n\n` +
                `📌 Total produk: ${rotis.length}`;

            await bot.sendMessage(
                msg.chat.id,
                message
            );

        } catch (error) {
            console.error(
                'Error command /stok:',
                error.message
            );

            await bot.sendMessage(
                msg.chat.id,
                '❌ Gagal mengambil data stok dari database.'
            );
        }
    });

    console.log('Telegram command berhasil didaftarkan.');
}
