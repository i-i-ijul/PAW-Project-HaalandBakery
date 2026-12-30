const { sendTelegramMessage } = require('../services/telegramService');
const { isPembeli } = require('../middlewares/roleMiddleware');

const express = require('express');
const router = express.Router();

router.get('/toko/:id', async (req, res) => {
    try {
        const storeId = req.params.id;
        const db = require('../models');

        const store = await db.StoreProfile.findByPk(storeId);

        if (!store) {
            return res.status(404).send('Toko tidak ditemukan!');
        }

        const rotis = await db.Roti.findAll({
            where: { storeId: storeId }
        });

        res.render('store/detail', {
            store,
            rotis,
            userRole: req.session?.role || null
        });

    } catch (err) {
        console.error('Error loading store detail:', err.message);
        res.status(500).send('Server Error: ' + err.message);
    }
});


// ==========================================
// CHECKOUT + NOTIFIKASI TELEGRAM
// ==========================================

router.post('/toko/:id/checkout', isPembeli, async (req, res) => {
    const db = require('../models');

    try {
        const storeId = Number(req.params.id);
        const buyerId = req.session.userId;

        // 1. Pastikan toko tersedia
        const store = await db.StoreProfile.findByPk(storeId);

        if (!store) {
            return res.status(404).send('Toko tidak ditemukan.');
        }

        // 2. Ambil seluruh jumlah produk dari form
        const selectedItems = Object.entries(req.body)
            .filter(([key]) => key.startsWith('jumlah_'))
            .map(([key, value]) => ({
                rotiId: Number(key.replace('jumlah_', '')),
                jumlah: Number(value)
            }))
            .filter(item =>
                Number.isInteger(item.rotiId) &&
                Number.isInteger(item.jumlah) &&
                item.jumlah > 0
            );

        if (selectedItems.length === 0) {
            return res.status(400).send(
                'Pilih minimal satu produk untuk dipesan.'
            );
        }

        // 3. Proses pesanan menggunakan database transaction
        const order = await db.sequelize.transaction(async (transaction) => {

            const rotiIds = selectedItems.map(item => item.rotiId);

            // Ambil produk yang benar-benar berasal dari toko tersebut
            const rotis = await db.Roti.findAll({
                where: {
                    id: rotiIds,
                    storeId: storeId
                },
                transaction
            });

            if (rotis.length !== selectedItems.length) {
                throw new Error(
                    'Terdapat produk yang tidak valid atau bukan milik toko ini.'
                );
            }

            const rotiMap = new Map(
                rotis.map(roti => [Number(roti.id), roti])
            );

            let totalHarga = 0;
            const orderItems = [];

            // 4. Validasi stok dan hitung total harga
            for (const item of selectedItems) {
                const roti = rotiMap.get(item.rotiId);

                if (!roti) {
                    throw new Error('Produk tidak ditemukan.');
                }

                if (item.jumlah > Number(roti.stok)) {
                    throw new Error(
                        `Stok ${roti.nama} tidak mencukupi.`
                    );
                }

                const harga = Number(roti.harga);
                const subtotal = harga * item.jumlah;

                totalHarga += subtotal;

                orderItems.push({
                    rotiId: roti.id,
                    namaProduk: roti.nama,
                    harga: harga,
                    jumlah: item.jumlah,
                    subtotal: subtotal
                });
            }

            // 5. Buat data pesanan utama
            const newOrder = await db.Order.create({
                buyerId,
                storeId,
                totalHarga,
                status: 'menunggu_konfirmasi'
            }, { transaction });

            // 6. Simpan rincian produk pesanan
            await db.OrderItem.bulkCreate(
                orderItems.map(item => ({
                    ...item,
                    orderId: newOrder.id
                })),
                { transaction }
            );

            // 7. Simpan riwayat status pertama
            await db.OrderStatusHistory.create({
                orderId: newOrder.id,
                status: 'menunggu_konfirmasi',
                keterangan: 'Pesanan berhasil dibuat oleh pembeli.',
                changedBy: buyerId
            }, { transaction });

            return newOrder;
        });

        // ==========================================
        // 8. KIRIM NOTIFIKASI TELEGRAM
        // ==========================================
        // Bagian ini dijalankan setelah transaksi database berhasil.
        // Kegagalan Telegram tidak akan membatalkan checkout.
        try {
            const buyer = await db.User.findByPk(buyerId);

            const orderItems = await db.OrderItem.findAll({
                where: { orderId: order.id }
            });

            const detailItems = orderItems.map(item => {
                return (
                    `• ${item.namaProduk}\n` +
                    `  Jumlah: ${item.jumlah}\n` +
                    `  Subtotal: Rp${Number(item.subtotal).toLocaleString('id-ID')}`
                );
            }).join('\n\n');

            const message =
                `🍞 *PESANAN BARU TOKO ROTI*\n\n` +
                `🧾 Nomor Pesanan: #${order.id}\n` +
                `👤 Pembeli: ${buyer ? buyer.nama : 'Tidak diketahui'}\n` +
                `🏪 Toko: ${store.nama_toko}\n\n` +
                `📦 *Rincian Pesanan:*\n` +
                `${detailItems}\n\n` +
                `💰 Total Harga: Rp${Number(order.totalHarga).toLocaleString('id-ID')}\n` +
                `📌 Status: Menunggu Konfirmasi\n\n` +
                `Pesanan baru berhasil dibuat melalui aplikasi Toko Roti.`;

            await sendTelegramMessage(message);

        } catch (telegramError) {
            console.error(
                'Gagal memproses notifikasi Telegram:',
                telegramError.message
            );
        }

        // 9. Tampilkan halaman checkout berhasil
        return res.status(201).render('buyer/checkout-success', {
            order,
            store
        });

    } catch (err) {
        console.error('Error checkout:', err);

        return res.status(400).send(
            'Checkout gagal: ' + err.message
        );
    }
});

module.exports = router;
