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

console.error('DEBUG groq-sdk module =', require('groq-sdk'));
console.error('DEBUG require.cache.groq-sdk keys =', Object.keys(require.cache['groq-sdk'] || {}));
const request = require('supertest');
const { Roti } = require('../../models');
const app = require('../../app');
const { product } = require('../fixtures/products');

describe('API Produk (Roti)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/status', () => {
    it('mengembalikan status ok', async () => {
      const res = await request(app).get('/api/status');
      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({ status: 'ok', message: 'Server siap' });
    });
  });

  describe('GET /api/produk', () => {
    it('mengembalikan daftar produk', async () => {
      vi.spyOn(Roti, 'findAll').mockResolvedValue([product]);

      const res = await request(app).get('/api/produk');

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual([product]);
      Roti.findAll.mockRestore();
    });

    it('mengembalikan 500 jika gagal mengambil data', async () => {
      const findAll = vi
        .spyOn(Roti, 'findAll')
        .mockRejectedValue(new Error('db down'));

      const res = await request(app).get('/api/produk');

      expect(res.statusCode).toBe(500);
      expect(res.body.error).toContain('Failed to fetch');
      findAll.mockRestore();
    });
  });

  describe('GET /api/produk/:id', () => {
    it('mengembalikan produk sesuai id', async () => {
      vi.spyOn(Roti, 'findByPk').mockResolvedValue(product);

      const res = await request(app).get('/api/produk/1');

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual(product);
      Roti.findByPk.mockRestore();
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Roti, 'findByPk').mockResolvedValue(null);

      const res = await request(app).get('/api/produk/999');

      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe('roti not found');
      Roti.findByPk.mockRestore();
    });
  });

  describe('POST /api/produk', () => {
    it('menciptakan produk baru', async () => {
      vi.spyOn(Roti, 'create').mockResolvedValue(product);

      const res = await request(app)
        .post('/api/produk')
        .send({
          nama: 'Roti Gandum',
          kategori: 'Roti',
          deskripsi: 'Segar',
          harga: 15000,
          stok: 20,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toEqual(product);
      Roti.create.mockRestore();
    });

    it('mengembalikan 500 jika gagal menyimpan produk', async () => {
      vi.spyOn(Roti, 'create').mockRejectedValue(new Error('db constraint'));

      const res = await request(app)
        .post('/api/produk')
        .send({
          nama: 'Roti Gandum',
          kategori: 'Roti',
          deskripsi: 'Segar',
          harga: 15000,
          stok: 20,
        });

      expect(res.statusCode).toBe(500);
      expect(res.body.error).toContain('Failed to create');
      Roti.create.mockRestore();
    });
  });

  describe('PUT /api/produk/:id', () => {
    it('mengupdate produk yang ditemukan', async () => {
      const find = vi
        .spyOn(Roti, 'findByPk')
        .mockResolvedValue({ ...product, save: vi.fn().mockResolvedValue({}) });

      const res = await request(app)
        .put('/api/produk/1')
        .send({ nama: 'Roti Gandum Baru' });

      expect(res.statusCode).toBe(200);
      expect(res.body.nama).toBe('Roti Gandum Baru');
      find.mockRestore();
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Roti, 'findByPk').mockResolvedValue(null);

      const res = await request(app).put('/api/produk/999').send({ nama: 'X' });

      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe('Roti ga ketemu');
      Roti.findByPk.mockRestore();
    });
  });

  describe('DELETE /api/produk/:id', () => {
    it('menghapus produk yang ditemukan', async () => {
      const destroy = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(Roti, 'findByPk').mockResolvedValue({ ...product, destroy });

      const res = await request(app).delete('/api/produk/1');

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toBe('Roti udah berhasil dihapus');
      Roti.findByPk.mockRestore();
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Roti, 'findByPk').mockResolvedValue(null);

      const res = await request(app).delete('/api/produk/999');

      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe('Roti udah berhasil dihapus');
      Roti.findByPk.mockRestore();
    });
  });
});

describe('API Chat /api/chat (caption)', () => {
  let createMock;

  beforeEach(() => {
    vi.restoreAllMocks();
    const client = Groq.getClient();
    createMock = vi.fn();
    client.chat.completions.create = createMock;
  });

  it('mengembalikan 400 jika tanpa pesan', async () => {
    const res = await request(app).post('/api/chat').send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('Pesan tidak boleh kosong');
  });

  it('mengembalikan caption dari Groq bila model berhasil dipanggil', async () => {
    createMock.mockResolvedValue({
      choices: [{ message: { content: 'Caption promo hari ini 🚀' } }],
    });

    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Tulis caption promo roti' });

    expect(res.statusCode).toBe(200);
    expect(res.body.response).toContain('Caption promo hari ini');
  });

  it('menggunakan template lokal bila Groq gagal (model deprecated)', async () => {
    createMock.mockRejectedValue(new Error('404 ModelNotFound'));

    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Tulis caption promo roti' });

    expect(res.statusCode).toBe(200);
    expect(res.body.response).toContain('Promo Spesial Hari Ini');
    expect(res.body.response).toContain('Roti');
  });
});
