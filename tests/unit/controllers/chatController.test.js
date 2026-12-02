const { handleChat } = require('../../../controllers/chatControllers');
const groqAPI = require('../../../services/groq.api');

describe('chatControllers.handleChat', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('mengembalikan 400 jika pesan kosong', async () => {
    const req = { body: { message: '   ' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };

    await handleChat(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Pesan wajib diisi' });
  });

  it('mengembalikan response dari Groq untuk pesan valid', async () => {
    const generateChatResponse = groqAPI.generateChatResponse;
    vi.spyOn(groqAPI, 'generateChatResponse').mockResolvedValue('Caption bot 🚀');

    const req = { body: { message: 'Tulis caption promo' } };
    const res = { json: vi.fn() };

    await handleChat(req, res);

    expect(groqAPI.generateChatResponse).toHaveBeenCalledWith('Tulis caption promo', undefined);
    expect(res.json).toHaveBeenCalledWith({ response: 'Caption bot 🚀' });
  });

  it('mengembalikan 500 jika Groq gagal dipanggil', async () => {
    const generateChatResponse = groqAPI.generateChatResponse;
    vi.spyOn(groqAPI, 'generateChatResponse').mockRejectedValue(new Error('timeout'));

    const req = { body: { message: 'Tulis caption promo' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };

    await handleChat(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Gagal hubungkan ke Groq' });
  });
});
