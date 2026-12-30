

const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
    res.render('auth/login', { error: null });
});

router.get('/login', (req, res) => {
    res.render('auth/login', { error: null });
});

router.get('/register', (req, res) => {
    res.render('auth/register', { error: null });
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).render('auth/login', {
                error: 'Email dan password wajib diisi!'
            });
        }

        const db = require('../models');

        const user = await db.User.findOne({
            where: { email }
        });

        // Validasi akun
        if (!user || user.password !== password) {
            return res.render('auth/login', {
                error: 'Email atau password salah!'
            });
        }

        // Regenerasi session untuk keamanan
        req.session.regenerate((err) => {
            if (err) {
                console.error('Error regenerasi session:', err);
                return res.status(500).send('Gagal membuat session.');
            }

            // Simpan identitas dan role pengguna
            req.session.userId = user.id;
            req.session.role = user.role;

            // Simpan session sebelum redirect
            req.session.save((saveErr) => {
                if (saveErr) {
                    console.error('Error menyimpan session:', saveErr);
                    return res.status(500).send('Gagal menyimpan session.');
                }

                // Semua pengguna diarahkan ke dashboard utama
                return res.redirect('/dashboard');
            });
        });

    } catch (err) {
        console.error('Error login:', err.message);

        res.render('auth/login', {
            error: 'Terjadi kesalahan pada server saat login.'
        });
    }
});

router.post('/register', async (req, res) => {
    try {
        const { nama, email, password, role } = req.body;
        const db = require('../models');

        const newUser = await db.User.create({
            nama,
            email,
            password,
            role: role || 'pembeli'
        });

        req.session.regenerate((err) => {
            if (err) {
                console.error('Error regenerasi session:', err);
                return res.status(500).send('Gagal membuat session.');
            }

            req.session.userId = newUser.id;
            req.session.role = newUser.role;

            req.session.save((saveErr) => {
                if (saveErr) {
                    return res.status(500).send('Gagal menyimpan session.');
                }

                if (newUser.role === 'penjual') {
                    return res.redirect('/seller/dashboard');
                }

                res.redirect('/dashboard');
            });
        });

    } catch (err) {
        console.error('Error register:', err.message);

        res.render('auth/register', {
            error: 'Terjadi kesalahan saat mendaftar, email mungkin sudah digunakan.'
        });
    }
});

router.post('/logout', (req, res) => {
    if (!req.session) {
        return res.redirect('/login');
    }

    req.session.destroy((err) => {
        if (err) {
            console.error('Error logout:', err);
            return res.status(500).send('Gagal logout.');
        }

        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

module.exports = router;
