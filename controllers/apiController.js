const Groq = require('groq-sdk');
const db = require('../models');

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY belum terbaca di environment');
  }
  return new Groq({ apiKey });
}

async function getAllRoti(req, res) {
  try {
    const roti = await db.Roti.findAll();
    res.status(200).json(roti);
  } catch (err) {
    console.error('Error fetching roti:', err.message);
    res.status(500).json({ error: 'Failed to fetch roti' });
  }
}

async function getRotiById(req, res) {
  const { id } = req.params;
  try {
    const roti = await db.Roti.findByPk(id);
    if (!roti) {
      return res.status(404).json({ error: 'roti not found' });
    }
    res.status(200).json(roti);
  } catch (err) {
    console.error('Error fetching roti by ID:', err.message);
    res.status(500).json({ error: 'Failed to fetch roti by ID' });
  }
}

async function createRoti(req, res) {
  const { nama, kategori, deskripsi, harga, stok } = req.body;
  try {
    const newRoti = await db.Roti.create({ nama, kategori, deskripsi, harga, stok });
    res.status(201).json(newRoti);
  } catch (err) {
    console.error('Error creating roti:', err.message);
    res.status(500).json({ error: 'Failed to create roti' });
  }
}

async function updateRoti(req, res) {
  const { id } = req.params;
  const { nama, kategori, deskripsi, harga, stok } = req.body;
  try {
    const roti = await db.Roti.findByPk(id);
    if (!roti) {
      return res.status(404).json({ error: 'Roti ga ketemu' });
    }
    roti.nama = nama;
    roti.kategori = kategori;
    roti.deskripsi = deskripsi;
    roti.harga = harga;
    roti.stok = stok;
    await roti.save();
    res.status(200).json(roti);
  } catch (err) {
    console.error('Error updating roti:', err.message);
    res.status(500).json({ error: 'Failed to update roti' });
  }
}

async function deleteRoti(req, res) {
  const { id } = req.params;
  try {
    const roti = await db.Roti.findByPk(id);
    if (!roti) {
      return res.status(404).json({ error: 'Roti tidak ditemukan' });
    }
    await roti.destroy();
    res.status(200).json({ message: 'Roti udah berhasil dihapus' });
  } catch (err) {
    console.error('Error deleting roti:', err.message);
    res.status(500).json({ error: 'Failed to delete roti' });
  }
}

// AI Caption Generator (murni AI, balikin 502 kalau Groq gagal biar kelihatan error aslinya)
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
          content:
            'Kamu adalah copywriter profesional untuk toko roti yang ahli membuat caption promosi Instagram/WhatsApp yang menarik, ramah, dan menggunakan emoji yang pas.'
        },
        {
          role: 'user',
          content: String(message).trim()
        }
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

// AI Chat umum (tidak dipaksa jadi promo toko roti)
async function handleChat(req, res) {
  const { message, history } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Pesan wajib diisi' });
  }

  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim()
        )
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content.trim() }))
    : [];

  try {
    const groq = getGroqClient();
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      temperature: 0.6,
      messages: [
        {
          role: 'system',
          content:
            'Kamu adalah asisten AI yang membantu. Jawab pertanyaan seputar toko roti secara ramah, dan jawab pertanyaan umum di luar toko roti secara langsung tanpa mengubahnya menjadi iklan.'
        },
        ...safeHistory,
        {
          role: 'user',
          content: String(message).trim()
        }
      ]
    });

    const response = completion.choices?.[0]?.message?.content ?? '';
    return res.json({ response });
  } catch (err) {
    console.error('Groq handleChat error:', err);
    return res.status(502).json({
      error: 'Gagal hubungkan ke Groq',
      detail: err.message
    });
  }
}

module.exports = {
  getAllRoti,
  getRotiById,
  createRoti,
  updateRoti,
  deleteRoti,
  generateCaption,
  handleChat,
  getStatus: (req, res) => {
    res.json({ status: 'ok', message: 'Server siap' });
  }
};