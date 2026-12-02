const { Roti } = require('../../../models');
const {
  getStatus,
  getAllRoti,
  getRotiById,
  createRoti,
  updateRoti,
  deleteRoti,
} = require('../../../controllers/apiController');

function createRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
}

describe('apiController', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('getStatus mengembalikan status server', () => {
    const req = {};
    const res = createRes();

    getStatus(req, res);

    expect(res.json).toHaveBeenCalledWith({ status: 'ok', message: 'Server siap' });
  });

  it('getAllRoti mengembalikan daftar produk', async () => {
    const findAll = vi.spyOn(Roti, 'findAll').mockResolvedValue([{ id: 1, nama: 'Roti' }]);
    const res = createRes();

    await getAllRoti({}, res);

    expect(findAll).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    findAll.mockRestore();
  });

  it('getRotiById mengembalikan 404 jika tidak ditemukan', async () => {
    vi.spyOn(Roti, 'findByPk').mockResolvedValue(null);
    const res = createRes();

    await getRotiById({ params: { id: '999' } }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'roti not found' });
    Roti.findByPk.mockRestore();
  });

  it('createRoti menciptakan produk', async () => {
    const product = { id: 1, nama: 'Roti', kategori: 'Roti', harga: 10000, stok: 5 };
    vi.spyOn(Roti, 'create').mockResolvedValue(product);
    const res = createRes();

    await createRoti({ body: { nama: 'Roti', kategori: 'Roti', harga: 10000, stok: 5 } }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(product);
    Roti.create.mockRestore();
  });

  it('updateRoti mengembalikan 404 jika produk tidak ditemukan', async () => {
    vi.spyOn(Roti, 'findByPk').mockResolvedValue(null);
    const res = createRes();

    await updateRoti({ params: { id: '999' }, body: { nama: 'Baru' } }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Roti ga ketemu' });
    Roti.findByPk.mockRestore();
  });

  it('deleteRoti mengembalikan 200 bila produk dihapus', async () => {
    const destroy = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(Roti, 'findByPk').mockResolvedValue({ id: 1, destroy });
    const res = createRes();

    await deleteRoti({ params: { id: '1' } }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Roti udah berhasil dihapus' });
    Roti.findByPk.mockRestore();
  });
});
