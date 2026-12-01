const config = require('../config');
const { getJson } = require('./http');
const { getCache, setCache } = require('./cache');

async function getForecast(kota, tanggal) {
  const key = 'forecast:' + kota.toLowerCase();
  let data = getCache(key);
  try {
    if (!data) {
      const url = 'https://api.openweathermap.org/data/2.5/forecast?q=' +
        encodeURIComponent(kota) + ',ID&units=metric&lang=id&appid=' + config.OPENWEATHER_KEY;
      data = await getJson(url, 5000);
      setCache(key, data, 10 * 60 * 1000); // cache 10 menit
    }
  } catch (err) {
    return { tersedia: false, pesan: 'Data cuaca belum tersedia' };
  }

  const slot = data.list.filter((i) => i.dt_txt.startsWith(tanggal));
  if (slot.length === 0) {
    return { tersedia: false, pesan: 'Prakiraan belum tersedia (maksimal 5 hari ke depan)' };
  }
  const pilih = slot.find((i) => i.dt_txt.includes('12:00:00')) || slot[0];
  return {
    tersedia: true,
    suhu: pilih.main.temp,
    kondisi: pilih.weather[0].description,
    kelembapan: pilih.main.humidity,
  };
}

module.exports = { getForecast };