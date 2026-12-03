
console.log("=== SERVER REKAYASA API KELOMPOK 4 ===");
console.log("Anggota:");
console.log("1. Winda Tessalonika       F5512520088");
console.log("2. Trifena Paembonan       F5512520090");
console.log("3. Muhammad Andi Ishak     F5512530105");
console.log("4. Dian Abdillah Melosovic F5512530112");
console.log("5. Habibi                  F5512530113");
console.log("====================================");

const http = require("http");
const https = require("https");
const url = require("url");
const fs = require("fs");
const path = require("path");
const config = require("./src/config");

const { getForecast } = require("./src/external/openWeather");
const { getHoliday } = require("./src/external/holidayApi");
const handleV2 = require("./src/routes/v2");

const { cekApiKey } = require("./src/auth/apiKey");
const { login } = require("./src/auth/login");
const { authorize, kirimError } = require("./src/auth/guard");

const { graphql, parse } = require("graphql");
const { schema, root } = require("./src/graphql/schema");

const {
  createEvent,
  getEvents,
  getEventById,
  getOrganisasi,
  getOrganisasiById,
  validateEventInput,
  updateEvent,
  deleteEvent
} = require("./src/services/eventService");

const {
  createOrganisasi,
  updateOrganisasi,
  deleteOrganisasi
} = require("./src/services/organisasiService");

const API_KEY = config.OPENWEATHER_KEY;
const PORT = config.PORT || 3000;

// =====================================
// MEMBACA REQUEST BODY
// =====================================

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", chunk => {
      body += chunk;

      if (body.length > 1000000) {
        reject(new Error("Ukuran data terlalu besar"));
        req.destroy();
      }
    });

    req.on("end", () => {
      try {
        if (!body.trim()) {
          return reject(new Error("Request body wajib diisi"));
        }

        resolve(JSON.parse(body));
      } catch (error) {
        reject(
          error.message === "Request body wajib diisi"
            ? error
            : new Error("Format JSON tidak valid")
        );
      }
    });

    req.on("error", reject);
  });
}

// =====================================
// INTEGRASI OPENWEATHER
// =====================================

function fetchWeather(city) {
  return new Promise((resolve, reject) => {
    if (!API_KEY) {
      return reject(
        new Error("API Key OpenWeather belum tersedia")
      );
    }

    const weatherUrl =
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

    https.get(weatherUrl, response => {
      let body = "";

      response.on("data", chunk => {
        body += chunk;
      });

      response.on("end", () => {
        try {
          const data = JSON.parse(body);

          if (response.statusCode !== 200) {
            return reject(
              new Error(
                data.message || "Gagal mengambil data cuaca"
              )
            );
          }

          resolve({
            temp: data.main.temp,
            condition: data.weather[0].description,
            humidity: data.main.humidity
          });

        } catch {
          reject(
            new Error("Respons OpenWeather tidak valid")
          );
        }
      });

    }).on("error", reject);
  });
}

