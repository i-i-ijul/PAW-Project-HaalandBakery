const MockGroqClient = class {
  constructor() {
    this.chat = { completions: { create: null } };
  }
};

let sharedClient = null;

vi.mock('groq-sdk', () => {
  const Groq = function () {
    if (!sharedClient) {
      sharedClient = new MockGroqClient();
    }
    return sharedClient;
  };

  Groq.getClient = () => sharedClient;
  Groq.resetClient = () => {
    sharedClient = new MockGroqClient();
  };

  return { Groq };
});

const { Groq } = require('groq-sdk');

const request = require('supertest');
const { Roti } = require('../../models');
const app = require('../../app');

describe('Chat API (/chat/api/chat)', () => {
  let createMock;

  beforeEach(() => {
    vi.restoreAllMocks();
    const client = Groq.getClient();
    createMock = vi.fn();
    client.chat.completions.create = createMock;
  });

  it('mengembalikan 400 jika pesan kosong', async () => {
    const res = await request(app).post('/chat/api/chat').send({ message: '   ' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('Pesan wajib diisi');
  });

  it('mengembalikan caption dari Groq bila permintaan berhasil', async () => {
    const roti = {
      id: 1,
      nama: 'Roti Gandum',
      harga: 15000,
      stok: 5,
      store: { nama_toko: 'Roti Manis' },
    };
    vi.spyOn(Roti, 'findAll').mockResolvedValue([roti]);

    createMock.mockResolvedValue({
      choices: [{ message: { content: 'Caption chatbot 🚀' } }],
    });

    const res = await request(app)
      .post('/chat/api/chat')
      .send({ message: 'Tulis caption promo roti' });

    expect(res.statusCode).toBe(200);
    expect(res.body.response).toContain('Caption chatbot');
    expect(createMock).toHaveBeenCalled();
    Roti.findAll.mockRestore();
  });

  it('mengembalikan 500 jika Groq gagal terhubung', async () => {
    const roti = {
      id: 1,
      nama: 'Roti Gandum',
      harga: 15000,
      stok: 5,
      store: { nama_toko: 'Roti Manis' },
    };
    vi.spyOn(Roti, 'findAll').mockResolvedValue([roti]);

    createMock.mockRejectedValue(new Error('connect ETIMEDOUT'));

    const res = await request(app)
      .post('/chat/api/chat')
      .send({ message: 'Tulis caption promo roti' });

    expect(res.statusCode).toBe(500);
    expect(res.body.error).toBe('Gagal hubungkan ke Groq');
    Roti.findAll.mockRestore();
  });
});

describe('Chat halaman (/chat)', () => {
  it('merender halaman chatbot', async () => {
    const res = await request(app).get('/chat');

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('Chatbot');
    expect(res.text).toContain('chat-box');
  });
});
