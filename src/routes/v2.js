const { authorize, kirimError } = require("../auth/guard");
const {
  getEvents, getEventById, getOrganisasi, getOrganisasiById,
  validateEventInput, createEvent, updateEvent, deleteEvent
} = require("../services/eventService");

function toV2(e) {
  return {
    id: e.id,
    judul: e.nama_event,
    lokasi: { kota: e.lokasi_kota, venue: null },
    tanggal: e.tanggal,
    organisasi_id: e.organisasi_id ?? null,
    cuaca: e.cuaca ?? null,
    hari_libur: e.hari_libur ?? null,
    rekomendasi: e.rekomendasi
  };
}

// judul -> nama_event, lokasi.kota -> lokasi_kota (hanya field yang dikirim)
function fromV2(b) {
  const out = {};
  if (b.judul !== undefined) out.nama_event = b.judul;
  if (b.lokasi && b.lokasi.kota !== undefined) out.lokasi_kota = b.lokasi.kota;
  if (b.tanggal !== undefined) out.tanggal = b.tanggal;
  if (b.organisasi_id !== undefined) out.organisasi_id = b.organisasi_id;
  return out;
}

const metaDasar = { version: "v2", sumber_cuaca: "OpenWeather" };

async function handleV2(req, res, parsedUrl, deps) {
  const { readBody, getForecast, getHoliday } = deps;
  const pathname = parsedUrl.pathname;
  const method = req.method;
  const id = parsedUrl.query.id;

  function send(status, data) {
    res.writeHead(status);
    res.end(JSON.stringify(data));
  }

  function guard(roles) {
    const auth = authorize(req, roles);
    if (!auth.ok) {
      kirimError(res, auth.status, auth.message);
      return false;
    }
    return true;
  }

  // ---------- /v2/events ----------
  if (pathname === "/v2/events") {
    if (method === "GET") {
      if (id) {
        const e = getEventById(id);
        if (!e) return send(404, { message: "Event tidak ditemukan" }), true;
        return send(200, { data: toV2(e), meta: metaDasar }), true;
      }
      const page = Math.max(1, Number(parsedUrl.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(parsedUrl.query.limit) || 10));
      const all = getEvents();
      const start = (page - 1) * limit;
      send(200, {
        data: all.slice(start, start + limit).map(toV2),
        meta: {
          ...metaDasar,
          pagination: { page, limit, total: all.length, total_pages: Math.ceil(all.length / limit) }
        }
      });
      return true;
    }

    if (method === "POST") {
      if (!guard(["admin", "panitia"])) return true;
      const input = fromV2(await readBody(req));
      try { validateEventInput(input); }
      catch (err) { return send(400, { message: err.message }), true; }

      const cuacaBaru = await getForecast(input.lokasi_kota, input.tanggal);
      const hariLibur = await getHoliday(input.tanggal);
      let cuaca = null;
      let rekomendasi = "Data cuaca belum tersedia.";
      if (cuacaBaru.tersedia) {
        cuaca = { temp: cuacaBaru.suhu, condition: cuacaBaru.kondisi, humidity: cuacaBaru.kelembapan };
        rekomendasi = cuacaBaru.kondisi.includes("hujan")
          ? "Siapkan jas hujan atau payung!"
          : "Cuaca mendukung untuk kegiatan outdoor.";
      }
      if (hariLibur.tersedia && hariLibur.libur) {
        rekomendasi += ` Perhatian: tanggal ini hari libur (${hariLibur.nama}).`;
      }
      try {
        const e = createEvent(input, { cuaca, rekomendasi, hari_libur: hariLibur });
        return send(201, { data: toV2(e), meta: metaDasar }), true;
      } catch (err) { return send(400, { message: err.message }), true; }
    }

    if (method === "PUT") {
      if (!guard(["admin"])) return true;
      if (!id) return send(400, { message: "Parameter ID dibutuhkan" }), true;
      const input = fromV2(await readBody(req));
      try {
        const e = updateEvent(id, input);
        return send(200, { data: toV2(e), meta: metaDasar }), true;
      } catch (err) {
        return send(err.message === "Event tidak ditemukan" ? 404 : 400, { message: err.message }), true;
      }
    }

    if (method === "DELETE") {
      if (!guard(["admin"])) return true;
      if (!id) return send(400, { message: "Parameter ID dibutuhkan" }), true;
      try {
        deleteEvent(id);
        return send(200, { message: "Event berhasil dihapus" }), true;
      } catch (err) {
        return send(err.message === "Event tidak ditemukan" ? 404 : 400, { message: err.message }), true;
      }
    }
  }

  // ---------- /v2/organisasi (hanya GET) ----------
  if (pathname === "/v2/organisasi" && method === "GET") {
    if (id) {
      const o = getOrganisasiById(id);
      if (!o) return send(404, { message: "Organisasi tidak ditemukan" }), true;
      return send(200, { data: o, meta: { version: "v2" } }), true;
    }
    return send(200, { data: getOrganisasi(), meta: { version: "v2" } }), true;
  }

  return false;
}

module.exports = handleV2;