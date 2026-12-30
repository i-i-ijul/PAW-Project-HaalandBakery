const Groq = require('groq-sdk');

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY belum terbaca di environment');
  return new Groq({ apiKey });
}

async function generateCaption(req, res) {
  const { message } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Pesan tidak boleh kosong' });
  }

  try {
    const groq = getGroqClient();
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      temperature: 0.7,
      messages: [
        {
          role: 'system',
          content: 'Kamu adalah copywriter profesional untuk toko roti yang ahli membuat caption promosi Instagram/WhatsApp yang menarik, ramah, dan menggunakan emoji yang pas.'
        },
        { role: 'user', content: String(message).trim() }
      ]
    });
    const response = completion.choices?.[0]?.message?.content ?? '';
    return res.json({ response });
  } catch (err) {
    console.error('Groq generateCaption error:', err);
    return res.status(502).json({
      error: 'Gagal menghasilkan caption dari Groq',
      detail: err.message
    });
  }
}

module.exports = { generateCaption };
