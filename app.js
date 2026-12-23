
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
const chatRoutes = require('./chat/chatRoutes');

// ==========================================
// TELEGRAM BOT COMMAND - LONG POLLING
// ==========================================
require('./services/telegramCommand');

// ==========================================
// INISIALISASI EXPRESS
// ==========================================
const app = express();

// ==========================================
// VIEW ENGINE
// ==========================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==========================================
// MIDDLEWARE
// ==========================================
app.use(express.json());

app.use(express.urlencoded({
    extended: true
}));

app.use(express.static(
    path.join(__dirname, 'public')
));

// ==========================================
// EXPRESS SESSION
// ==========================================
app.use(session({
    secret: process.env.SESSION_SECRET || 'secret-default',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24,
        httpOnly: true
    }
}));

// ==========================================
// WEB ROUTES
// ==========================================
app.use('/', viewRouter);

// ==========================================
// API ROUTES
// ==========================================
app.use('/api', apiRouter);

// ==========================================
// CHATBOT ROUTES
// ==========================================
app.use('/chat', chatRoutes);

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
        await sequelize.sync({
            alter: true
        });

        console.log('Sync model selesai.');

        // 3. Jalankan server Express
        app.listen(PORT, () => {
            console.log(
                `Server berjalan di http://localhost:${PORT}`
            );
        });

    } catch (err) {
        console.error(
            'Gagal menjalankan aplikasi:',
            err
        );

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
