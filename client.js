const http = require('http');
const readline = require('readline');

// Nanti diisi sesuai kesepakatan dengan Dian (dibaca dari lingkungan, bukan ditulis di kode)
const API_KEY = process.env.API_KEY || '';
let token = null;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Membungkus rl.question menjadi Promise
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
    const pesan = res.data && res.data.message ? res.data.message : JSON.stringify(res.data);
    console.log(`\n[GAGAL ${res.status}] ${pesan}`);
  }
}

async function login() {
  const username = await tanya('Username: ');
  const password = await tanya('Password: ');
  try {
    // Path dan field disesuaikan dengan endpoint login buatan Dian
    const res = await request({ path: '/v2/login', method: 'POST' }, { username, password });
    if (res.status === 200 && res.data.token) {
      token = res.data.token;
      console.log('\n[BERHASIL] Login sukses, token tersimpan.');
    } else {
      tampilkanHasil(res, '');
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function lihatEvents() {
  try {
    const res = await request({ path: '/v2/events', method: 'GET' });
    tampilkanHasil(res, 'Daftar acara (v2)');
  } catch (err) {
    console.error('Gagal mengambil data:', err.message);
  }
}

async function tambahEvent() {
  const nama_event = await tanya('Nama Acara: ');
  const lokasi_kota = await tanya('Lokasi Kota: ');
  const tanggal = await tanya('Tanggal (YYYY-MM-DD): ');
  try {
    const res = await request(
      { path: '/v1/events', method: 'POST' },
      { nama_event, lokasi_kota, tanggal }
    );
    tampilkanHasil(res, 'Acara ditambahkan');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function ubahEvent() {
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
  const id = await tanya('ID Acara yang dihapus: ');
  try {
    const res = await request({ path: `/v1/events?id=${encodeURIComponent(id)}`, method: 'DELETE' });
    tampilkanHasil(res, 'Acara dihapus');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

async function menu() {
  while (true) {
    console.log('\n====================================');
    console.log('      CLIENT CONSOLE - EVENT PLANNER');
    console.log('====================================');
    console.log(token ? '(Status: sudah login)' : '(Status: belum login)');
    console.log('1. Login');
    console.log('2. Lihat Semua Acara');
    console.log('3. Tambah Acara');
    console.log('4. Ubah Acara');
    console.log('5. Hapus Acara');
    console.log('6. Keluar');

    const pilihan = (await tanya('Pilih menu (1-6): ')).trim();
    if (pilihan === '1') await login();
    else if (pilihan === '2') await lihatEvents();
    else if (pilihan === '3') await tambahEvent();
    else if (pilihan === '4') await ubahEvent();
    else if (pilihan === '5') await hapusEvent();
    else if (pilihan === '6') {
      console.log('Terima kasih!');
      rl.close();
      return;
    } else console.log('Pilihan tidak valid.');
  }
}

menu();