const { getJson } = require('./http');
const { getCache, setCache } = require('./cache');

async function getHoliday(tanggal) {
  const tahun = tanggal.slice(0, 4);
  const key = 'holiday:' + tahun;
  let list = getCache(key);
  try {
    if (!list) {
      list = await getJson('https://date.nager.at/api/v3/PublicHolidays/' + tahun + '/ID', 5000);
      setCache(key, list, 24 * 60 * 60 * 1000); // cache 24 jam
    }
  } catch (err) {
    return { tersedia: false, pesan: 'Data hari libur belum tersedia' };
  }

  const h = list.find((x) => x.date === tanggal);
  return h
    ? { tersedia: true, libur: true, nama: h.localName }
    : { tersedia: true, libur: false };
}

module.exports = { getHoliday };