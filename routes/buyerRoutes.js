const { isPembeli } = require('../middlewares/roleMiddleware');

const express = require('express');
const router = express.Router();

router.get('/buyer/orders', isPembeli, async (req, res) => {
    try {
        const db = require('../models');

        const orders = await db.Order.findAll({
            where: {
                buyerId: req.session.userId
            },

            include: [
                {
                    model: db.StoreProfile,
                    as: 'store',
                    attributes: ['id', 'nama_toko']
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
                },
                {
                    model: db.OrderStatusHistory,
                    as: 'statusHistories',
                    separate: true,
                    order: [['createdAt', 'ASC']],
                    attributes: [
                        'id',
                        'status',
                        'keterangan',
                        'createdAt'
                    ]
                }
            ],

            order: [['createdAt', 'DESC']]
        });

        res.render('buyer/orders', {
            orders
        });

    } catch (err) {
        console.error('Error memuat pesanan pembeli:', err);

        res.status(500).send(
            'Gagal memuat pesanan: ' + err.message
        );
    }
});

router.post('/buyer/orders/:id/received', async (req, res) => {
    const db = require('../models');

    // Pastikan pengguna adalah pembeli yang sudah login
    if (!req.session.userId || req.session.role !== 'pembeli') {
        return res.status(403).send('Akses hanya untuk pembeli.');
    }

    try {
        await db.sequelize.transaction(async (transaction) => {

            // Cari pesanan milik pembeli yang sedang login
            const order = await db.Order.findOne({
                where: {
                    id: req.params.id,
                    buyerId: req.session.userId
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!order) {
                throw new Error('Pesanan tidak ditemukan.');
            }

            // Pastikan pesanan memang sudah dikirim
            if (order.status !== 'dikirim') {
                throw new Error('Pesanan belum berstatus dikirim.');
            }

            // Ubah status menjadi selesai
            await order.update({
                status: 'selesai'
            }, {
                transaction
            });

            // Simpan riwayat perubahan status
            await db.OrderStatusHistory.create({
                orderId: order.id,
                status: 'selesai',
                keterangan: 'Pembeli mengonfirmasi bahwa pesanan sudah sampai.',
                changedBy: req.session.userId
            }, {
                transaction
            });

        });

        res.redirect('/dashboard');

    } catch (err) {
        console.error('Error konfirmasi pesanan:', err);
        res.status(400).send('Gagal mengonfirmasi pesanan: ' + err.message);
    }
});

module.exports = router;
