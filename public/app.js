// Pastikan saat pertama kali buka web tidak langsung terlogin dari sesi lama
localStorage.removeItem("event_untad_token");
localStorage.removeItem("event_untad_user");
localStorage.removeItem("event_untad_role");

const state = {
  token: sessionStorage.getItem("event_untad_token") || "",
  username: sessionStorage.getItem("event_untad_user") || "",
  role: sessionStorage.getItem("event_untad_role") || "",
  events: [],
  organisasi: [],
  page: 1,
  totalPages: 1,
  search: "",
  orgFilter: ""
};

const els = {
  navBtns: document.querySelectorAll(".tab-btn"),
  tabEvents: document.getElementById("tab-events"),
  tabOrg: document.getElementById("tab-organisasi"),
  authBtn: document.getElementById("auth-btn"),
  userBadge: document.getElementById("user-badge"),
  addEventBtn: document.getElementById("add-event-btn"),
  addOrgBtn: document.getElementById("add-org-btn"),
  searchInput: document.getElementById("search-input"),
  orgFilter: document.getElementById("org-filter"),
  eventsGrid: document.getElementById("events-grid"),
  eventsEmpty: document.getElementById("events-empty"),
  orgGrid: document.getElementById("org-grid"),
  orgEmpty: document.getElementById("org-empty"),
  pagination: document.getElementById("pagination"),
  prevPage: document.getElementById("prev-page"),
  nextPage: document.getElementById("next-page"),
  pageInfo: document.getElementById("page-info"),
  toastContainer: document.getElementById("toast-container"),
  loginModal: document.getElementById("login-modal"),
  loginForm: document.getElementById("login-form"),
  loginError: document.getElementById("login-error"),
  eventModal: document.getElementById("event-modal"),
  eventModalTitle: document.getElementById("event-modal-title"),
  eventForm: document.getElementById("event-form"),
  eventId: document.getElementById("event-id"),
  eventJudul: document.getElementById("event-judul"),
  eventKota: document.getElementById("event-kota"),
  eventTanggal: document.getElementById("event-tanggal"),
  eventOrg: document.getElementById("event-org"),
  eventError: document.getElementById("event-error"),
  orgModal: document.getElementById("org-modal"),
  orgModalTitle: document.getElementById("org-modal-title"),
  orgForm: document.getElementById("org-form"),
  orgId: document.getElementById("org-id"),
  orgNama: document.getElementById("org-nama"),
  orgJurusan: document.getElementById("org-jurusan"),
  orgError: document.getElementById("org-error"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmYesBtn: document.getElementById("confirm-yes-btn")
};

function isAdmin() {
  return Boolean(state.token) && state.role === "admin";
}

function canCreateEvent() {
  return Boolean(state.token) && (state.role === "admin" || state.role === "panitia");
}

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = isError ? "toast error" : "toast";

  const icon = document.createElement("span");
  icon.className = "toast-icon";
  icon.textContent = isError ? "!" : "✓";

  const msg = document.createElement("span");
  msg.className = "toast-msg";
  msg.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.setAttribute("aria-label", "Tutup notifikasi");
  closeBtn.innerHTML = "&times;";
  closeBtn.onclick = () => toast.remove();

  toast.append(icon, msg, closeBtn);
  els.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

async function apiFetch(url, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    "x-api-key": "__API_KEY__",
    ...(options.headers || {})
  };
  if (state.token) {
    headers["Authorization"] = `Bearer ${state.token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Terjadi kesalahan pada server");
  }
  return data;
}

function updateAuthUI() {
  const loggedIn = Boolean(state.token);
  els.authBtn.textContent = loggedIn ? "Keluar" : "Masuk";
  els.userBadge.textContent = loggedIn ? `${state.username} (${state.role})` : "";
  els.userBadge.classList.toggle("hidden", !loggedIn);
  els.addEventBtn.classList.toggle("hidden", !canCreateEvent());
  els.addOrgBtn.classList.toggle("hidden", !isAdmin());
  renderEvents();
  renderOrganisasi();
}

function getOrgName(orgId) {
  if (!orgId) return "Umum";
  const found = state.organisasi.find(o => String(o.id) === String(orgId));
  return found ? (found.nama || found.nama_organisasi || `Organisasi #${orgId}`) : `Organisasi #${orgId}`;
}

function formatCuaca(cuaca) {
  if (!cuaca) return null;
  if (typeof cuaca === "string") return cuaca;
  const desc = cuaca.condition || cuaca.deskripsi || cuaca.kondisi || "";
  const temp = cuaca.temp !== undefined ? `${Math.round(cuaca.temp)}°C` : "";
  return [desc, temp].filter(Boolean).join(", ") || null;
}

function renderEvents() {
  const query = state.search.trim().toLowerCase();
  const filtered = state.events.filter(ev => {
    const matchText =
      !query ||
      (ev.judul || "").toLowerCase().includes(query) ||
      (ev.lokasi?.kota || "").toLowerCase().includes(query);
    const matchOrg = !state.orgFilter || String(ev.organisasi_id) === String(state.orgFilter);
    return matchText && matchOrg;
  });

  els.eventsGrid.innerHTML = "";
  els.eventsEmpty.classList.toggle("hidden", filtered.length > 0);

  filtered.forEach(ev => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = ev.judul || "Tanpa judul";

    const meta = document.createElement("div");
    meta.className = "card-meta";
    meta.textContent = `${getOrgName(ev.organisasi_id)} • ${ev.tanggal || "-"}`;

    const loc = document.createElement("div");
    loc.className = "card-meta";
    loc.textContent = `Lokasi: ${ev.lokasi?.kota || "-"}`;

    const badges = document.createElement("div");
    badges.className = "badge-row";

    const cuacaText = formatCuaca(ev.cuaca);
    if (cuacaText) {
      const b = document.createElement("span");
      b.className = "badge badge-weather";
      b.textContent = cuacaText;
      badges.appendChild(b);
    }

    if (ev.rekomendasi) {
      const r = document.createElement("span");
      r.className = "badge badge-ok";
      r.textContent = ev.rekomendasi;
      badges.appendChild(r);
    }

    card.append(title, meta, loc, badges);

    if (isAdmin()) {
      const actions = document.createElement("div");
      actions.className = "card-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-outline btn-sm";
      editBtn.textContent = "Ubah";
      editBtn.onclick = () => openEventModal(ev);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Hapus";
      delBtn.onclick = () => openConfirmModal(
        `Yakin ingin menghapus event "${ev.judul}"?`,
        () => handleDeleteEvent(ev.id)
      );

      actions.append(editBtn, delBtn);
      card.appendChild(actions);
    }

    els.eventsGrid.appendChild(card);
  });

  els.pagination.classList.toggle("hidden", state.totalPages <= 1);
  els.pageInfo.textContent = `${state.page} / ${state.totalPages}`;
  els.prevPage.disabled = state.page <= 1;
  els.nextPage.disabled = state.page >= state.totalPages;
}

