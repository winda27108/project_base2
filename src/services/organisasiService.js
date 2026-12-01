const fs = require("fs");
const path = require("path");

const ORGANISASI_FILE = path.join(
    __dirname,
    "..",
    "data",
    "organisasi.json"
);

const { getEvents } = require("./eventService");

// Membaca seluruh data organisasi
function getOrganisasi() {
    return JSON.parse(
        fs.readFileSync(ORGANISASI_FILE, "utf8")
    );
}

// Menyimpan data organisasi
function saveOrganisasi(data) {
    fs.writeFileSync(
        ORGANISASI_FILE,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

// Mencari organisasi berdasarkan ID
function getOrganisasiById(id) {
    return getOrganisasi().find(
        organisasi => String(organisasi.id) === String(id)
    );
}

// ID berikutnya = ID terbesar yang ada + 1
function generateId(items) {
    return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

// Validasi input organisasi
function validateOrganisasiInput(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Data organisasi harus berupa objek");
    }

    if (
        typeof input.nama_organisasi !== "string" ||
        !input.nama_organisasi.trim()
    ) {
        throw new Error("nama_organisasi wajib diisi dengan teks");
    }

    if (
        typeof input.fakultas !== "string" ||
        !input.fakultas.trim()
    ) {
        throw new Error("fakultas wajib diisi dengan teks");
    }

    if (
        input.universitas !== undefined &&
        typeof input.universitas !== "string"
    ) {
        throw new Error("universitas harus berupa teks");
    }
}

// Menambahkan organisasi
function createOrganisasi(input) {
    validateOrganisasiInput(input);

    const organisasi = getOrganisasi();

    const newOrganisasi = {
        id: generateId(organisasi),
        nama_organisasi: input.nama_organisasi.trim(),
        fakultas: input.fakultas.trim(),
        universitas: input.universitas
            ? input.universitas.trim()
            : "Universitas Tadulako"
    };

    organisasi.push(newOrganisasi);
    saveOrganisasi(organisasi);

    return newOrganisasi;
}

// Memperbarui organisasi
function updateOrganisasi(id, input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Data organisasi harus berupa objek");
    }

    const organisasi = getOrganisasi();

    const index = organisasi.findIndex(
        item => String(item.id) === String(id)
    );

    if (index === -1) {
        throw new Error("Organisasi tidak ditemukan");
    }

    const updatedOrganisasi = {
        ...organisasi[index],
        ...input,
        id: organisasi[index].id
    };

    validateOrganisasiInput(updatedOrganisasi);

    updatedOrganisasi.nama_organisasi =
        updatedOrganisasi.nama_organisasi.trim();

    updatedOrganisasi.fakultas =
        updatedOrganisasi.fakultas.trim();

    if (updatedOrganisasi.universitas) {
        updatedOrganisasi.universitas =
            updatedOrganisasi.universitas.trim();
    }

    organisasi[index] = updatedOrganisasi;
    saveOrganisasi(organisasi);

    return updatedOrganisasi;
}

// Menghapus organisasi
function deleteOrganisasi(id) {
    const organisasi = getOrganisasi();

    const index = organisasi.findIndex(
        item => String(item.id) === String(id)
    );

    if (index === -1) {
        throw new Error("Organisasi tidak ditemukan");
    }

    // Memeriksa apakah organisasi masih digunakan oleh event
    const masihDigunakan = getEvents().some(
        event => String(event.organisasi_id) === String(id)
    );

    if (masihDigunakan) {
        throw new Error(
            "Organisasi masih digunakan oleh event dan tidak dapat dihapus"
        );
    }

    const deletedOrganisasi = organisasi[index];

    const filteredOrganisasi = organisasi.filter(
        item => String(item.id) !== String(id)
    );

    saveOrganisasi(filteredOrganisasi);

    return deletedOrganisasi;
}

module.exports = {
    getOrganisasi,
    getOrganisasiById,
    validateOrganisasiInput,
    createOrganisasi,
    updateOrganisasi,
    deleteOrganisasi
};
