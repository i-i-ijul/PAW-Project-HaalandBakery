- Bukti chatbot hanya bisa menjawab pertanyaan seputar roti:
  - Ketika ditanya soal roti:
    
    <img width="304" height="382" alt="image" src="https://github.com/user-attachments/assets/261badff-bdf7-4adc-9201-7b4eb14ac544" />
  - Ketika ditanya diluar dari seputar roti:
    
    <img width="318" height="285" alt="image" src="https://github.com/user-attachments/assets/37c2ff70-106b-45f3-b35c-43f76c3724d9" />


## Struktur Proyek

Aplikasi menggunakan Express.js, EJS, Sequelize, PostgreSQL, Groq AI, dan Telegram Bot.

### Struktur utama

- `config/`: konfigurasi database, Groq, Telegram, dan aplikasi.
- `controllers/`: handler untuk produk, AI, chatbot, dan halaman utama.
- `middlewares/`: middleware otorisasi berdasarkan role pengguna.
- `models/`: model Sequelize dan relasi database.
- `routes/`: pemetaan endpoint web, API, chatbot, pembeli, penjual, dan toko.
- `services/`: integrasi layanan eksternal seperti Groq dan Telegram.
- `views/`: template EJS yang dikelompokkan berdasarkan area aplikasi.
- `tests/`: pengujian unit, integrasi, fixture, dan probe.
- `logs/`: dokumentasi/log aplikasi.
- `archive/`: salinan file lama yang dipertahankan sebagai referensi selama refactoring.

### Komposisi routing

`app.js` memasang satu router utama dari `routes/index.js`. Router utama menggabungkan API pada prefix `/api`, chatbot pada prefix `/chat`, dan halaman web pada root.

### Endpoint penting yang dipertahankan

- `GET /health`
- `GET /api/status`
- `GET /api/produk`
- `POST /api/chat`
- `POST /api/caption`
- `GET /chat`
- `POST /chat/api/chat`

File lama tetap dipertahankan selama proses penataan untuk menjaga kompatibilitas dan referensi.