function renderOrganisasi() {
  els.orgGrid.innerHTML = "";
  els.orgEmpty.classList.toggle("hidden", state.organisasi.length > 0);

  state.organisasi.forEach(org => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = org.nama || org.nama_organisasi || `Organisasi #${org.id}`;

    const meta = document.createElement("div");
    meta.className = "card-meta";
    meta.textContent = org.deskripsi || org.jurusan || "Himpunan / Jurusan Fakultas Teknik";

    card.append(title, meta);

    if (isAdmin()) {
      const actions = document.createElement("div");
      actions.className = "card-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-outline btn-sm";
      editBtn.textContent = "Ubah";
      editBtn.onclick = () => openOrgModal(org);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Hapus";
      delBtn.onclick = () => openConfirmModal(
        `Yakin ingin menghapus organisasi "${org.nama || org.nama_organisasi}"?`,
        () => handleDeleteOrg(org.id)
      );

      actions.append(editBtn, delBtn);
      card.appendChild(actions);
    }

    els.orgGrid.appendChild(card);
  });

  const optionsHtml = state.organisasi
    .map(o => `<option value="${o.id}">${o.nama || o.nama_organisasi}</option>`)
    .join("");
  els.orgFilter.innerHTML = `<option value="">Semua organisasi</option>${optionsHtml}`;
  els.eventOrg.innerHTML = `<option value="">Pilih organisasi (opsional)</option>${optionsHtml}`;
}

