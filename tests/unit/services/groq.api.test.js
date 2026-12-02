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

const { Roti } = require('../../../models');
const { generateChatResponse } = require('../../../services/groq.api');

describe('services/groq.api', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('membangun prompt dari daftar produk, memanggil Groq, dan mengembalikan teks', async () => {
    const roti = {
      nama: 'Roti Gandum',
      deskripsi: 'Segar',
      harga: 15000,
      stok: 5,
      store: { nama_toko: 'Roti Manis' },
    };
    vi.spyOn(Roti, 'findAll').mockResolvedValue([roti]);

    const client = Groq.getClient();
    client.chat.completions.create = vi.fn().mockResolvedValue({
      choices: [{ message: { content: 'Caption dari Groq' } }],
    });

    const reply = await generateChatResponse('Apa ada roti?');

    expect(reply).toBe('Caption dari Groq');
    const call = client.chat.completions.create.mock.calls[0][0];
    expect(call.model).toBe('openai/gpt-oss-120b');
    expect(call.messages[0].content).toContain('Roti Gandum');
    expect(call.messages[0].content).toContain('Rp15.000');
  });

  it('menghasilkan daftar produk kosong bila tidak ada data', async () => {
    vi.spyOn(Roti, 'findAll').mockResolvedValue([]);

    const client = Groq.getClient();
    client.chat.completions.create = vi.fn().mockResolvedValue({
      choices: [{ message: { content: 'Tidak ada produk' } }],
    });

    const reply = await generateChatResponse('Hai');

    expect(reply).toBe('Tidak ada produk');
  });
});
