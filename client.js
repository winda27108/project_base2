require('./src/config');
const http = require('http');
const readline = require('readline');

const API_KEY = process.env.API_KEY || '';
let token = null;
let userRole = null;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function tanya(pertanyaan) {
  return new Promise((resolve) => rl.question(pertanyaan, resolve));
}

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const headers = { ...(options.headers || {}) };
    if (API_KEY) headers['x-api-key'] = API_KEY;
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (data) headers['Content-Type'] = 'application/json';

    const req = http.request(
      { hostname: 'localhost', port: 3000, ...options, headers },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

function tampilkanHasil(res, pesanSukses) {
  if (res.status >= 200 && res.status < 300) {
    console.log(`\n[BERHASIL ${res.status}] ${pesanSukses}`);
    console.log(JSON.stringify(res.data, null, 2));
  } else {
    const pesan = (res.data && (res.data.message || res.data.error)) || JSON.stringify(res.data);
    console.log(`\n[GAGAL ${res.status}] ${pesan}`);
  }
}

function cekIzinMenu(rolesDiizinkan) {
  if (!token) {
    console.log('\n[GAGAL 401] Token tidak ada. Silakan login terlebih dahulu.');
    return false;
  }
  if (!rolesDiizinkan.includes(userRole)) {
    console.log('\n[GAGAL 403] Role tidak berhak mengakses');
    return false;
  }
  return true;
}

async function login() {
  const username = await tanya('Username: ');
  const password = await tanya('Password: ');
  try {
    const res = await request({ path: '/login', method: 'POST' }, { username, password });
    if (res.status === 200 && res.data.token) {
      token = res.data.token;
      userRole = res.data.role || null;
      console.log(`\n[BERHASIL] Login sukses (role: ${userRole || '-'}), token tersimpan.`);
    } else {
      tampilkanHasil(res, '');
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function lihatEvents() {
  try {
    const resEvent = await request({ path: '/v2/events?limit=20', method: 'GET' });
    const resOrg = await request({ path: '/v1/organisasi', method: 'GET' });

    const daftarOrg = Array.isArray(resOrg.data)
      ? resOrg.data
      : (resOrg.data && Array.isArray(resOrg.data.data) ? resOrg.data.data : []);

    if (resEvent.status >= 200 && resEvent.status < 300 && Array.isArray(resEvent.data.data)) {
      resEvent.data.data = resEvent.data.data.map((ev) => {
        const orgCocok = daftarOrg.find((o) => Number(o.id) === Number(ev.organisasi_id));
        return {
          ...ev,
          nama_organisasi: orgCocok ? orgCocok.nama_organisasi : null
        };
      });
    }

    tampilkanHasil(resEvent, 'Daftar acara (v2)');
  } catch (err) {
    console.error('Gagal mengambil data:', err.message);
  }
}

async function tambahEvent() {
  if (!cekIzinMenu(['admin', 'panitia'])) return;

  const nama_event = await tanya('Nama Acara: ');
  const lokasi_kota = await tanya('Lokasi Kota: ');
  const tanggal = await tanya('Tanggal (YYYY-MM-DD): ');

  const resOrg = await request({ path: '/v1/organisasi', method: 'GET' });
  const daftarOrg = Array.isArray(resOrg.data)
    ? resOrg.data
    : (resOrg.data && Array.isArray(resOrg.data.data) ? resOrg.data.data : []);

  console.log('\n--- Pilih Organisasi ---');
  if (daftarOrg.length > 0) {
    daftarOrg.forEach((o) => {
      console.log(`${o.id}. ${o.nama_organisasi} (${o.fakultas || '-'})`);
    });
  } else {
    console.log('(Daftar organisasi kosong)');
  }

  const orgInput = await tanya('Pilih ID Organisasi (opsional, tekan Enter jika kosong): ');

  const dataBaru = { nama_event, lokasi_kota, tanggal };
  let namaOrgDipilih = null;

  if (orgInput.trim() !== '') {
    const idOrg = Number(orgInput.trim());
    dataBaru.organisasi_id = idOrg;
    const ditemukan = daftarOrg.find((o) => Number(o.id) === idOrg);
    if (ditemukan) namaOrgDipilih = ditemukan.nama_organisasi;
  }

  try {
    const res = await request({ path: '/v1/events', method: 'POST' }, dataBaru);
    if (res.status >= 200 && res.status < 300 && res.data && res.data.data) {
      res.data.data.nama_organisasi = namaOrgDipilih;
    }
    tampilkanHasil(res, 'Acara ditambahkan');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function ubahEvent() {
  if (!cekIzinMenu(['admin', 'panitia'])) return;

  const id = await tanya('ID Acara yang diubah: ');
  const nama_event = await tanya('Nama Acara baru (kosongkan jika tidak diubah): ');
  const lokasi_kota = await tanya('Lokasi Kota baru (kosongkan jika tidak diubah): ');
  const tanggal = await tanya('Tanggal baru YYYY-MM-DD (kosongkan jika tidak diubah): ');

  const perubahan = {};
  if (nama_event) perubahan.nama_event = nama_event;
  if (lokasi_kota) perubahan.lokasi_kota = lokasi_kota;
  if (tanggal) perubahan.tanggal = tanggal;

  try {
    const res = await request(
      { path: `/v1/events?id=${encodeURIComponent(id)}`, method: 'PUT' },
      perubahan
    );
    tampilkanHasil(res, 'Acara diperbarui');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function hapusEvent() {
  if (!cekIzinMenu(['admin'])) return;

  const id = await tanya('ID Acara yang dihapus: ');
  try {
    const res = await request({ path: `/v1/events?id=${encodeURIComponent(id)}`, method: 'DELETE' });
    tampilkanHasil(res, 'Acara dihapus');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function lihatOrganisasi() {
  if (!cekIzinMenu(['admin', 'panitia'])) return;

  try {
    const res = await request({ path: '/v1/organisasi', method: 'GET' });
    tampilkanHasil(res, 'Daftar organisasi');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function tambahOrganisasi() {
  if (!cekIzinMenu(['admin'])) return;

  const nama_organisasi = await tanya('Nama Organisasi: ');
  const fakultas = await tanya('Fakultas: ');
  const universitas = await tanya('Universitas: ');
  try {
    const res = await request(
      { path: '/v1/organisasi', method: 'POST' },
      { nama_organisasi, fakultas, universitas }
    );
    tampilkanHasil(res, 'Organisasi ditambahkan');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function ubahOrganisasi() {
  if (!cekIzinMenu(['admin'])) return;

  const id = await tanya('ID Organisasi yang diubah: ');
  const nama_organisasi = await tanya('Nama Organisasi baru (kosongkan jika tidak diubah): ');
  const fakultas = await tanya('Fakultas baru (kosongkan jika tidak diubah): ');
  const universitas = await tanya('Universitas baru (kosongkan jika tidak diubah): ');

  const perubahan = {};
  if (nama_organisasi) perubahan.nama_organisasi = nama_organisasi;
  if (fakultas) perubahan.fakultas = fakultas;
  if (universitas) perubahan.universitas = universitas;

  try {
    const res = await request(
      { path: `/v1/organisasi?id=${encodeURIComponent(id)}`, method: 'PUT' },
      perubahan
    );
    tampilkanHasil(res, 'Organisasi diperbarui');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function hapusOrganisasi() {
  if (!cekIzinMenu(['admin'])) return;

  const id = await tanya('ID Organisasi yang dihapus: ');
  try {
    const res = await request({
      path: `/v1/organisasi?id=${encodeURIComponent(id)}`,
      method: 'DELETE'
    });
    tampilkanHasil(res, 'Organisasi dihapus');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function menu() {
  while (true) {
    console.log('\n====================================');
    console.log('      CLIENT CONSOLE - EVENT PLANNER');
    console.log('====================================');
    console.log(token ? `(Status: sudah login sebagai ${userRole})` : '(Status: belum login)');
    console.log('1. Login');
    console.log('2. Lihat Semua Acara');
    console.log('3. Tambah Acara');
    console.log('4. Ubah Acara');
    console.log('5. Hapus Acara');
    console.log('6. Lihat Semua Organisasi');
    console.log('7. Tambah Organisasi');
    console.log('8. Ubah Organisasi');
    console.log('9. Hapus Organisasi');
    console.log('10. Keluar');

    const pilihan = (await tanya('Pilih menu (1-10): ')).trim();
    if (pilihan === '1') await login();
    else if (pilihan === '2') await lihatEvents();
    else if (pilihan === '3') await tambahEvent();
    else if (pilihan === '4') await ubahEvent();
    else if (pilihan === '5') await hapusEvent();
    else if (pilihan === '6') await lihatOrganisasi();
    else if (pilihan === '7') await tambahOrganisasi();
    else if (pilihan === '8') await ubahOrganisasi();
    else if (pilihan === '9') await hapusOrganisasi();
    else if (pilihan === '10') {
      console.log('Terima kasih!');
      rl.close();
      return;
    } else console.log('Pilihan tidak valid.');
  }
}

menu();
