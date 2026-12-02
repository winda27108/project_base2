# Event API Untad (Kelompok 4)

API agenda kegiatan himpunan/jurusan Fakultas Teknik Universitas Tadulako, dilengkapi data cuaca dari OpenWeather. Dibangun dengan Node.js murni (modul `http`, tanpa framework). Paket tambahan hanya `graphql`.

## Anggota
| Nama | Stambuk |
|---|---|
| Winda Tessalonika | F5512520088 |
| Trifena Paembonan | F5512520090 |
| Muhammad Andi Ishak | F5512530105 |
| Dian Abdillah Melosovic | F5512530112 |
| Habibi | F5512530113 |

## Persyaratan
- Node.js 22 atau lebih baru
- Git
- Postman (untuk pengujian)

## Cara menjalankan
1. Clone repository:
   ```
   git clone https://github.com/winda27108/project_base2.git
   cd project_base2
   ```
2. Salin `.env.example` menjadi `.env`, lalu isi nilainya:
   ```
   OPENWEATHER_KEY=isi_key_openweather
   API_KEY=isi_api_key_server
   TOKEN_SECRET=isi_rahasia_panjang
   PORT=3000
   ```
   File `.env` berisi rahasia dan tidak ikut repository.
3. Pasang dependensi:
   ```
   npm install
   ```
4. Jalankan server:
   ```
   node server.js
   ```
5. Server berjalan di http://localhost:3000

## Keamanan
- Header `x-api-key` berisi nilai `API_KEY` dari `.env`.
- Login lewat `POST /login` (body `username` dan `password`) menghasilkan token Bearer yang berlaku 3600 detik.
- Token dikirim lewat header `Authorization: Bearer <token>`.
- Role: `admin` dan `panitia`. Respons 401 untuk kredensial tidak valid, 403 untuk role yang tidak berhak.

## Endpoint
| Method | Path | Keterangan |
|---|---|---|
| POST | `/login` | Login, mendapat token |
| GET, POST, PUT, DELETE | `/v2/events` | Daftar event dengan paginasi (`page`, `limit`) |
| GET, POST, PUT, DELETE | `/v1/events` | Event (deprecated, header `Sunset`) |
| GET, POST, PUT, DELETE | `/v1/organisasi` | Organisasi (deprecated) |
| GET | `/v2/organisasi` | Daftar organisasi |
| POST | `/graphql` | Query dan mutation GraphQL |

## Versioning
`/v1` ditandai deprecated dengan header `Deprecation` dan `Sunset`. Gunakan `/v2`. Rancangan perbedaan versi ada di `docs/versioning.md`.

## Dokumentasi dan pengujian
- Dokumentasi API: `openapi.yaml` (buka di https://editor.swagger.io).
- Pengujian: koleksi Postman ada di folder `postman`, dijalankan lewat Collection Runner.
- Client console: `node client.js`.

## Alur Git
Setiap fitur dikerjakan di branch sendiri, lalu digabung ke `main` lewat Pull Request.