// =====================================
// SERVER UTAMA
// =====================================

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Layani file statis frontend dari folder public/
  if (method === "GET" && (pathname === "/" || pathname === "/styles.css" || pathname === "/app.js")) {
    const fileName = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = path.join(__dirname, "public", fileName);
    const ext = path.extname(filePath);
    const mimeTypes = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "application/javascript; charset=utf-8"
    };

    if (fs.existsSync(filePath)) {
      const contentType = mimeTypes[ext] || "text/plain";
      if (pathname === "/app.js") {
        const content = fs.readFileSync(filePath, "utf8")
          .replace("__API_KEY__", process.env.API_KEY || config.API_KEY || "");
        res.writeHead(200, { "Content-Type": contentType });
        res.end(content);
        return;
      }
      res.writeHead(200, { "Content-Type": contentType });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
  }

  res.setHeader("Content-Type", "application/json");

  if (pathname.startsWith("/v1/")) {
  res.setHeader("Deprecation", "true");
  res.setHeader("Sunset", "Wed, 31 Dec 2026 23:59:59 GMT");
}

  function send(statusCode, data) {
    res.writeHead(statusCode);
    res.end(JSON.stringify(data));
  }

  try {

    // Keamanan API: Autentikasi API Key, Token Bearer, dan Otorisasi Role

    // =====================================
    // LOGIN
    // POST /login
    // =====================================

    if (pathname === "/login" && method === "POST") {
      if (!cekApiKey(req)) {
        return send(401, {
          message: "API key tidak ada atau salah"
        });
      }

      const payload = await readBody(req);
      const hasil = login(payload.username, payload.password);

      if (!hasil) {
        return send(401, {
          message: "Username atau password salah"
        });
      }

      return send(200, hasil);
    }

    // =====================================
    // GRAPHQL
    // POST /graphql
    // =====================================

    if (pathname === "/graphql" && method === "POST") {
      const payload = await readBody(req);

      if (!payload.query) {
        return send(400, {
          message: "Query GraphQL wajib diisi"
        });
      }

      let adaMutation = false; try { adaMutation = parse(payload.query).definitions.some(d => d.operation === 'mutation'); } catch {} if (adaMutation) { const auth = authorize(req, ['admin', 'panitia']); if (auth.ok === false) return kirimError(res, auth.status, auth.message); } const result = await graphql({
        schema,
        source: payload.query,
        rootValue: root,
        variableValues: payload.variables,
        operationName: payload.operationName
      });

      return send(200, result);
    }

    // =====================================
    // REST API VERSI 2
    // GET /v2/events
    // GET /v2/events?page=1&limit=2
    // =====================================

    if (pathname.startsWith("/v2/")) {
      const handled = await handleV2(req, res, parsedUrl, {
        readBody,
        getForecast,
        getHoliday
      });
      if (handled) return;
    }

    // =====================================
    // GET /v1/events
    // GET /v1/events?id=ID
    // =====================================

    if (pathname === "/v1/events" && method === "GET") {
      const id = parsedUrl.query.id;

      if (id) {
        const event = getEventById(id);

        if (!event) {
          return send(404, {
            message: "Event tidak ditemukan"
          });
        }

        return send(200, event);
      }

      return send(200, getEvents());
    }

    // =====================================
    // POST /v1/events
    // =====================================

    if (pathname === "/v1/events" && method === "POST") {
      const auth = authorize(req, ["admin", "panitia"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }

      const payload = await readBody(req);
      try {
        validateEventInput(payload);
      } catch (error) {
        return send(400, {
          message: error.message
        });
      }

      // Public API: tidak pernah melempar error, selalu mengembalikan objek
      const cuacaBaru = await getForecast(payload.lokasi_kota, payload.tanggal);
      const hariLibur = await getHoliday(payload.tanggal);

      let rekomendasi = "Data cuaca belum tersedia.";
      let weatherData = null;

      if (cuacaBaru.tersedia) {
        // Bentuk lama /v1 dipertahankan: temp, condition, humidity
        weatherData = {
          temp: cuacaBaru.suhu,
          condition: cuacaBaru.kondisi,
          humidity: cuacaBaru.kelembapan
        };

        rekomendasi = cuacaBaru.kondisi.includes("hujan")
          ? "Siapkan jas hujan atau payung!"
          : "Cuaca mendukung untuk kegiatan outdoor.";
      }

      if (hariLibur.tersedia && hariLibur.libur) {
        rekomendasi += ` Perhatian: tanggal ini hari libur (${hariLibur.nama}).`;
      }

      try {
        const newEvent = createEvent(payload, {
          cuaca: weatherData,
          rekomendasi: rekomendasi,
          hari_libur: hariLibur
        });

        return send(201, {
          message: "Event berhasil ditambahkan",
          data: newEvent
        });

      } catch (error) {
        return send(400, {
          message: error.message
        });
      }
    }

    // =====================================
    // PUT /v1/events?id=ID
    // =====================================

    if (pathname === "/v1/events" && method === "PUT") {
      const auth = authorize(req, ["admin", "panitia"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }

      const id = parsedUrl.query.id;

      if (!id) {
        return send(400, {
          message: "Parameter ID dibutuhkan"
        });
      }

      const payload = await readBody(req);

      try {
        const updatedEvent = updateEvent(id, payload);

        return send(200, {
          message: "Event berhasil diperbarui",
          data: updatedEvent
        });

      } catch (error) {
        const statusCode =
          error.message === "Event tidak ditemukan" ? 404 : 400;

        return send(statusCode, {
          message: error.message
        });
      }
    }

    // =====================================
    // DELETE /v1/events?id=ID
    // =====================================

    if (pathname === "/v1/events" && method === "DELETE") {
      const auth = authorize(req, ["admin"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }
      const id = parsedUrl.query.id;

      if (!id) {
        return send(400, {
          message: "Parameter ID dibutuhkan"
        });
      }

      try {
        deleteEvent(id);

        return send(200, {
          message: "Event berhasil dihapus"
        });

      } catch (error) {
        const statusCode =
          error.message === "Event tidak ditemukan" ? 404 : 400;

        return send(statusCode, {
          message: error.message
        });
      }
    }

    // =====================================
    // GET /v1/organisasi
    // GET /v1/organisasi?id=ID
    // =====================================

    if (pathname === "/v1/organisasi" && method === "GET") {
      const auth = authorize(req, ["admin", "panitia"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }
      const id = parsedUrl.query.id;

      if (id) {
        const organisasi = getOrganisasiById(id);

        if (!organisasi) {
          return send(404, {
            message: "Organisasi tidak ditemukan"
          });
        }

        return send(200, organisasi);
      }

      return send(200, getOrganisasi());
    }

    // =====================================
    // POST /v1/organisasi
    // =====================================

    if (pathname === "/v1/organisasi" && method === "POST") {
      const auth = authorize(req, ["admin"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }

      const payload = await readBody(req);

      try {
        const newOrganisasi = createOrganisasi(payload);

        return send(201, {
          message: "Organisasi berhasil ditambahkan",
          data: newOrganisasi
        });

      } catch (error) {
        return send(400, {
          message: error.message
        });
      }
    }

    // =====================================
    // PUT /v1/organisasi?id=ID
    // =====================================

    if (pathname === "/v1/organisasi" && method === "PUT") {
      const auth = authorize(req, ["admin"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }
      const id = parsedUrl.query.id;

      if (!id) {
        return send(400, {
          message: "Parameter ID dibutuhkan"
        });
      }

      const payload = await readBody(req);

      try {
        const updatedOrganisasi = updateOrganisasi(id, payload);

        return send(200, {
          message: "Organisasi berhasil diperbarui",
          data: updatedOrganisasi
        });

      } catch (error) {
        const statusCode =
          error.message === "Organisasi tidak ditemukan" ? 404 : 400;

        return send(statusCode, {
          message: error.message
        });
      }
    }

    // =====================================
    // DELETE /v1/organisasi?id=ID
    // =====================================

    if (pathname === "/v1/organisasi" && method === "DELETE") {
      const auth = authorize(req, ["admin"]);

      if (!auth.ok) {
        return kirimError(res, auth.status, auth.message);
      }
      const id = parsedUrl.query.id;

      if (!id) {
        return send(400, {
          message: "Parameter ID dibutuhkan"
        });
      }

      try {
        deleteOrganisasi(id);

        return send(200, {
          message: "Organisasi berhasil dihapus"
        });

      } catch (error) {
        let statusCode = 400;

        if (error.message === "Organisasi tidak ditemukan") {
          statusCode = 404;
        } else if (error.message.includes("masih digunakan")) {
          statusCode = 409;
        }

        return send(statusCode, {
          message: error.message
        });
      }
    }

    // =====================================
    // ENDPOINT TIDAK DITEMUKAN
    // =====================================

    return send(404, {
      message: "Endpoint tidak ditemukan"
    });

  } catch (error) {
    let statusCode = 500;

    if (
      error.message === "Format JSON tidak valid" ||
      error.message === "Request body wajib diisi"
    ) {
      statusCode = 400;
    }

    if (!res.headersSent) {
      return send(statusCode, {
        message: error.message || "Terjadi kesalahan pada server"
      });
    }
  }
});

// =====================================
// MENJALANKAN SERVER
// =====================================

server.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
