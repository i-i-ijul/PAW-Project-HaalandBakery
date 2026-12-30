const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

function normalizeHistory(history) {
    if (!Array.isArray(history)) {
        return [];
    }

    return history
        .filter(
            (item) =>
                item &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.content === 'string' &&
                item.content.trim().length > 0
        )
        .slice(-10)
        .map((item) => ({
            role: item.role,
            content: item.content.trim()
        }));
}

async function generateChatResponse(message, history = []) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        throw new Error('GROQ_API_KEY belum diatur di environment.');
    }

const messages = [
    {
        role: 'system',
        content:
            'Kamu adalah asisten AI untuk aplikasi Toko Roti. Jawab pertanyaan seputar roti, stok, dan pesanan dengan ramah dan ringkas. Jika pengguna bertanya di luar topik toko roti (seperti pengetahuan umum), jawab pertanyaan tersebut secara langsung dan akurat tanpa memaksanya menjadi promosi roti.'
    },
    ...normalizeHistory(history),
    {
        role: 'user',
        content: message
    }
];

    const res = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
            messages,
            temperature: 0.7
        })
    });

    if (!res.ok) {
        const errorBody = await res.text();
        throw new Error(`Groq API error ${res.status}: ${errorBody}`);
    }

    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? '';
}

module.exports = {
    generateChatResponse
};