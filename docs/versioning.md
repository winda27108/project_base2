# Rancangan Versioning API

| Aspek | /v1 (deprecated) | /v2 (breaking change) |
|---|---|---|
| Nama event | nama_event | judul |
| Lokasi | lokasi_kota (string) | lokasi: { kota, venue } |
| Bentuk response | objek langsung | dibungkus { data, meta } |
| Operasi events | GET, POST, PUT, DELETE | GET, POST, PUT, DELETE |
| Operasi organisasi | GET, POST, PUT, DELETE | GET |
| Header | Deprecation dan Sunset | tidak ada |

## Alasan perubahan
- judul: nama yang lebih singkat dan konsisten dengan resource lain.
- lokasi sebagai objek: memungkinkan menambah venue tanpa mengubah struktur lagi.
- { data, meta }: ruang untuk informasi tambahan (versi, sumber cuaca, paginasi).

## Kebijakan Sunset
/v1 masih melayani semua operasi dengan bentuk lama, disertai header Deprecation dan Sunset, sampai tanggal pensiun (31 Desember 2026). Pengguna disarankan pindah ke /v2.