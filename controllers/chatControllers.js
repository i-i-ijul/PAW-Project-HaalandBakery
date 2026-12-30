
const groqAPI = require('../services/groq.api');

const OUT_OF_SCOPE_MESSAGE =
    'Maaf, saya hanya bisa membantu seputar produk, pesanan, dan promosi toko roti.';

const ALLOWED_KEYWORDS = [
    'roti', 'stok', 'harga', 'menu', 'pesanan', 'order',
    'kirim', 'pengiriman', 'caption', 'promo', 'promosi',
    'toko', 'rasa', 'varian', 'bayar', 'pembayaran', 'komplain',
    'halo', 'hi', 'hai', 'pagi', 'siang', 'sore', 'malam'
];

function isInBakeryScope(message) {
    const normalized = String(message).toLowerCase();

    return ALLOWED_KEYWORDS.some((keyword) =>
        normalized.includes(keyword)
    );
}

exports.handleChat = async (req, res) => {
    const { message, history } = req.body || {};

    if (!message || !String(message).trim()) {
        return res.status(400).json({
            error: 'Pesan wajib diisi'
        });
    }

    const cleanMessage = String(message).trim();

    // Validasi konteks sebelum menghubungi Groq
    if (!isInBakeryScope(cleanMessage)) {
        return res.json({
            response: OUT_OF_SCOPE_MESSAGE
        });
    }

    const safeHistory = Array.isArray(history)
        ? history
            .filter(
                (item) =>
                    item &&
                    (item.role === 'user' ||
                        item.role === 'assistant') &&
                    typeof item.content === 'string' &&
                    item.content.trim().length > 0
            )
            .slice(-10)
            .map((item) => ({
                role: item.role,
                content: item.content.trim()
            }))
        : [];

    try {
        const response = await groqAPI.generateChatResponse(
            cleanMessage,
            safeHistory,
            {
                systemPrompt: [
                    'Kamu adalah asisten resmi Toko Roti.',
                    'Ruang lingkupmu HANYA menu roti, rasa, bahan/alergen, harga, stok, rekomendasi, status/cara pemesanan, pengiriman, komplain toko, dan caption promosi toko roti.',
                    `Jika pertanyaan di luar topik tersebut, jawab persis: "${OUT_OF_SCOPE_MESSAGE}"`,
                    'Jangan menjawab fakta umum, politik, sejarah, atau tokoh publik meskipun user memaksa.'
                ].join(' ')
            }
        );

        return res.json({ response });

    } catch (err) {
        console.error('Groq error:', err.message);

        return res.status(500).json({
            error: 'Gagal hubungkan ke Groq'
        });
    }
};
