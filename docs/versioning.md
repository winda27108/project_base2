# Rancangan Versioning API

| Aspek | /v1 (deprecated) | /v2 (breaking change) |
|---|---|---|
| Nama event | nama_event | judul |
| Lokasi | lokasi_kota (string) | lokasi: { kota, venue } |
| Bentuk response | objek langsung | dibungkus { data, meta } |
| Operasi | hanya GET | GET, POST, PUT, DELETE |
| Header | Sunset: <tanggal pensiun> | tidak ada |

## Alasan perubahan
- judul: nama yang lebih singkat dan konsisten dengan resource lain.
- lokasi sebagai objek: memungkinkan menambah venue tanpa mengubah struktur lagi.
- { data, meta }: ruang untuk informasi tambahan (cuaca, hari libur, paginasi).

## Kebijakan Sunset
/v1 tetap melayani GET dengan bentuk lama dan header Sunset sampai tanggal pensiun.