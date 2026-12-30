function isPenjual(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    if (req.session.role !== 'penjual') {
        return res.status(403).send('Akses ditolak: Halaman ini khusus untuk Penjual.');
    }
    next();
}

function isPembeli(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    if (req.session.role !== 'pembeli') {
        return res.status(403).send('Akses ditolak: Fitur ini khusus untuk Pembeli.');
    }
    next();
}

module.exports = { isPenjual, isPembeli };
