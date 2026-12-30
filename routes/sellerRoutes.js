const { isPenjual } = require('../middlewares/roleMiddleware');

const express = require('express');
const router = express.Router();

router.get('/seller/dashboard', isPenjual, async (req, res) => {
    try {
        const db = require('../models');

        // Ambil toko milik penjual yang sedang login
        const store = await db.StoreProfile.findOne({
            where: { userId: req.session.userId }
        });

        let orders = [];

        // Ambil pesanan jika penjual sudah memiliki toko
        if (store) {
            orders = await db.Order.findAll({
                where: { storeId: store.id },

                include: [
                    {
                        model: db.User,
                        as: 'buyer',
                        attributes: ['id', 'nama', 'email']
                    },
                    {
                        model: db.OrderItem,
                        as: 'items',
                        attributes: [
                            'id',
                            'namaProduk',
                            'harga',
                            'jumlah',
                            'subtotal'
                        ]
                    }
                ],

                order: [['createdAt', 'DESC']]
            });
        }

        res.render('seller/dashboard', {
            store,
            orders
        });

    } catch (err) {
        console.error('Error loading seller dashboard:', err);
        res.status(500).send('Gagal memuat dashboard penjual: ' + err.message);
    }
});


// ==========================================
// TERIMA PESANAN
// ==========================================