async function loadEvents(page = 1) {
  try {
    const res = await apiFetch(`/v2/events?page=${page}&limit=9`);
    state.events = res.data || [];
    state.page = res.meta?.pagination?.page || 1;
    state.totalPages = res.meta?.pagination?.total_pages || 1;
    renderEvents();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadOrganisasi() {
  try {
    const res = await apiFetch("/v2/organisasi");
    state.organisasi = res.data || res || [];
    renderOrganisasi();
    renderEvents();
  } catch (err) {
    showToast(err.message, true);
  }
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

let pendingConfirmAction = null;
function openConfirmModal(message, onConfirm) {
  els.confirmMessage.textContent = message;
  pendingConfirmAction = onConfirm;
  openModal("confirm-modal");
}

els.confirmYesBtn.addEventListener("click", async () => {
  closeModal("confirm-modal");
  if (pendingConfirmAction) {
    const fn = pendingConfirmAction;
    pendingConfirmAction = null;
    await fn();
  }
});

function openEventModal(ev = null) {
  els.eventError.classList.add("hidden");
  if (ev) {
    els.eventModalTitle.textContent = "Ubah Event";
    els.eventId.value = ev.id;
    els.eventJudul.value = ev.judul || "";
    els.eventKota.value = ev.lokasi?.kota || "";
    els.eventTanggal.value = ev.tanggal || "";
    els.eventOrg.value = ev.organisasi_id || "";
  } else {
    els.eventModalTitle.textContent = "Tambah Event";
    els.eventForm.reset();
    els.eventId.value = "";
  }
  openModal("event-modal");
}

function openOrgModal(org = null) {
  els.orgError.classList.add("hidden");
  if (org) {
    els.orgModalTitle.textContent = "Ubah Organisasi";
    els.orgId.value = org.id;
    els.orgNama.value = org.nama || org.nama_organisasi || "";
    els.orgJurusan.value = org.jurusan || "";
  } else {
    els.orgModalTitle.textContent = "Tambah Organisasi";
    els.orgForm.reset();
    els.orgId.value = "";
  }
  openModal("org-modal");
}

async function handleDeleteEvent(id) {
  try {
    await apiFetch(`/v2/events?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast("Event berhasil dihapus.");
    await loadEvents(state.page);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleDeleteOrg(id) {
  try {
    await apiFetch(`/v1/organisasi?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast("Organisasi berhasil dihapus.");
    await loadOrganisasi();
  } catch (err) {
    showToast(err.message, true);
  }
}

// Event Listeners
els.navBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    els.navBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.tab;
    els.tabEvents.classList.toggle("hidden", tab !== "events");
    els.tabOrg.classList.toggle("hidden", tab !== "organisasi");
  });
});

document.querySelectorAll("[data-close]").forEach(el => {
  el.addEventListener("click", () => closeModal(el.dataset.close));
});

els.authBtn.addEventListener("click", () => {
  if (state.token) {
    state.token = "";
    state.username = "";
    state.role = "";
    sessionStorage.removeItem("event_untad_token");
    sessionStorage.removeItem("event_untad_user");
    sessionStorage.removeItem("event_untad_role");
    updateAuthUI();
    showToast("Anda telah keluar.");
  } else {
    els.loginError.classList.add("hidden");
    els.loginForm.reset();
    openModal("login-modal");
  }
});

els.loginForm.addEventListener("submit", async e => {
  e.preventDefault();
  els.loginError.classList.add("hidden");
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;

  try {
    const res = await apiFetch("/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    state.token = res.token;
    state.username = username;
    state.role = res.role || "panitia";
    sessionStorage.setItem("event_untad_token", state.token);
    sessionStorage.setItem("event_untad_user", state.username);
    sessionStorage.setItem("event_untad_role", state.role);
    closeModal("login-modal");
    updateAuthUI();
    showToast(`Selamat datang, ${username}.`);
  } catch (err) {
    els.loginError.textContent = err.message;
    els.loginError.classList.remove("hidden");
  }
});

els.addEventBtn.addEventListener("click", () => openEventModal());
els.addOrgBtn.addEventListener("click", () => openOrgModal());

els.eventForm.addEventListener("submit", async e => {
  e.preventDefault();
  els.eventError.classList.add("hidden");
  const id = els.eventId.value;
  const payload = {
    judul: els.eventJudul.value.trim(),
    lokasi: { kota: els.eventKota.value.trim() },
    tanggal: els.eventTanggal.value,
    organisasi_id: els.eventOrg.value ? Number(els.eventOrg.value) : null
  };

  try {
    if (id) {
      await apiFetch(`/v2/events?id=${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showToast("Event berhasil diperbarui.");
    } else {
      await apiFetch("/v2/events", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast("Event berhasil ditambahkan.");
    }
    closeModal("event-modal");
    await loadEvents(state.page);
  } catch (err) {
    els.eventError.textContent = err.message;
    els.eventError.classList.remove("hidden");
  }
});

els.orgForm.addEventListener("submit", async e => {
  e.preventDefault();
  els.orgError.classList.add("hidden");
  const id = els.orgId.value;
  const payload = {
    nama: els.orgNama.value.trim(),
    jurusan: els.orgJurusan.value.trim()
  };

  try {
    if (id) {
      await apiFetch(`/v1/organisasi?id=${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showToast("Organisasi berhasil diperbarui.");
    } else {
      await apiFetch("/v1/organisasi", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast("Organisasi berhasil ditambahkan.");
    }
    closeModal("org-modal");
    await loadOrganisasi();
  } catch (err) {
    els.orgError.textContent = err.message;
    els.orgError.classList.remove("hidden");
  }
});

els.searchInput.addEventListener("input", e => {
  state.search = e.target.value;
  renderEvents();
});

els.orgFilter.addEventListener("change", e => {
  state.orgFilter = e.target.value;
  renderEvents();
});

els.prevPage.addEventListener("click", () => {
  if (state.page > 1) loadEvents(state.page - 1);
});

els.nextPage.addEventListener("click", () => {
  if (state.page < state.totalPages) loadEvents(state.page + 1);
});

// Init
updateAuthUI();
loadOrganisasi().then(() => loadEvents(1));
