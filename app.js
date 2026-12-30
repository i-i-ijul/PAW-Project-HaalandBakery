
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const path = require('path');

const { sequelize } = require('./models');

// ==========================================
// IMPORT ROUTES
// ==========================================
const viewRouter = require('./routes/web');
const apiRouter = require('./routes/api');
const chatRoutes = require('./routes/chatRoutes');

// ==========================================
// TELEGRAM BOT COMMAND - LONG POLLING
// ==========================================
require('./services/telegramCommand');

// ==========================================
// INISIALISASI EXPRESS
// ==========================================
const app = express();

// Trust proxy jika dijalankan di balik reverse proxy
if (process.env.TRUST_PROXY === '1') {
    app.set('trust proxy', 1);
}

// ==========================================
// VIEW ENGINE
// ==========================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==========================================
// MIDDLEWARE
// ==========================================
app.use(express.json({
    limit: '1mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '1mb'
}));

app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// EXPRESS SESSION
// ==========================================
app.use(session({
    secret: process.env.SESSION_SECRET || 'secret-default',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24,
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production' &&
            process.env.COOKIE_SECURE === 'true'
    }
}));

// ==========================================
// HEALTH CHECK
// ==========================================
app.get('/health', (req, res) => {
    res.json({
        ok: true,
        env: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// API & CHATBOT ROUTES
// ==========================================
app.use('/api', apiRouter);
app.use('/chat', chatRoutes);

// ==========================================
// WEB ROUTES
// ==========================================
app.use('/', viewRouter);

// ==========================================
// 404 HANDLER
// ==========================================
app.use((req, res) => {
    if (
        req.originalUrl.startsWith('/api') ||
        req.originalUrl.startsWith('/chat')
    ) {
        return res.status(404).json({
            error: 'Endpoint tidak ditemukan.'
        });
    }

    return res.status(404).send('Halaman tidak ditemukan.');
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);

    if (res.headersSent) {
        return next(err);
    }

    if (
        req.originalUrl.startsWith('/api') ||
        req.originalUrl.startsWith('/chat')
    ) {
        return res.status(err.status || 500).json({
            error: err.message || 'Terjadi kesalahan pada server.'
        });
    }

    return res.status(err.status || 500).send(
        'Terjadi kesalahan pada server.'
    );
});

// ==========================================
// SERVER CONFIGURATION
// ==========================================
const PORT = process.env.PORT || 3000;

// ==========================================
// DATABASE & SERVER INITIALIZATION
// ==========================================
async function start() {
    try {
        // 1. Periksa koneksi database
        await sequelize.authenticate();
        console.log('Koneksi database berhasil.');

        // 2. Sinkronisasi model Sequelize
        if (
            process.env.DB_SYNC_ALTER === 'true' ||
            process.env.NODE_ENV !== 'production'
        ) {
            await sequelize.sync({ alter: true });
            console.log('Sync model selesai.');
        }

        // 3. Jalankan server Express
        app.listen(PORT, () => {
            console.log(`Server berjalan di http://localhost:${PORT}`);
        });

    } catch (err) {
        console.error('Gagal menjalankan aplikasi:', err);
        process.exitCode = 1;
    }
}

// ==========================================
// START APPLICATION
// ==========================================
if (require.main === module) {
    start();
}

// ==========================================
// EXPORT APP
// ==========================================
module.exports = app;