router.post('/seller/orders/:id/accept', isPenjual, async (req, res) => {
    const db = require('../models');

    try {
        const orderId = Number(req.params.id);
        const userId = req.session.userId;

        await db.sequelize.transaction(async (transaction) => {

            // 1. Cari toko milik penjual
            const store = await db.StoreProfile.findOne({
                where: { userId },
                transaction
            });

            if (!store) {
                throw new Error('Toko tidak ditemukan.');
            }

            // 2. Kunci pesanan agar tidak diproses dua kali bersamaan
            const order = await db.Order.findOne({
                where: {
                    id: orderId,
                    storeId: store.id
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!order) {
                throw new Error('Pesanan tidak ditemukan.');
            }

            if (order.status !== 'menunggu_konfirmasi') {
                throw new Error('Pesanan ini sudah pernah diproses.');
            }

            // 3. Ambil seluruh item pesanan
            const items = await db.OrderItem.findAll({
                where: { orderId: order.id },
                transaction
            });

            if (items.length === 0) {
                throw new Error('Pesanan tidak memiliki rincian produk.');
            }

            // 4. Periksa dan kurangi stok setiap produk
            for (const item of items) {

                if (!item.rotiId) {
                    throw new Error(
                        `Produk ${item.namaProduk} tidak lagi tersedia.`
                    );
                }

                // Kunci baris produk agar stok tidak berubah
                // ketika sedang diperiksa dan dikurangi
                const roti = await db.Roti.findOne({
                    where: {
                        id: item.rotiId,
                        storeId: store.id
                    },
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

                if (!roti) {
                    throw new Error(
                        `Produk ${item.namaProduk} tidak ditemukan di toko.`
                    );
                }

                if (Number(roti.stok) < Number(item.jumlah)) {
                    throw new Error(
                        `Stok ${roti.nama} tidak mencukupi. Stok tersedia: ${roti.stok}.`
                    );
                }

                await roti.decrement('stok', {
                    by: Number(item.jumlah),
                    transaction
                });
            }

            // 5. Ubah status pesanan
            await order.update({
                status: 'diproses'
            }, { transaction });

            // 6. Catat riwayat perubahan status
            await db.OrderStatusHistory.create({
                orderId: order.id,
                status: 'diproses',
                keterangan: 'Penjual menerima pesanan dan mulai memprosesnya.',
                changedBy: userId
            }, { transaction });

        });

        return res.redirect('/seller/dashboard');

    } catch (err) {
        console.error('Error menerima pesanan:', err);

        return res.status(400).send(
            'Gagal menerima pesanan: ' + err.message
        );
    }
});


// ==========================================
// TOLAK PESANAN
// ==========================================

router.post('/seller/orders/:id/reject', isPenjual, async (req, res) => {
    const db = require('../models');

    try {
        const orderId = Number(req.params.id);
        const userId = req.session.userId;

        await db.sequelize.transaction(async (transaction) => {

            // 1. Cari toko milik penjual
            const store = await db.StoreProfile.findOne({
                where: { userId },
                transaction
            });

            if (!store) {
                throw new Error('Toko tidak ditemukan.');
            }

            // 2. Kunci pesanan dan pastikan milik toko ini
            const order = await db.Order.findOne({
                where: {
                    id: orderId,
                    storeId: store.id
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!order) {
                throw new Error('Pesanan tidak ditemukan.');
            }

            if (order.status !== 'menunggu_konfirmasi') {
                throw new Error('Pesanan ini sudah pernah diproses.');
            }

            // 3. Ubah status menjadi ditolak
            await order.update({
                status: 'ditolak'
            }, { transaction });

            // 4. Simpan riwayat penolakan
            await db.OrderStatusHistory.create({
                orderId: order.id,
                status: 'ditolak',
                keterangan: 'Penjual menolak pesanan.',
                changedBy: userId
            }, { transaction });

        });

        return res.redirect('/seller/dashboard');

    } catch (err) {
        console.error('Error menolak pesanan:', err);

        return res.status(400).send(
            'Gagal menolak pesanan: ' + err.message
        );
    }
});

router.post('/seller/orders/:id/ship', isPenjual, async (req, res) => {
    const db = require('../models');

    try {
        await db.sequelize.transaction(async (transaction) => {

            // Cari toko milik penjual yang sedang login
            const store = await db.StoreProfile.findOne({
                where: {
                    userId: req.session.userId
                },
                transaction
            });

            if (!store) {
                throw new Error('Profil toko tidak ditemukan.');
            }

            // Cari dan kunci pesanan milik toko tersebut
            const order = await db.Order.findOne({
                where: {
                    id: req.params.id,
                    storeId: store.id
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!order) {
                throw new Error('Pesanan tidak ditemukan.');
            }

            // Pastikan pesanan sudah diterima dan sedang diproses
            if (order.status !== 'diproses') {
                throw new Error('Pesanan tidak dapat dikirim pada status saat ini.');
            }

            // Ubah status pesanan
            await order.update({
                status: 'dikirim'
            }, {
                transaction
            });

            // Simpan riwayat perubahan status
            await db.OrderStatusHistory.create({
                orderId: order.id,
                status: 'dikirim',
                keterangan: 'Pesanan telah dikirim oleh penjual.',
                changedBy: req.session.userId
            }, {
                transaction
            });

        });

        res.redirect('/seller/dashboard');

    } catch (err) {
        console.error('Error mengirim pesanan:', err);
        res.status(400).send('Gagal melanjutkan pesanan: ' + err.message);
    }
});

router.post('/seller/profile', isPenjual, async (req, res) => {
    try {
        const {
            nama_toko,
            nomor_telepon,
            alamat_toko,
            caption_produk
        } = req.body;

        const db = require('../models');
        const currentUserId = req.session.userId;

        const [store, created] = await db.StoreProfile.findOrCreate({
            where: { userId: currentUserId },

            defaults: {
                nama_toko,
                nomor_telepon,
                alamat_toko,
                caption_produk,
                userId: currentUserId
            }
        });

        if (!created) {
            await store.update({
                nama_toko,
                nomor_telepon,
                alamat_toko,
                caption_produk
            });
        }

        res.redirect('/seller/profile-preview');

    } catch (err) {
        console.error('Error saving store profile:', err.message);
        res.status(500).send(
            'Gagal menyimpan profil toko: ' + err.message
        );
    }
});

router.get('/seller/profile-preview', isPenjual, async (req, res) => {
    try {
        const db = require('../models');

        const store = await db.StoreProfile.findOne({
            where: { userId: req.session.userId }
        });

        if (!store) {
            return res.redirect('/seller/dashboard');
        }

        const rotis = await db.Roti.findAll({
            where: { storeId: store.id }
        });

        res.render('seller/preview', {
            store,
            rotis
        });

    } catch (err) {
        console.error('Error loading preview:', err.message);
        res.status(500).send('Server Error');
    }
});

// Tambah Produk Roti

router.post('/seller/roti/add', isPenjual, async (req, res) => {
    try {
        const {
            nama,
            kategori,
            deskripsi,
            harga,
            stok
        } = req.body;

        const db = require('../models');

        const store = await db.StoreProfile.findOne({
            where: { userId: req.session.userId }
        });

        if (!store) {
            return res.status(400).send('GAGAL: Toko belum dibuat.');
        }

        await db.Roti.create({
            nama,
            kategori,
            deskripsi,
            harga,
            stok,
            storeId: store.id
        });

        res.redirect('/seller/profile-preview');

    } catch (err) {
        console.error('Error adding roti:', err.message);
        res.status(500).send(
            'Gagal menambahkan produk roti: ' + err.message
        );
    }
});

module.exports = router;
