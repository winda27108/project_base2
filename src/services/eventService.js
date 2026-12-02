
const fs = require("fs");
const path = require("path");

const EVENTS_FILE = path.join(__dirname, "..", "data", "events.json");
const ORGANISASI_FILE = path.join(__dirname, "..", "data", "organisasi.json");

// Membaca seluruh data event
function getEvents() {
    return JSON.parse(fs.readFileSync(EVENTS_FILE, "utf8"));
}

// Membaca seluruh data organisasi
function getOrganisasi() {
    return JSON.parse(fs.readFileSync(ORGANISASI_FILE, "utf8"));
}

// Menyimpan data event
function saveEvents(data) {
    fs.writeFileSync(
        EVENTS_FILE,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

// Mencari event berdasarkan ID
function getEventById(id) {
    return getEvents().find(
        event => String(event.id) === String(id)
    );
}

// Mencari organisasi berdasarkan ID
function getOrganisasiById(id) {
    return getOrganisasi().find(
        org => String(org.id) === String(id)
    );
}

// Memeriksa format YYYY-MM-DD dan memastikan tanggal valid
function isValidDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        return false;
    }

    const d = new Date(str + "T00:00:00Z");

    return (
        !Number.isNaN(d.getTime()) &&
        d.toISOString().slice(0, 10) === str
    );
}

// ID berikutnya = ID terbesar yang ada + 1
function generateId(items) {
    return items.reduce(
        (max, item) => Math.max(max, Number(item.id) || 0),
        0
    ) + 1;
}

// Validasi input event
function validateEventInput(input) {
    if (
        !input ||
        typeof input.nama_event !== "string" ||
        !input.nama_event.trim() ||
        typeof input.lokasi_kota !== "string" ||
        !input.lokasi_kota.trim() ||
        typeof input.tanggal !== "string" ||
        !input.tanggal.trim()
    ) {
        throw new Error(
            "nama_event, lokasi_kota, dan tanggal wajib diisi dengan benar"
        );
    }

    if (!isValidDate(input.tanggal.trim())) {
        throw new Error(
            "Format tanggal harus YYYY-MM-DD dan harus tanggal yang valid"
        );
    }

    if (
        input.organisasi_id !== undefined &&
        input.organisasi_id !== null &&
        input.organisasi_id !== "" &&
        !getOrganisasiById(input.organisasi_id)
    ) {
        throw new Error("Organisasi tidak ditemukan");
    }
}

// Menambahkan event
function createEvent(input, extraData = {}) {
    validateEventInput(input);

    const events = getEvents();

    const newEvent = {
        id: generateId(events),
        nama_event: input.nama_event.trim(),
        lokasi_kota: input.lokasi_kota.trim(),
        tanggal: input.tanggal.trim(),
        organisasi_id:
            input.organisasi_id !== undefined &&
            input.organisasi_id !== null &&
            input.organisasi_id !== ""
                ? Number(input.organisasi_id)
                : null,
        cuaca: extraData.cuaca || null,
        rekomendasi:
            extraData.rekomendasi || "Data cuaca belum tersedia.",
        hari_libur: extraData.hari_libur || null
    };

    events.push(newEvent);
    saveEvents(events);

    return newEvent;
}

// Memperbarui event
function updateEvent(id, input) {
    const events = getEvents();

    const index = events.findIndex(
        event => String(event.id) === String(id)
    );

    if (index === -1) {
        throw new Error("Event tidak ditemukan");
    }

    const updatedInput = {
        ...events[index],
        ...input
    };

    validateEventInput(updatedInput);

    const updatedEvent = {
        ...updatedInput,
        id: events[index].id,
        nama_event: updatedInput.nama_event.trim(),
        lokasi_kota: updatedInput.lokasi_kota.trim(),
        tanggal: updatedInput.tanggal.trim(),
        organisasi_id:
            updatedInput.organisasi_id !== undefined &&
            updatedInput.organisasi_id !== null &&
            updatedInput.organisasi_id !== ""
                ? Number(updatedInput.organisasi_id)
                : null
    };

    events[index] = updatedEvent;
    saveEvents(events);

    return updatedEvent;
}

// Menghapus event
function deleteEvent(id) {
    const events = getEvents();

    const index = events.findIndex(
        event => String(event.id) === String(id)
    );

    if (index === -1) {
        throw new Error("Event tidak ditemukan");
    }

    const deletedEvent = events[index];

    const filteredEvents = events.filter(
        event => String(event.id) !== String(id)
    );

    saveEvents(filteredEvents);

    return deletedEvent;
}

// Export fungsi agar dapat digunakan oleh server.js
module.exports = {
    getEvents,
    getOrganisasi,
    getEventById,
    getOrganisasiById,
    validateEventInput,
    createEvent,
    updateEvent,
    deleteEvent
};
    