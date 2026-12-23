const STORAGE_KEY = "kitenge-house-store-v1";
const ROLE_KEY = "kitenge-house-role-v1";
const appConfig = window.APP_CONFIG || {};
let deferredInstallPrompt = null;
const appleMobileDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function isAppInstalled() { return window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true; }
function updateInstallButtons() {
  const show = !isAppInstalled() && (Boolean(deferredInstallPrompt) || appleMobileDevice);
  document.querySelectorAll("[data-install-app]").forEach(button => { button.hidden = !show; });
}
function initializeAppInstallation() {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault(); deferredInstallPrompt = event; updateInstallButtons();
  });
  window.addEventListener("appinstalled", () => { deferredInstallPrompt = null; updateInstallButtons(); toast("Kitenge House imeongezwa kwenye simu yako."); });
  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-install-app]");
    if (!button) return;
    if (deferredInstallPrompt) {
      const prompt = deferredInstallPrompt; deferredInstallPrompt = null;
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === "accepted") toast("Kitenge House inaanza kusakinishwa.");
      updateInstallButtons();
      return;
    }
    if (appleMobileDevice) {
      openModal("Sakinisha Kitenge House", "Ongeza app kwenye Home Screen ya iPhone au iPad.", '<div class="install-steps"><p>1. Bonyeza kitufe cha <strong>Share</strong> kwenye Safari.</p><p>2. Chagua <strong>Add to Home Screen</strong>.</p><p>3. Bonyeza <strong>Add</strong> ili kuweka app kwenye simu.</p></div>', '<button type="button" class="button primary" data-action="close-modal">Nimeelewa</button>');
      return;
    }
    toast("Fungua menyu ya kivinjari kisha chagua Install app au Add to Home Screen.");
  });
  updateInstallButtons();
}
const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  bag: '<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
  cloth: '<path d="M4 5h16v15H4z"/><path d="M4 10c3-4 5 4 8 0s5 4 8 0M4 15c3-4 5 4 8 0s5 4 8 0"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/>',
  chart: '<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 6-7"/>',
  bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
  cash: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M7 6V4h10v2M3 10h18M12 12v2"/>',
  chartup: '<path d="m4 16 5-5 3 3 8-8"/><path d="M14 6h6v6"/>',
  box: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/>',
  alert: '<path d="M12 3 2.7 20h18.6L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 20h16"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
};
const svgIcon = (name, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.grid}</svg>`;
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const localDateKey = (date = new Date()) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const dateOffset = (offset, hour = 10, minute = 0) => {
  const date = new Date(); date.setDate(date.getDate() - offset); date.setHours(hour, minute, 0, 0); return date.toISOString();
};
const currencyLabel = () => appConfig.currencySymbol || "TSh";
const money = value => `${currencyLabel()} ${Math.round(Number(value) || 0).toLocaleString(appConfig.numberLocale || "en-TZ")}`;
const shortDate = key => {
  const date = new Date(`${key}T12:00:00`);
  return new Intl.DateTimeFormat("sw-TZ", { day: "numeric", month: "short" }).format(date);
};
const longDate = date => new Intl.DateTimeFormat("sw-TZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
const timeLabel = value => new Intl.DateTimeFormat("sw-TZ", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const timeAgo = value => {
  const ms = Date.now() - new Date(value).getTime();
  if (ms < 60 * 60 * 1000) return `${Math.max(1, Math.floor(ms / 60000))} dk zilizopita`;
  if (ms < 24 * 60 * 60 * 1000) return `${Math.floor(ms / 3600000)} saa zilizopita`;
  return `${Math.floor(ms / 86400000)} siku zilizopita`;
};

function initialData() {
  const products = [
    { id: "p1", name: "Kitenge Wax ya Kawaida", sku: "KTH-001", category: "Wax", price: 1800, stock: 28, lowStock: 8, unit: "mita", pattern: "green" },
    { id: "p2", name: "Kitenge Premium Floral", sku: "KTH-002", category: "Premium", price: 2500, stock: 5, lowStock: 8, unit: "mita", pattern: "pink" },
    { id: "p3", name: "Ankara Blue Geometric", sku: "KTH-003", category: "Ankara", price: 2200, stock: 16, lowStock: 6, unit: "mita", pattern: "blue" },
    { id: "p4", name: "Wax Holland Gold", sku: "KTH-004", category: "Holland", price: 3200, stock: 3, lowStock: 5, unit: "mita", pattern: "gold" },
    { id: "p5", name: "Kitenge Plain Olive", sku: "KTH-005", category: "Plain", price: 1500, stock: 22, lowStock: 8, unit: "mita", pattern: "green" },
    { id: "p6", name: "Ankara Kids Bloom", sku: "KTH-006", category: "Ankara", price: 1700, stock: 12, lowStock: 5, unit: "mita", pattern: "purple" },
    { id: "p7", name: "Wax Royal Print", sku: "KTH-007", category: "Wax", price: 2100, stock: 19, lowStock: 7, unit: "mita", pattern: "blue" },
    { id: "p8", name: "Kitenge Kanga Mix", sku: "KTH-008", category: "Kanga", price: 1250, stock: 2, lowStock: 4, unit: "kipande", pattern: "pink" },
  ];
  const sales = [
    { id: "KH-1042", date: dateOffset(0, 9, 18), customer: "Neema Joseph", items: [{ productId: "p1", name: products[0].name, qty: 3, price: 1800, unit: "mita" }], total: 5400, payment: "Taslimu", status: "paid", seller: "Amina M." },
    { id: "KH-1041", date: dateOffset(0, 10, 42), customer: "Walk-in", items: [{ productId: "p3", name: products[2].name, qty: 2, price: 2200, unit: "mita" }], total: 4400, payment: "M-Pesa", status: "paid", seller: "Amina M." },
    { id: "KH-1040", date: dateOffset(0, 11, 26), customer: "Rehema Ally", items: [{ productId: "p5", name: products[4].name, qty: 2, price: 1500, unit: "mita" }, { productId: "p6", name: products[5].name, qty: 1, price: 1700, unit: "mita" }], total: 4700, payment: "Deni", status: "credit", seller: "Amina M." },
    { id: "KH-1039", date: dateOffset(1, 14, 12), customer: "Mariam Said", items: [{ productId: "p2", name: products[1].name, qty: 2, price: 2500, unit: "mita" }], total: 5000, payment: "Taslimu", status: "paid", seller: "Amina M." },
    { id: "KH-1038", date: dateOffset(1, 16, 5), customer: "Salma K.", items: [{ productId: "p4", name: products[3].name, qty: 1, price: 3200, unit: "mita" }], total: 3200, payment: "M-Pesa", status: "paid", seller: "Amina M." },
    { id: "KH-1037", date: dateOffset(2, 12, 37), customer: "Walk-in", items: [{ productId: "p1", name: products[0].name, qty: 4, price: 1800, unit: "mita" }], total: 7200, payment: "Taslimu", status: "paid", seller: "Amina M." },
    { id: "KH-1036", date: dateOffset(2, 15, 51), customer: "Hawa Omar", items: [{ productId: "p7", name: products[6].name, qty: 3, price: 2100, unit: "mita" }], total: 6300, payment: "Deni", status: "credit", seller: "Amina M." },
    { id: "KH-1035", date: dateOffset(3, 10, 4), customer: "Zawadi M.", items: [{ productId: "p3", name: products[2].name, qty: 3, price: 2200, unit: "mita" }], total: 6600, payment: "M-Pesa", status: "paid", seller: "Amina M." },
    { id: "KH-1034", date: dateOffset(4, 13, 22), customer: "Walk-in", items: [{ productId: "p5", name: products[4].name, qty: 2, price: 1500, unit: "mita" }], total: 3000, payment: "Taslimu", status: "paid", seller: "Amina M." },
    { id: "KH-1033", date: dateOffset(5, 11, 10), customer: "Asha P.", items: [{ productId: "p6", name: products[5].name, qty: 2, price: 1700, unit: "mita" }], total: 3400, payment: "M-Pesa", status: "paid", seller: "Amina M." },
  ];
  const debts = [
    { id: "d1", type: "receivable", party: "Rehema Ally", amount: 8500, paid: 3800, note: "Kitenge premium — malipo ya awali", dueDate: localDateKey(new Date(Date.now() + 4 * 86400000)), date: dateOffset(8, 10, 0) },
    { id: "d2", type: "receivable", party: "Hawa Omar", amount: 6300, paid: 0, note: "Ankara Royal — mita 3", dueDate: localDateKey(new Date(Date.now() + 8 * 86400000)), date: dateOffset(2, 15, 51) },
    { id: "d3", type: "receivable", party: "Neema Joseph", amount: 4200, paid: 1200, note: "Salio la oda ya kanga", dueDate: localDateKey(new Date(Date.now() - 2 * 86400000)), date: dateOffset(12, 12, 0) },
    { id: "d4", type: "payable", party: "Mali Bora Textiles", amount: 48000, paid: 18000, note: "Mzigo wa kitenge — Ankara", dueDate: localDateKey(new Date(Date.now() + 3 * 86400000)), date: dateOffset(5, 9, 0) },
    { id: "d5", type: "payable", party: "Kariakoo Wholesale", amount: 23500, paid: 7500, note: "Stock ya wax Holland", dueDate: localDateKey(new Date(Date.now() + 11 * 86400000)), date: dateOffset(10, 9, 0) },
    { id: "d6", type: "receivable", party: "Rehema Ally", amount: 4700, paid: 0, note: "Mauzo KH-1040", dueDate: localDateKey(new Date(Date.now() + 7 * 86400000)), date: dateOffset(0, 11, 26) },
  ];
  return { products, sales, debts, notifications: [], readAlerts: [] };
}

let data;
try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialData(); } catch { data = initialData(); }
if (!data.products || !data.sales || !data.debts) data = initialData();
data.notifications ||= [];
data.readAlerts ||= [];
const cloud = {
  enabled: Boolean(appConfig.supabaseUrl && appConfig.supabasePublishableKey),
  active: false, client: null, user: null, shopId: null, shopName: "", role: null,
  displayName: "", inviteCode: "", version: 0, saving: false, writesPending: 0,
  saveQueue: Promise.resolve(), pollTimer: null
};
let currentPage = "dashboard";
let role = localStorage.getItem(ROLE_KEY) || "admin";
let cart = [];
let paymentType = "Taslimu";
let productSearch = "";
let productFilter = "all";
let posSearch = "";
let posCategory = "Zote";
let debtType = "receivable";
let reportDate = localDateKey();
let reportMonth = localDateKey().slice(0, 7);
let reportMode = "daily";
let reportRange = 7;

function save() {
  if (!cloud.enabled) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); return Promise.resolve(true); }
    catch { toast("Hifadhi ya browser haipatikani; mabadiliko hayawezi kuhifadhiwa ukifunga ukurasa.", true); return Promise.resolve(false); }
  }
  if (!cloud.active || cloud.role !== "admin") return Promise.resolve(false);
  cloud.writesPending += 1;
  const write = async () => {
    cloud.saving = true;
    const snapshot = JSON.parse(JSON.stringify(data));
    try {
      const { data: nextVersion, error } = await cloud.client.rpc("admin_save_state", {
        p_shop_id: cloud.shopId, p_state: snapshot, p_expected_version: cloud.version
      });
      if (error) throw error;
      cloud.version = Number(nextVersion);
      return true;
    } catch (error) {
      toast(error.message || "Mabadiliko hayajahifadhiwa kwenye hifadhidata.", true);
      await refreshCloudState(true);
      return false;
    } finally {
      cloud.saving = false;
      cloud.writesPending = Math.max(0, cloud.writesPending - 1);
    }
  };
  cloud.saveQueue = cloud.saveQueue.then(write, write);
  return cloud.saveQueue;
}
function debtStatus(debt) {
  const remaining = Math.max(0, Number(debt.amount) - Number(debt.paid || 0));
  if (!remaining) return { label: "Limefungwa", className: "paid" };
  if (debt.dueDate && debt.dueDate < localDateKey()) return { label: "Limechelewa", className: "overdue" };
  if (Number(debt.paid) > 0) return { label: "Sehemu imelipwa", className: "partial" };
  return { label: "Bado halijalipwa", className: "credit" };
}
async function sendDebtNotification(debt, event, paymentAmount = 0) {
  if (!debt.partyEmail) return { sent: false, reason: "email_missing" };
  if (!cloud.active || !cloud.client) return { sent: false, reason: "email_service_unavailable" };
  try {
    const { error } = await cloud.client.functions.invoke("send-debt-notification", {
      body: { debtId: debt.id, event, paymentAmount, eventId: crypto.randomUUID() }
    });
    if (error) throw error;
    return { sent: true };
  } catch (error) {
    console.error("Debt email could not be sent", error);
    return { sent: false, reason: "email_service_unavailable" };
  }
}
function productById(id) { return data.products.find(product => product.id === id); }
function nextSku() {
  const numbers = data.products.map(product => Number(String(product.sku || "").match(/(\d+)$/)?.[1])).filter(Number.isFinite);
  return `KTH-${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}`;
}
function allAlerts() {
  const stockAlerts = data.products.filter(p => p.stock <= p.lowStock).map(p => ({ id: `stock-${p.id}`, kind: "stock", productId: p.id, title: p.stock <= 0 ? "Bidhaa imeisha" : "Stock imefika kiwango cha chini", body: `${p.name} imebaki ${p.stock} ${p.unit}; kiwango cha tahadhari ni ${p.lowStock}.`, date: data.notifications.find(n => n.id === `stock-${p.id}`)?.date || new Date().toISOString() }));
  const creditAlerts = data.debts.filter(d => d.amount > d.paid && d.dueDate < localDateKey()).map(d => ({ id: `due-${d.id}`, kind: "debt", title: d.type === "receivable" ? "Deni la mteja limechelewa" : "Malipo ya msambazaji yamechelewa", body: d.type === "receivable" ? `${d.party} anadaiwa ${money(d.amount - d.paid)}. Tarehe ya kulipa ilikuwa ${shortDate(d.dueDate)}.` : `Duka linadaiwa ${money(d.amount - d.paid)} na ${d.party}. Tarehe ya kulipa ilikuwa ${shortDate(d.dueDate)}.`, date: d.dueDate }));
  const custom = (data.notifications || []).filter(n => !n.id.startsWith("stock-")).map(n => ({ ...n, kind: n.kind || "stock" }));
  const merged = [...stockAlerts, ...creditAlerts, ...custom];
  return merged.sort((a, b) => new Date(b.date) - new Date(a.date));
}
function unreadCount() { const read = new Set(data.readAlerts || []); return allAlerts().filter(a => !read.has(a.id)).length; }
function updateShell() {
  const dateEl = document.getElementById("top-date");
  if (dateEl) dateEl.textContent = new Intl.DateTimeFormat("sw-TZ", { weekday: "short", day: "numeric", month: "short" }).format(new Date());
  document.getElementById("footer-year").textContent = new Date().getFullYear();
  document.getElementById("role-label").textContent = cloud.active ? (cloud.role === "admin" ? "Admin" : "Muuzaji") : (role === "admin" ? "Admin" : "Muuzaji");
  document.getElementById("profile-role").textContent = cloud.active ? (cloud.role === "admin" ? "Msimamizi" : "Muuzaji") : (role === "admin" ? "Msimamizi" : "Muuzaji");
  document.getElementById("profile-name").textContent = cloud.active ? cloud.displayName : "Amina M.";
  document.getElementById("profile-avatar").textContent = cloud.active ? initials(cloud.displayName) : "AM";
  document.getElementById("store-name").textContent = cloud.active ? cloud.shopName : "Duka Kuu";
  document.getElementById("role-menu").innerHTML = cloud.active
    ? `${cloud.role === "admin" ? `<button data-auth-action="copy-invite"><strong>Mwaliko wa muuzaji</strong><small>Msimbo: ${escapeHtml(cloud.inviteCode || "—")}</small></button>` : ""}<button data-auth-action="sign-out"><strong>Toka kwenye akaunti</strong><small>Funga kipindi hiki cha kuingia</small></button>`
    : '<button data-role="admin"><strong>Msimamizi</strong><small>Dashibodi na usimamizi wote</small></button><button data-role="seller"><strong>Muuzaji</strong><small>Mauzo na bidhaa za POS</small></button>';
  const debtCount = data.debts.filter(d => d.amount > d.paid).length;
  document.getElementById("debt-count").textContent = debtCount;
  const alertCount = unreadCount();
  document.getElementById("alert-count").textContent = alertCount;
  document.getElementById("alert-count").classList.toggle("has-alert", alertCount > 0);
  document.getElementById("bell-dot").classList.toggle("show", alertCount > 0);
  if ((cloud.active ? cloud.role : role) === "seller" && currentPage !== "pos") currentPage = "pos";
  document.querySelectorAll(".nav-item").forEach(item => {
    const adminOnly = item.dataset.page !== "pos";
    item.classList.toggle("hidden-row", (cloud.active ? cloud.role : role) === "seller" && adminOnly);
    item.classList.toggle("active", item.dataset.page === currentPage);
  });
  const names = { dashboard: "Muhtasari", pos: "Mauzo ya POS", products: "Bidhaa na stock", debts: "Madeni", reports: "Ripoti", alerts: "Arifa" };
  document.getElementById("crumb-current").textContent = names[currentPage];
  renderPage();
}
function navigate(page) {
  if ((cloud.active ? cloud.role : role) === "seller" && page !== "pos") return;
  currentPage = page; updateShell();
  document.getElementById("sidebar").classList.remove("open");
}
function initials(name = "") { return String(name).trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "KH"; }
function emptyShopState() { return { products: [], sales: [], debts: [], notifications: [], readAlerts: [] }; }
function normalizedShopState(state = {}) {
  return { ...emptyShopState(), ...state, products: state.products || [], sales: state.sales || [], debts: state.debts || [], notifications: state.notifications || [], readAlerts: state.readAlerts || [] };
}
function authPanel(title, description, inner, message = "") {
  const root = document.getElementById("auth-root");
  root.hidden = false;
  document.querySelector(".app-shell").style.display = "none";
  root.innerHTML = `<main class="auth-card"><div class="auth-brand"><span class="auth-brand-mark">KH</span><span class="auth-brand-copy"><strong>Kitenge House</strong><small>USIMAMIZI WA DUKA</small></span></div><h1>${title}</h1><p>${description}</p>${message ? `<div class="auth-message ${message.kind === "error" ? "error" : ""}">${escapeHtml(message.text)}</div>` : ""}${inner}<button type="button" class="auth-switch install-app-button" data-install-app hidden>Sakinisha app kwenye simu</button></main>`;
  updateInstallButtons();
}
function authField(label, name, type = "text", placeholder = "", required = true, minLength = "", autocomplete = "") {
  const autofill = autocomplete || (type === "password" ? (name === "password" ? "current-password" : "new-password") : name === "email" ? "email" : "name");
  return `<div class="field"><label for="auth-${name}">${label}</label><input id="auth-${name}" name="${name}" type="${type}" ${required ? "required" : ""} ${minLength ? `minlength="${minLength}"` : ""} placeholder="${escapeHtml(placeholder)}" autocomplete="${autofill}"></div>`;
}
function renderAuthView(mode = "login", message = null) {
  const back = '<button type="button" class="auth-switch" data-auth-mode="choose">Rudi kwenye chaguo</button>';
  if (mode === "signup") {
    authPanel("Fungua akaunti", "Tengeneza akaunti yako ya kuingia kwenye mfumo wa duka.", `<form class="auth-form" id="auth-form">${authField("Jina lako", "displayName", "text", "Mf. Amina M.")}${authField("Barua pepe", "email", "email", "jina@example.com")}${authField("Nenosiri (angalau herufi 8)", "password", "password", "", true, "8", "new-password")}<button class="button primary" type="submit">Tengeneza akaunti</button></form><button type="button" class="auth-switch" data-auth-mode="login">Tayari una akaunti? Ingia</button>`, message);
  } else if (mode === "choose") {
    const name = cloud.user?.user_metadata?.full_name || cloud.user?.email || "";
    authPanel("Karibu kwenye duka", `Umeingia kama ${escapeHtml(name)}. Chagua namna ya kuendelea.`, `<div class="auth-form"><button class="button primary" type="button" data-auth-mode="create-shop">Unda duka langu</button><button class="button" type="button" data-auth-mode="join-shop">Jiunge na duka la mwajiri</button><button type="button" class="auth-switch" data-auth-action="sign-out">Toka kwenye akaunti</button></div>`, message);
  } else if (mode === "create-shop") {
    authPanel("Fungua duka lako", "Hii itakuwa akaunti ya msimamizi. Bidhaa za mfano hazitaongezwa; utaingiza stock yako.", `<form class="auth-form" id="auth-form">${authField("Jina la duka", "shopName", "text", "Mf. Duka la Kitenge")}${authField("Jina lako", "displayName", "text", "Mf. Amina M.")}<button class="button primary" type="submit">Unda duka</button></form>${back}`, message);
  } else if (mode === "join-shop") {
    authPanel("Jiunge kama muuzaji", "Tumia msimbo wa mwaliko uliopewa na msimamizi wa duka.", `<form class="auth-form" id="auth-form">${authField("Jina lako", "displayName", "text", "Mf. Neema")}${authField("Msimbo wa mwaliko", "inviteCode", "text", "Weka msimbo wa duka")}<button class="button primary" type="submit">Jiunge na duka</button></form>${back}`, message);
  } else {
    authPanel("Ingia kwenye duka", "Tumia akaunti yako ya msimamizi au muuzaji.", `<form class="auth-form" id="auth-form">${authField("Barua pepe", "email", "email", "jina@example.com")}${authField("Nenosiri", "password", "password", "")}<button class="button primary" type="submit">Ingia</button></form><button type="button" class="auth-switch" data-auth-mode="signup">Huna akaunti? Jisajili</button>`, message);
  }

  const form = document.getElementById("auth-form");
  if (!form) return;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const fields = new FormData(form), submit = form.querySelector('[type="submit"]');
    submit.disabled = true; submit.textContent = "Subiri...";
    try {
      if (mode === "login") {
        const { data: result, error } = await cloud.client.auth.signInWithPassword({ email: String(fields.get("email")).trim(), password: String(fields.get("password")) });
        if (error) throw error;
        await enterCloud(result.user);
      } else if (mode === "signup") {
        const displayName = String(fields.get("displayName")).trim();
        const { data: result, error } = await cloud.client.auth.signUp({ email: String(fields.get("email")).trim(), password: String(fields.get("password")), options: { data: { full_name: displayName } } });
        if (error) throw error;
        if (result.session) await enterCloud(result.user);
        else renderAuthView("login", { text: "Akaunti imetengenezwa. Thibitisha barua pepe yako, kisha ingia kuendelea.", kind: "success" });
      } else if (mode === "create-shop") {
        const shopName = String(fields.get("shopName")).trim(), displayName = String(fields.get("displayName")).trim();
        const { error } = await cloud.client.rpc("create_shop", { p_name: shopName, p_display_name: displayName, p_state: emptyShopState() });
        if (error) throw error;
        await enterCloud(cloud.user);
      } else if (mode === "join-shop") {
        const displayName = String(fields.get("displayName")).trim();
        const { error } = await cloud.client.rpc("join_shop", { p_invite_code: String(fields.get("inviteCode")).trim(), p_display_name: displayName });
        if (error) throw error;
        await enterCloud(cloud.user);
      }
    } catch (error) {
      renderAuthView(mode, { text: error.message || "Imeshindikana kuendelea. Hakiki taarifa zako ujaribu tena.", kind: "error" });
    }
  });
}
async function fetchShopRow() {
  const { data: rows, error } = await cloud.client.rpc("get_my_shop");
  if (error) throw error;
  return Array.isArray(rows) ? rows[0] : rows;
}
async function enterCloud(user) {
  cloud.user = user; cloud.active = false;
  try {
    const shop = await fetchShopRow();
    if (!shop) { renderAuthView("choose"); return; }
    cloud.shopId = shop.shop_id; cloud.shopName = shop.shop_name; cloud.role = shop.member_role;
    cloud.displayName = shop.display_name || user.user_metadata?.full_name || user.email || "Mtumiaji";
    cloud.inviteCode = shop.invite_code || ""; cloud.version = Number(shop.version);
    role = cloud.role; currentPage = cloud.role === "seller" ? "pos" : "dashboard"; data = normalizedShopState(shop.state); cloud.active = true;
    document.getElementById("auth-root").hidden = true;
    document.querySelector(".app-shell").style.display = "";
    updateShell(); startCloudPolling();
  } catch (error) {
    renderAuthView("login", { text: `${error.message || "Imeshindikana kufungua duka."} Hakikisha umeweka schema ya Supabase kwenye mradi wako.`, kind: "error" });
  }
}
async function refreshCloudState(force = false) {
  if (!cloud.active || (!force && (cloud.saving || cloud.writesPending > 0))) return;
  try {
    const shop = await fetchShopRow();
    if (!shop || (!force && Number(shop.version) === cloud.version)) return;
    cloud.version = Number(shop.version); cloud.shopName = shop.shop_name; cloud.inviteCode = shop.invite_code || cloud.inviteCode;
    data = normalizedShopState(shop.state); updateShell();
  } catch { /* Keep the current screen usable during a brief connection outage. */ }
}
function startCloudPolling() {
  if (cloud.pollTimer) clearInterval(cloud.pollTimer);
  cloud.pollTimer = setInterval(() => refreshCloudState(), 12000);
}
async function startHostedApp() {
  cloud.client = window.supabase.createClient(appConfig.supabaseUrl, appConfig.supabasePublishableKey, { auth: { persistSession: true, autoRefreshToken: true } });
  document.getElementById("auth-root").addEventListener("click", event => {
    const modeButton = event.target.closest("[data-auth-mode]");
    if (modeButton) renderAuthView(modeButton.dataset.authMode);
    if (event.target.closest('[data-auth-action="sign-out"]')) logoutCloud();
  });
  document.querySelector(".app-shell").style.display = "none";
  const { data: sessionData, error } = await cloud.client.auth.getSession();
  if (error) renderAuthView("login", { text: error.message, kind: "error" });
  else if (sessionData.session?.user) await enterCloud(sessionData.session.user);
  else renderAuthView("login");
}
async function logoutCloud() {
  if (cloud.client) await cloud.client.auth.signOut();
  cloud.active = false; cloud.user = null; cloud.shopId = null; cloud.role = null; cloud.inviteCode = "";
  if (cloud.pollTimer) clearInterval(cloud.pollTimer);
  renderAuthView("login", { text: "Umetoka kwenye akaunti salama.", kind: "success" });
}
function pageHead(title, description, actions = "", eyebrow = "DUKA KUU") {
  return `<div class="page-head"><div><div class="eyebrow">${escapeHtml(eyebrow.toUpperCase())}</div><h1>${title}</h1><p>${description}</p></div>${actions ? `<div class="head-actions">${actions}</div>` : ""}</div>`;
}
function getTodaySales() { const key = localDateKey(); return data.sales.filter(s => localDateKey(new Date(s.date)) === key); }
function sum(list, fn) { return list.reduce((total, item) => total + fn(item), 0); }
function categoryProductThumb(product) { return `<span class="fabric-thumb ${escapeHtml(product.pattern || "green")}"><span>${escapeHtml((product.category || "KT").slice(0, 2).toUpperCase())}</span></span>`; }
function formatQty(qty) { return Number.isInteger(qty) ? String(qty) : Number(qty).toFixed(1); }
function saleStatus(sale) {
  if (sale.status === "credit") return '<span class="status credit">Deni</span>';
  if (sale.status === "partial") return '<span class="status partial">Sehemu</span>';
  return '<span class="status paid">Imelipwa</span>';
}
function paymentName(sale) { return sale.payment === "Deni" ? "Deni" : escapeHtml(sale.payment || "Taslimu"); }
function saleRows(sales) {
  if (!sales.length) return `<tr><td colspan="6"><div class="empty-state">Hakuna mauzo kwenye kipindi hiki bado.</div></td></tr>`;
  return sales.map(s => `<tr><td class="id-cell">${escapeHtml(s.id)}</td><td><strong>${escapeHtml(s.customer || "Walk-in")}</strong><div class="subdued">${escapeHtml(s.items?.length || 0)} aina ya bidhaa</div></td><td>${timeLabel(s.date)}</td><td>${paymentName(s)}</td><td><strong>${money(s.total)}</strong></td><td>${saleStatus(s)}</td></tr>`).join("");
}
function chartMarkup(days = 7) {
  const points = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(); date.setDate(date.getDate() - i); const key = localDateKey(date);
    const total = sum(data.sales.filter(s => localDateKey(new Date(s.date)) === key), s => s.total);
    points.push({ key, total, label: new Intl.DateTimeFormat("sw-TZ", { weekday: "short" }).format(date).slice(0, 3) });
  }
  const max = Math.max(...points.map(p => p.total), 1) * 1.2;
  const w = 600, h = 145, left = 12, right = 10, top = 9, bottom = 22;
  const xStep = (w - left - right) / Math.max(1, points.length - 1);
  const yOf = value => top + (h - top - bottom) * (1 - value / max);
  const coords = points.map((p, i) => [left + i * xStep, yOf(p.total)]);
  const path = coords.map((c, i) => `${i ? "L" : "M"}${c[0]},${c[1]}`).join(" ");
  const area = `${path} L${coords.at(-1)[0]},${h - bottom} L${coords[0][0]},${h - bottom} Z`;
  const guides = [0.25, 0.5, 0.75].map(f => `<line class="chart-gridline" x1="0" y1="${top + (h - top - bottom) * f}" x2="${w}" y2="${top + (h - top - bottom) * f}"/>`).join("");
  const dots = coords.map((c, i) => `<circle class="chart-point" cx="${c[0]}" cy="${c[1]}" r="3"><title>${escapeHtml(points[i].label)}: ${money(points[i].total)}</title></circle><text class="chart-label" x="${c[0]}" y="${h - 4}" text-anchor="middle">${escapeHtml(points[i].label)}</text>`).join("");
  return `<div class="chart-box"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Mwenendo wa mauzo kwa siku saba"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#73aa85" stop-opacity=".22"/><stop offset="1" stop-color="#73aa85" stop-opacity="0"/></linearGradient></defs>${guides}<path class="chart-area" d="${area}"/><path class="chart-line" d="${path}"/>${dots}</svg></div>`;
}
function renderDashboard() {
  const today = getTodaySales();
  const todayTotal = sum(today, s => s.total);
  const units = sum(today, s => sum(s.items || [], i => i.qty));
  const inventory = data.products.length;
  const receivable = sum(data.debts.filter(d => d.type === "receivable"), d => Math.max(0, d.amount - d.paid));
  const low = data.products.filter(p => p.stock <= p.lowStock);
  const latest = [...data.sales].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  const lowMarkup = low.slice(0, 4).map(p => `<div class="stock-row">${categoryProductThumb(p)}<div class="stock-meta"><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.sku)} · Kiwango cha chini ${p.lowStock} ${escapeHtml(p.unit)}</small></div><span class="stock-level ${p.stock > p.lowStock / 2 ? "" : ""}">${formatQty(p.stock)} ${escapeHtml(p.unit)}</span></div>`).join("") || `<div class="stock-empty">Stock yako iko vizuri kwa sasa 🎉</div>`;
  const alertBanner = low.length ? `<div class="alert-banner"><span class="alert-banner-icon">${svgIcon("alert")}</span><div><strong>${low.length} bidhaa zinahitaji kuangaliwa</strong><p>Ongeza stock kabla hazijaisha dukani.</p></div><button class="button small" data-page="products">Angalia stock <span>→</span></button></div>` : "";
  return `${pageHead("Habari, Msimamizi <span>👋</span>", "Huu hapa muhtasari wa biashara yako kwa leo.", `<button class="button" data-action="export-today">${svgIcon("download")} Pakua ripoti</button><button class="button primary" data-page="pos"><span class="plus">＋</span> Anza kuuza</button>`)}${alertBanner}
    <div class="stats-grid">
      <article class="stat-card"><div class="stat-top"><span class="stat-label">Mauzo ya leo</span><span class="stat-icon">${svgIcon("chartup")}</span></div><div class="stat-value">${money(todayTotal)}</div><div class="stat-foot"><span class="positive">${today.length} mauzo</span> yamefanyika leo</div></article>
      <article class="stat-card"><div class="stat-top"><span class="stat-label">Vipande/mita vilivyouzwa</span><span class="stat-icon orange">${svgIcon("cloth")}</span></div><div class="stat-value">${formatQty(units)} <span style="font:500 11px 'DM Sans';color:#89948c">jumla</span></div><div class="stat-foot">kutoka miamala ${today.length} ya leo</div></article>
      <article class="stat-card"><div class="stat-top"><span class="stat-label">Aina za bidhaa</span><span class="stat-icon gold">${svgIcon("box")}</span></div><div class="stat-value">${inventory} <span style="font:500 11px 'DM Sans';color:#89948c">aina</span></div><div class="stat-foot">${low.length ? `<span class="positive">${low.length} zinahitaji stock</span>` : "Bidhaa zote zipo kwenye kiwango"}</div></article>
      <article class="stat-card"><div class="stat-top"><span class="stat-label">Wateja wanatudai</span><span class="stat-icon red">${svgIcon("wallet")}</span></div><div class="stat-value">${money(receivable)}</div><div class="stat-foot">salio la madeni ya wateja</div></article>
    </div>
    <div class="dashboard-grid">
      <section class="panel panel-pad"><div class="panel-heading"><div><h2>Mwenendo wa mauzo</h2><p>Jumla ya mauzo yako kwa siku 7 zilizopita</p></div><select class="select-mini" id="chart-range"><option value="7">Siku 7</option><option value="30">Siku 30</option></select></div><div class="chart-summary"><strong>${money(sum(data.sales.filter(s => new Date(s.date).getTime() >= Date.now() - 7 * 86400000), s => s.total))}</strong><span>Jumla ya siku 7</span></div>${chartMarkup(7)}</section>
      <section class="panel panel-pad"><div class="panel-heading"><div><h2>Stock inayoisha</h2><p>Bidhaa zilizo chini ya kiwango chako</p></div><a href="#products" class="panel-link" data-page="products">Tazama zote →</a></div><div class="low-stock-list">${lowMarkup}</div></section>
    </div>
    <section class="panel"><div class="panel-pad panel-heading"><div><h2>Mauzo ya hivi karibuni</h2><p>Shughuli za karibuni kwenye duka lako</p></div><a href="#reports" class="panel-link" data-page="reports">Ripoti zote →</a></div><div class="sales-table-wrap"><table class="data-table"><thead><tr><th>NA. YA MAUZO</th><th>MTEJA</th><th>MUDA</th><th>NJIA YA MALIPO</th><th>JUMLA</th><th>HALI</th></tr></thead><tbody>${saleRows(latest)}</tbody></table></div></section>`;
}

function renderProducts() {
  const filtered = data.products.filter(p => {
    const query = productSearch.trim().toLowerCase();
    const matches = !query || `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(query);
    const matchFilter = productFilter === "all" || (productFilter === "low" && p.stock > 0 && p.stock <= p.lowStock) || (productFilter === "out" && p.stock <= 0);
    return matches && matchFilter;
  });
  const actions = `<button class="button primary" data-action="add-product"><span class="plus">＋</span> Ongeza bidhaa</button>`;
  const rows = filtered.map(p => {
    const stockClass = p.stock <= 0 ? "out" : p.stock <= p.lowStock ? "low" : "good";
    return `<tr><td><div class="table-product">${categoryProductThumb(p)}<div><strong>${escapeHtml(p.name)}</strong><div class="subdued">${escapeHtml(p.sku)}</div></div></div></td><td>${escapeHtml(p.category)}</td><td><strong>${money(p.price)}</strong><div class="subdued">kwa ${escapeHtml(p.unit)}</div></td><td><span class="stock-badge ${stockClass}">${formatQty(p.stock)} ${escapeHtml(p.unit)}${p.stock <= p.lowStock ? " · chini" : ""}</span></td><td>${p.lowStock} ${escapeHtml(p.unit)}</td><td><div class="actions-cell"><button class="text-action" data-action="edit-product" data-id="${escapeHtml(p.id)}">Hariri</button><button class="text-action danger" data-action="delete-product" data-id="${escapeHtml(p.id)}">Futa</button></div></td></tr>`;
  }).join("") || `<tr><td colspan="6"><div class="empty-state">Hakuna bidhaa zinazolingana na utafutaji wako.</div></td></tr>`;
  return `${pageHead("Bidhaa na stock", "Simamia vitambaa, bei na kiwango cha tahadhari.", actions)}<section class="panel"><div class="filter-row" style="padding:14px 14px 0"><div class="filter-tabs"><button class="filter-tab ${productFilter === "all" ? "active" : ""}" data-filter="all">Bidhaa zote <span>${data.products.length}</span></button><button class="filter-tab ${productFilter === "low" ? "active" : ""}" data-filter="low">Stock ndogo <span>${data.products.filter(p => p.stock > 0 && p.stock <= p.lowStock).length}</span></button><button class="filter-tab ${productFilter === "out" ? "active" : ""}" data-filter="out">Imeisha <span>${data.products.filter(p => p.stock <= 0).length}</span></button></div><label class="search-wrap">${svgIcon("search")}<input id="product-search" value="${escapeHtml(productSearch)}" placeholder="Tafuta bidhaa au SKU..."></label></div><div class="inventory-card"><div class="sales-table-wrap"><table class="data-table"><thead><tr><th>BIDHAA</th><th>KUNDI</th><th>BEI YA KUUZA</th><th>STOCK ILIYOPO</th><th>TAHADHARI</th><th>VITENDO</th></tr></thead><tbody>${rows}</tbody></table></div></div></section><p class="muted" style="font-size:9px;padding:0 4px;margin-top:10px">Stock hupungua yenyewe kila bidhaa inapouzwa kupitia POS.</p>`;
}

function renderPos() {
  const categories = ["Zote", ...new Set(data.products.map(p => p.category))];
  const shown = data.products.filter(p => {
    const q = posSearch.toLowerCase();
    return (!q || `${p.name} ${p.sku}`.toLowerCase().includes(q)) && (posCategory === "Zote" || p.category === posCategory);
  });
  const cards = shown.map(p => `<button class="pos-product ${p.stock <= 0 ? "out" : ""}" data-action="add-to-cart" data-id="${escapeHtml(p.id)}" ${p.stock <= 0 ? "disabled" : ""}><span class="pos-product-art ${escapeHtml(p.pattern || "green")}"><span class="art-tag">${escapeHtml(p.category)}</span></span><span class="pos-product-name">${escapeHtml(p.name)}</span><span class="pos-product-meta"><strong>${money(p.price)}</strong><small>${p.stock <= 0 ? "Imeisha" : `${formatQty(p.stock)} ${escapeHtml(p.unit)} zipo`}</small></span></button>`).join("") || `<div class="empty-state" style="grid-column:1/-1">Hakuna bidhaa zilizopatikana.</div>`;
  return `${pageHead("Mauzo ya POS", "Chagua kitenge, weka kiasi, kisha kamilisha mauzo.", `<span class="today-chip">${new Intl.DateTimeFormat("sw-TZ", { day: "numeric", month: "short", year: "numeric" }).format(new Date())}</span>`, role === "seller" ? "SEHEMU YA MUUZAJI" : "SEHEMU YA MAUZO")}
    <div class="pos-layout"><section><div class="pos-tools"><label class="search-wrap">${svgIcon("search")}<input id="pos-search" value="${escapeHtml(posSearch)}" placeholder="Tafuta kitenge, SKU..."></label><div class="pos-categories">${categories.map(c => `<button class="category-chip ${c === posCategory ? "active" : ""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}</div></div><div class="pos-product-grid">${cards}</div></section>
    <aside class="panel panel-pad cart-panel"><div class="cart-heading"><div><h2>Muamala wa sasa</h2><span class="panel-subtitle">${new Intl.DateTimeFormat("sw-TZ", { hour: "2-digit", minute: "2-digit" }).format(new Date())}</span></div><span class="cart-count">${cart.length}</span></div><div class="cart-lines">${cart.length ? cart.map((line, i) => `<div class="cart-line">${categoryProductThumb(productById(line.productId) || { category: "KT", pattern: "green" })}<div class="cart-line-info"><strong>${escapeHtml(line.name)}</strong><small>${money(line.price)} / ${escapeHtml(line.unit)}</small><div class="qty-control"><button data-action="qty-minus" data-index="${i}" aria-label="Punguza kiasi">−</button><span>${formatQty(line.qty)} ${escapeHtml(line.unit)}</span><button data-action="qty-plus" data-index="${i}" aria-label="Ongeza kiasi">+</button></div></div><strong class="cart-line-price">${money(line.price * line.qty)}</strong></div>`).join("") : `<div class="cart-empty"><div><span>▧</span>Chagua kitenge kuanza kuuza</div></div>`}</div><div class="cart-divider"></div><div class="cart-subtotal"><span>Jumla ya bidhaa</span><span>${money(cartTotal())}</span></div><div class="cart-subtotal"><span>Idadi ya vipimo</span><span>${formatQty(sum(cart, l => l.qty))}</span></div><div class="cart-total"><span>Jumla</span><strong>${money(cartTotal())}</strong></div><div class="payment-label">Njia ya malipo</div><div class="payment-options">${["Taslimu", "M-Pesa", "Deni"].map((t, i) => `<button class="payment-choice ${paymentType === t ? "active" : ""}" data-payment="${t}">${i === 0 ? "Cash" : i === 1 ? "M-Pesa" : "Mteja anakopa"}</button>`).join("")}</div><button class="button primary cart-checkout" data-action="checkout" ${cart.length ? "" : "disabled"}>Kamilisha mauzo <span>→</span></button><p class="cart-note">Stock itapunguzwa moja kwa moja baada ya mauzo.</p></aside></div>`;
}
function cartTotal() { return sum(cart, line => line.price * line.qty); }

function renderDebts() {
  const receivable = sum(data.debts.filter(d => d.type === "receivable"), d => Math.max(0, d.amount - d.paid));
  const payable = sum(data.debts.filter(d => d.type === "payable"), d => Math.max(0, d.amount - d.paid));
  const overdue = data.debts.filter(d => d.type === "receivable" && d.amount > d.paid && d.dueDate < localDateKey()).length;
  const filtered = data.debts.filter(d => d.type === debtType).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const rows = filtered.map(d => {
    const remaining = Math.max(0, d.amount - d.paid);
    const status = debtStatus(d);
    const emailLine = d.partyEmail ? `<div class="debt-email">${escapeHtml(d.partyEmail)}</div>` : `<div class="debt-email missing">Email haijawekwa</div>`;
    return `<tr><td><div class="debt-person"><span class="person-avatar ${debtType === "payable" ? "supplier" : ""}">${escapeHtml(d.party.split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase())}</span><div><strong>${escapeHtml(d.party)}</strong>${emailLine}<span class="status ${status.className}">${status.label}</span></div></div></td><td>${escapeHtml(d.note || "—")}</td><td>${shortDate(localDateKey(new Date(d.date)))}</td><td><span class="${debtType === "receivable" ? "balance-positive" : "balance-negative"}">${money(remaining)}</span><div class="subdued">Jumla ${money(d.amount)} · Imelipwa ${money(d.paid || 0)}</div></td><td><div class="debt-actions"><button class="button small" data-action="edit-debt" data-id="${escapeHtml(d.id)}">Hariri</button>${remaining ? `<button class="button small soft" data-action="record-payment" data-id="${escapeHtml(d.id)}">${debtType === "receivable" ? "Pokea malipo" : "Lipa deni"}</button>` : ""}</div></td></tr>`;
  }).join("") || `<tr><td colspan="5"><div class="empty-state">Hakuna kumbukumbu kwenye kundi hili. Ongeza deni jipya kuanza.</div></td></tr>`;
  return `${pageHead("Madeni", "Rekodi madeni, hali ya malipo na taarifa za wadai au wadaiwa.", `<button class="button primary" data-action="add-debt"><span class="plus">＋</span> Rekodi deni</button>`)}<div class="debts-summary"><div class="debt-stat"><span>Tunamdai</span><strong style="color:#bd7945">${money(receivable)}</strong></div><div class="debt-stat"><span>Tunadaiwa</span><strong style="color:#667f95">${money(payable)}</strong></div><div class="debt-stat"><span>Madeni tunayodai yaliyochelewa</span><strong>${overdue} <span style="font:500 10px 'DM Sans';color:#909a92">akaunti</span></strong></div></div><section class="panel"><div class="debt-tabs"><button class="debt-tab ${debtType === "receivable" ? "active" : ""}" data-debt-type="receivable">Tunamdai <span>(${data.debts.filter(d => d.type === "receivable" && d.amount > d.paid).length})</span></button><button class="debt-tab ${debtType === "payable" ? "active" : ""}" data-debt-type="payable">Tunadaiwa <span>(${data.debts.filter(d => d.type === "payable" && d.amount > d.paid).length})</span></button></div><div class="sales-table-wrap"><table class="data-table"><thead><tr><th>${debtType === "receivable" ? "MDAIWA / MTEJA" : "MDAI / MSAMBAZAJI"}</th><th>MAELEZO</th><th>TAREHE YA KUREKODI</th><th>SALIO LILILOBAKI</th><th>VITENDO</th></tr></thead><tbody>${rows}</tbody></table></div></section><p class="muted" style="font-size:9px;padding:0 4px">Malipo hupunguza salio na kutuma taarifa kwa email. Kwa deni la mauzo ya POS lisilo na email, bonyeza Hariri uongeze email ya mhusika.</p>`;
}

function dailyGroups() {
  const groups = new Map();
  data.sales.forEach(s => {
    const key = localDateKey(new Date(s.date));
    if (!groups.has(key)) groups.set(key, { date: key, total: 0, count: 0, units: 0, cash: 0, credit: 0 });
    const g = groups.get(key); g.total += s.total; g.count++; g.units += sum(s.items || [], item => item.qty);
    if (s.status === "credit") g.credit += s.total; else g.cash += s.total;
  });
  return [...groups.values()].sort((a, b) => b.date.localeCompare(a.date));
}
function monthlyGroups() {
  const groups = new Map();
  data.sales.forEach(s => {
    const key = localDateKey(new Date(s.date)).slice(0, 7);
    if (!groups.has(key)) groups.set(key, { date: key, total: 0, count: 0, units: 0, cash: 0, credit: 0 });
    const g = groups.get(key); g.total += s.total; g.count++; g.units += sum(s.items || [], item => item.qty);
    if (s.status === "credit") g.credit += s.total; else g.cash += s.total;
  });
  return [...groups.values()].sort((a, b) => b.date.localeCompare(a.date));
}
function renderReports() {
  const selected = data.sales.filter(s => reportMode === "daily" ? localDateKey(new Date(s.date)) === reportDate : localDateKey(new Date(s.date)).startsWith(reportMonth));
  const total = sum(selected, s => s.total), units = sum(selected, s => sum(s.items || [], i => i.qty));
  const groups = reportMode === "daily" ? dailyGroups() : monthlyGroups();
  const periodLabel = key => reportMode === "daily" ? longDate(new Date(`${key}T12:00:00`)) : new Intl.DateTimeFormat("sw-TZ", { month: "long", year: "numeric" }).format(new Date(`${key}-01T12:00:00`));
  const rows = groups.map(g => `<tr><td><strong>${periodLabel(g.date)}</strong></td><td>${g.count}</td><td>${formatQty(g.units)}</td><td><strong>${money(g.total)}</strong></td><td>${money(g.cash)}</td><td>${g.credit ? `<span class="status credit">${money(g.credit)} deni</span>` : '<span class="status paid">Hakuna deni</span>'}</td><td><button class="text-action" data-action="${reportMode === "daily" ? "view-day" : "view-month"}" data-${reportMode === "daily" ? "date" : "month"}="${g.date}">Fungua</button></td></tr>`).join("") || `<tr><td colspan="7"><div class="empty-state">Ripoti itaonekana mauzo yakisharekodiwa.</div></td></tr>`;
  const periodControl = reportMode === "daily" ? `<input class="select-mini" type="date" id="report-date" value="${reportDate}" style="height:32px">` : `<input class="select-mini" type="month" id="report-month" value="${reportMonth}" style="height:32px">`;
  const groupsLabel = reportMode === "daily" ? `${groups.length} siku zenye shughuli` : `${groups.length} miezi yenye shughuli`;
  return `${pageHead("Ripoti za mauzo", "Ripoti hujikusanya zenyewe kila mauzo yanaporekodiwa.", `<div class="report-toolbar"><div class="filter-tabs"><button class="filter-tab ${reportMode === "daily" ? "active" : ""}" data-report-mode="daily">Kila siku</button><button class="filter-tab ${reportMode === "monthly" ? "active" : ""}" data-report-mode="monthly">Kila mwezi</button></div><label class="field" style="flex-direction:row;align-items:center;gap:6px">${svgIcon("calendar")}${periodControl}</label><button class="button" data-action="export-report">${svgIcon("download")} Pakua CSV</button></div>`)}<div class="report-kpis"><div class="report-kpi"><span>Mauzo ya ${reportMode === "daily" ? shortDate(reportDate) : periodLabel(reportMonth)}</span><strong>${money(total)}</strong></div><div class="report-kpi"><span>Idadi ya miamala</span><strong>${selected.length} <span style="font:500 10px 'DM Sans';color:#939d95">mauzo</span></strong></div><div class="report-kpi"><span>Vitengo vilivyouzwa</span><strong>${formatQty(units)} <span style="font:500 10px 'DM Sans';color:#939d95">mita/vipande</span></strong></div></div><section class="panel"><div class="panel-pad panel-heading"><div><h2>Muhtasari wa ${reportMode === "daily" ? "kila siku" : "kila mwezi"}</h2><p>Mauzo, kiasi na mikopo kwa ${reportMode === "daily" ? "kila siku" : "kila mwezi"}</p></div><span class="panel-subtitle">${groupsLabel}</span></div><div class="sales-table-wrap"><table class="data-table"><thead><tr><th>${reportMode === "daily" ? "TAREHE" : "MWEZI"}</th><th>MIAMALA</th><th>VITENGO</th><th>JUMLA YA MAUZO</th><th>IMELIPWA</th><th>MADENI</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><div class="report-table-note">Ripoti inajumuisha mauzo yaliyorekodiwa kwenye mfumo huu. Thamani ni mauzo ghafi; gharama ya bidhaa haijawekwa.</div></section>`;
}

function renderAlerts() {
  const alerts = allAlerts(), read = new Set(data.readAlerts || []);
  const cards = alerts.map(a => `<article class="alert-card"><span class="alert-card-icon">${svgIcon(a.kind === "debt" ? "wallet" : "alert")}</span><div class="alert-card-content"><strong>${escapeHtml(a.title)}</strong><p>${escapeHtml(a.body)}</p></div><span class="alert-time">${a.kind === "debt" ? `Tarehe ${shortDate(a.date)}` : timeAgo(a.date)}</span>${read.has(a.id) ? '<span class="status paid">Imesomwa</span>' : `<button class="alert-clear" data-action="read-alert" data-id="${escapeHtml(a.id)}">Soma</button>`}${a.productId ? `<button class="text-action" data-action="edit-product" data-id="${escapeHtml(a.productId)}">Ongeza stock</button>` : ""}</article>`).join("");
  return `${pageHead("Arifa", "Tahadhari za bidhaa na madeni zinazohitaji ufuatiliaji.", alerts.some(a => !read.has(a.id)) ? `<button class="button" data-action="read-all-alerts">Weka zote zimesomwa</button>` : "")}<div class="alert-list">${cards || `<section class="panel empty-state">Hakuna arifa mpya kwa sasa. Tutakuarifu bidhaa zikifika kiwango cha chini.</section>`}</div>`;
}
function renderPage() {
  const root = document.getElementById("page-content");
  const pages = { dashboard: renderDashboard, products: renderProducts, pos: renderPos, debts: renderDebts, reports: renderReports, alerts: renderAlerts };
  root.innerHTML = (pages[currentPage] || renderDashboard)();
}

function addToCart(id) {
  const product = productById(id); if (!product || product.stock <= 0) return;
  const line = cart.find(i => i.productId === id); const step = product.unit === "mita" ? 0.5 : 1;
  if (line) {
    if (line.qty + step > product.stock) return toast("Stock haitoshi kwa kiasi hicho.", true);
    line.qty = Number((line.qty + step).toFixed(1));
  } else cart.push({ productId: product.id, name: product.name, price: Number(product.price), qty: step, unit: product.unit });
  renderPage();
}
function adjustCart(index, direction) {
  const line = cart[index]; if (!line) return;
  const product = productById(line.productId), step = line.unit === "mita" ? 0.5 : 1;
  const next = Number((line.qty + direction * step).toFixed(1));
  if (next <= 0) cart.splice(index, 1);
  else if (product && next > product.stock) toast("Stock haitoshi kwa kiasi hicho.", true);
  else line.qty = next;
  renderPage();
}
function toast(message, error = false) {
  const stack = document.getElementById("toast-stack"), node = document.createElement("div");
  node.className = `toast ${error ? "error" : ""}`; node.innerHTML = `<i></i><span>${escapeHtml(message)}</span>`; stack.appendChild(node);
  setTimeout(() => node.remove(), 3400);
}
function openModal(title, subtitle, body, footer, wide = false) {
  document.getElementById("modal-root").innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><div class="modal-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><button class="modal-close" data-action="close-modal" aria-label="Funga">×</button></div><form id="modal-form"><div class="modal-body">${body}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ""}</form></section></div>`;
  document.querySelector(".modal-backdrop").addEventListener("click", e => { if (e.target.classList.contains("modal-backdrop")) closeModal(); });
  document.querySelector(".modal")?.addEventListener("click", e => e.stopPropagation());
}
function closeModal() { document.getElementById("modal-root").innerHTML = ""; }
function openProductModal(product = null) {
  const editing = Boolean(product);
  const categories = ["Wax", "Premium", "Ankara", "Holland", "Plain", "Kanga", "Nyingine"];
  const body = `<div class="form-grid"><div class="field full"><label for="f-name">Jina la bidhaa *</label><input id="f-name" name="name" required value="${escapeHtml(product?.name || "")}" placeholder="Mf. Kitenge Wax Royal"></div><div class="field"><label for="f-sku">SKU / namba ya bidhaa</label><input id="f-sku" name="sku" value="${escapeHtml(product?.sku || "")}" placeholder="Itajazwa yenyewe"></div><div class="field"><label for="f-category">Kundi la bidhaa</label><select id="f-category" name="category">${categories.map(c => `<option ${product?.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div><div class="field"><label for="f-price">Bei ya kuuza (${escapeHtml(currencyLabel())}) *</label><input id="f-price" name="price" type="number" min="1" step="1" required value="${product?.price ?? ""}" placeholder="Mf. 1800"></div><div class="field"><label for="f-unit">Unauza kwa</label><select id="f-unit" name="unit"><option value="mita" ${product?.unit === "mita" ? "selected" : ""}>Mita</option><option value="kipande" ${product?.unit === "kipande" ? "selected" : ""}>Kipande</option><option value="roll" ${product?.unit === "roll" ? "selected" : ""}>Roli</option></select></div><div class="field"><label for="f-stock">Stock iliyopo *</label><input id="f-stock" name="stock" type="number" min="0" step="0.5" required value="${product?.stock ?? ""}" placeholder="Mf. 24"></div><div class="field"><label for="f-low">Nipe arifa ikibaki</label><input id="f-low" name="lowStock" type="number" min="0" step="0.5" value="${product?.lowStock ?? 5}"></div></div>`;
  openModal(editing ? "Hariri bidhaa" : "Ongeza bidhaa mpya", editing ? "Sasisha bei, stock au taarifa za bidhaa." : "Weka taarifa za kitenge chako kwenye duka.", body, `<button type="button" class="button" data-action="close-modal">Ghairi</button><button class="button primary" type="submit">${editing ? "Hifadhi mabadiliko" : "Ongeza bidhaa"}</button>`);
  document.getElementById("modal-form").addEventListener("submit", e => {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const name = String(form.get("name")).trim(), price = Number(form.get("price")), stock = Number(form.get("stock"));
    if (!name || price <= 0 || stock < 0) return toast("Tafadhali hakiki taarifa ulizoweka.", true);
    const sku = String(form.get("sku")).trim() || nextSku();
    if (data.products.some(existing => existing.id !== product?.id && String(existing.sku || "").toLowerCase() === sku.toLowerCase())) return toast("Namba hiyo ya SKU tayari inatumika.", true);
    const record = { id: product?.id || `p${Date.now()}`, name, sku, category: String(form.get("category")), price, stock, lowStock: Number(form.get("lowStock")) || 0, unit: String(form.get("unit")), pattern: product?.pattern || ["green", "pink", "blue", "gold", "purple"][data.products.length % 5] };
    if (editing) {
      data.products = data.products.map(p => p.id === product.id ? record : p);
      if (record.stock > record.lowStock) {
        data.readAlerts = (data.readAlerts || []).filter(alertId => alertId !== `stock-${record.id}`);
        data.notifications = (data.notifications || []).filter(notification => notification.id !== `stock-${record.id}`);
      }
    } else data.products.push(record);
    save(); closeModal(); updateShell(); toast(editing ? "Bidhaa imesasishwa." : "Bidhaa imeongezwa dukani.");
  });
}
function openCheckout() {
  if (!cart.length) return;
  const hasCredit = paymentType === "Deni";
  const body = `<div class="receipt-success" style="padding:0 0 12px"><div class="success-mark">${svgIcon("bag")}</div><h3>Thibitisha mauzo</h3><p>Bidhaa ${cart.length} · Jumla ya kulipwa ni<br><span class="receipt-total">${money(cartTotal())}</span></p></div><div class="form-grid"><div class="field full"><label for="checkout-name">${hasCredit ? "Jina la mteja *" : "Jina la mteja (hiari)"}</label><input id="checkout-name" name="customer" ${hasCredit ? "required" : ""} placeholder="${hasCredit ? "Jina la mteja anayekopa" : "Walk-in / jina la mteja"}"></div>${hasCredit ? `<div class="field full"><label for="checkout-due">Tarehe ya kulipa</label><input id="checkout-due" name="dueDate" type="date" value="${localDateKey(new Date(Date.now() + 7 * 86400000))}"></div>` : `<div class="field full"><span class="field-hint">Stock itapungua moja kwa moja, na mauzo yataonekana kwenye ripoti yako.</span></div>`}</div>`;
  openModal("Kamilisha mauzo", hasCredit ? "Mauzo ya mkopo yataongezwa pia kwenye madeni ya mteja." : `Malipo kwa ${paymentType}. Hakiki kabla ya kuhifadhi.`, body, `<button type="button" class="button" data-action="close-modal">Rudi kwenye kikapu</button><button class="button primary" type="submit">Thibitisha mauzo</button>`);
  document.getElementById("modal-form").addEventListener("submit", async e => {
    e.preventDefault(); const form = new FormData(e.currentTarget), customer = String(form.get("customer") || "").trim() || "Walk-in";
    if (paymentType === "Deni" && customer === "Walk-in") return toast("Weka jina la mteja anayedaiwa.", true);
    for (const line of cart) { const p = productById(line.productId); if (!p || p.stock < line.qty) return toast(`Stock ya ${line.name} haitoshi.`, true); }
    const total = cartTotal(), items = cart.map(line => ({ ...line })), submit = e.currentTarget.querySelector('[type="submit"]');
    submit.disabled = true; submit.textContent = "Inahifadhi...";
    let sale;
    try {
      if (cloud.active) {
        const { data: savedSale, error } = await cloud.client.rpc("record_sale", {
          p_shop_id: cloud.shopId,
          p_customer: customer,
          p_payment: paymentType,
          p_due_date: paymentType === "Deni" ? String(form.get("dueDate") || localDateKey(new Date(Date.now() + 7 * 86400000))) : null,
          p_items: items.map(item => ({ productId: item.productId, qty: item.qty }))
        });
        if (error) throw error;
        sale = savedSale;
        await refreshCloudState(true);
      } else {
        for (const line of cart) {
          const p = productById(line.productId), was = p.stock; p.stock = Number((p.stock - line.qty).toFixed(1));
          if (was > p.lowStock && p.stock <= p.lowStock) data.notifications.push({ id: `stock-${p.id}`, kind: "stock", title: "Stock imefika kiwango cha chini", body: `${p.name} imebaki ${p.stock} ${p.unit}.`, date: new Date().toISOString() });
        }
        sale = { id: `KH-${String(Date.now()).slice(-6)}`, date: new Date().toISOString(), customer, items, total, payment: paymentType, status: paymentType === "Deni" ? "credit" : "paid", seller: role === "seller" ? "Muuzaji" : "Amina M." };
        data.sales.push(sale);
        if (paymentType === "Deni") data.debts.push({ id: `d${Date.now()}`, type: "receivable", party: customer, amount: total, paid: 0, note: `Mauzo ${sale.id}`, dueDate: String(form.get("dueDate") || localDateKey(new Date(Date.now() + 7 * 86400000))), date: sale.date });
        save();
      }
    } catch (error) {
      toast(error.message || "Mauzo hayajahifadhiwa. Hakiki mtandao na stock ujaribu tena.", true);
      submit.disabled = false; submit.textContent = "Thibitisha mauzo"; return;
    }
    cart = []; closeModal(); updateShell();
    openModal("Mauzo yamekamilika!", "Muamala umehifadhiwa na ripoti yako imesasishwa.", `<div class="receipt-success"><div class="success-mark">✓</div><h3>${escapeHtml(sale.id)}</h3><p>${escapeHtml(customer)} · ${items.length} aina ya bidhaa<br><span class="receipt-total">${money(sale.total ?? total)}</span><br>${paymentType === "Deni" ? "Deni limeongezwa kwenye akaunti ya mteja." : `Malipo ya ${escapeHtml(paymentType)} yamerekodiwa.`}</p></div>`, `<button type="button" class="button" data-action="close-modal">Funga</button><button type="button" class="button primary" data-action="new-sale">Mauzo mapya <span>→</span></button>`);
  });
}
function openDebtModal(debt = null) {
  const editing = Boolean(debt);
  const startingStatus = debt?.status || (Number(debt?.paid) >= Number(debt?.amount) ? "paid" : Number(debt?.paid) > 0 ? "partial" : "unpaid");
  const amountPaid = Number(debt?.paid || 0);
  const body = `<div class="form-grid"><div class="field full"><label for="debt-type">Aina ya deni *</label><select name="type" id="debt-type"><option value="receivable" ${(debt?.type || debtType) === "receivable" ? "selected" : ""}>Tunamdai mtu — atatulipa</option><option value="payable" ${(debt?.type || debtType) === "payable" ? "selected" : ""}>Tunadaiwa na mtu — tutamlipa</option></select></div><div class="field"><label for="debt-party">Jina la mdaiwa / mdai *</label><input name="party" id="debt-party" required value="${escapeHtml(debt?.party || "")}" placeholder="Andika jina"></div><div class="field"><label for="debt-email">Email ya mdaiwa / mdai *</label><input name="partyEmail" id="debt-email" type="email" required value="${escapeHtml(debt?.partyEmail || "")}" placeholder="jina@example.com" autocomplete="email"></div><div class="field"><label for="debt-amount">Kiasi cha deni (${escapeHtml(currencyLabel())}) *</label><input name="amount" id="debt-amount" type="number" min="1" step="1" value="${debt?.amount ?? ""}" required placeholder="Mf. 50000"></div><div class="field"><label for="debt-status">Hali ya deni *</label><select name="status" id="debt-status"><option value="unpaid" ${startingStatus === "unpaid" ? "selected" : ""}>Bado halijalipwa</option><option value="partial" ${startingStatus === "partial" ? "selected" : ""}>Sehemu imelipwa</option><option value="paid" ${startingStatus === "paid" ? "selected" : ""}>Limefungwa / limelipwa</option></select></div><div class="field" id="debt-paid-field"><label for="debt-paid">Kiasi kilicholipwa (${escapeHtml(currencyLabel())})</label><input name="paid" id="debt-paid" type="number" min="1" step="1" value="${startingStatus === "partial" ? amountPaid : startingStatus === "paid" ? debt?.amount ?? "" : "0"}" placeholder="Mf. 10000"><span class="field-hint">Jaza kiasi kilichopokelewa au kulipwa hadi sasa.</span></div><div class="field"><label for="debt-due">Tarehe ya kulipa</label><input name="dueDate" id="debt-due" type="date" value="${escapeHtml(debt?.dueDate || localDateKey(new Date(Date.now() + 7 * 86400000)))}"></div><div class="field full"><label for="debt-note">Maelezo</label><input name="note" id="debt-note" value="${escapeHtml(debt?.note || "")}" placeholder="Mf. Mzigo wa kitenge premium"></div><div class="field full"><span class="field-hint">Email itapokea taarifa ya deni na salio lililobaki baada ya kuhifadhi.</span></div></div>`;
  openModal(editing ? "Hariri deni" : "Rekodi deni jipya", "Chagua kama unamdai au unadaiwa, kisha jaza hali na email ya mhusika.", body, `<button type="button" class="button" data-action="close-modal">Ghairi</button><button type="submit" class="button primary">${editing ? "Hifadhi mabadiliko" : "Hifadhi deni"}</button>`);
  const form = document.getElementById("modal-form"), statusField = document.getElementById("debt-status"), paidField = document.getElementById("debt-paid"), amountField = document.getElementById("debt-amount");
  const updatePaidInput = () => {
    const amount = Number(amountField.value), status = statusField.value;
    paidField.disabled = status !== "partial";
    paidField.required = status === "partial";
    paidField.min = status === "partial" ? "1" : "0";
    paidField.max = String(Math.max(0, amount));
    if (status === "unpaid") paidField.value = "0";
    if (status === "paid") paidField.value = amount ? String(amount) : "";
    if (status === "partial" && Number(paidField.value) >= amount) paidField.value = amount > 1 ? String(amount - 1) : "";
  };
  statusField.addEventListener("change", updatePaidInput);
  amountField.addEventListener("input", updatePaidInput);
  updatePaidInput();
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(form), amount = Number(f.get("amount")), status = String(f.get("status")), paid = status === "paid" ? amount : status === "partial" ? Number(f.get("paid")) : 0;
    const party = String(f.get("party")).trim(), partyEmail = String(f.get("partyEmail")).trim();
    if (!party || !partyEmail || amount <= 0 || paid < 0 || paid > amount || (status === "partial" && (paid <= 0 || paid >= amount))) return toast("Hakiki jina, email, kiasi na hali ya deni.", true);
    const submit = form.querySelector('[type="submit"]'); submit.disabled = true; submit.textContent = "Inahifadhi...";
    const previous = debt ? JSON.parse(JSON.stringify(debt)) : null;
    const next = { ...(debt || {}), id: debt?.id || `d-${crypto.randomUUID()}`, type: String(f.get("type")), party, partyEmail, amount, paid, status, note: String(f.get("note") || "").trim() || "Deni jipya", dueDate: String(f.get("dueDate") || localDateKey()), date: debt?.date || new Date().toISOString() };
    if (debt) Object.assign(debt, next); else data.debts.push(next);
    if (!await save()) { if (debt && previous) { Object.keys(debt).forEach(key => delete debt[key]); Object.assign(debt, previous); } else data.debts = data.debts.filter(item => item.id !== next.id); closeModal(); updateShell(); return; }
    closeModal(); updateShell();
    const result = await sendDebtNotification(next, editing ? "updated" : "created");
    if (result.sent) toast(editing ? "Deni limehifadhiwa; email ya mabadiliko imetumwa." : "Deni limehifadhiwa; email ya taarifa imetumwa.");
    else toast("Deni limehifadhiwa, lakini email haikutumwa. Huduma ya email ya Supabase haijawekwa bado.", true);
  });
}
function openPaymentModal(debt) {
  const remaining = debt.amount - debt.paid, receive = debt.type === "receivable";
  const body = `<div class="alert-banner" style="margin:0 0 13px"><span class="alert-banner-icon">${svgIcon("wallet")}</span><div><strong>${escapeHtml(debt.party)}</strong><p>Salio lililobaki: ${money(remaining)}</p></div></div><div class="form-grid"><div class="field full"><label for="payment-amount">${receive ? "Kiasi kilichopokelewa" : "Kiasi kilicholipwa"} (${escapeHtml(currencyLabel())}) *</label><input id="payment-amount" name="amount" type="number" min="1" max="${remaining}" value="${remaining}" required></div><div class="field full"><label for="payment-note">Maelezo (hiari)</label><input id="payment-note" name="note" placeholder="Mf. Malipo ya sehemu ya kwanza"></div></div>`;
  openModal(receive ? "Pokea malipo" : "Lipa msambazaji", `Rekodi ${receive ? "malipo ya mteja" : "malipo kwa msambazaji"}.`, body, `<button type="button" class="button" data-action="close-modal">Ghairi</button><button class="button primary" type="submit">Hifadhi malipo</button>`);
  document.getElementById("modal-form").addEventListener("submit", async e => { e.preventDefault(); const f = new FormData(e.currentTarget), amount = Number(f.get("amount")); if (amount <= 0 || amount > remaining) return toast("Kiasi cha malipo si sahihi.", true); const previous = JSON.parse(JSON.stringify(debt)); debt.paid = Number((debt.paid + amount).toFixed(2)); debt.status = debt.paid >= debt.amount ? "paid" : debt.paid > 0 ? "partial" : "unpaid"; if (f.get("note")) debt.lastPaymentNote = String(f.get("note")); const submit = e.currentTarget.querySelector('[type="submit"]'); submit.disabled = true; submit.textContent = "Inahifadhi..."; if (!await save()) { Object.assign(debt, previous); closeModal(); updateShell(); return; } closeModal(); updateShell(); const result = await sendDebtNotification(debt, "payment", amount); if (result.sent) toast(debt.paid >= debt.amount ? "Deni limefungwa; email ya malipo imetumwa." : "Malipo yamehifadhiwa; email imetumwa kwa mhusika."); else toast("Malipo yamehifadhiwa, lakini email haikutumwa. Hakiki huduma ya email ya Supabase.", true); });
}
function csvEscape(value) {
  let text = String(value ?? "");
  // Prefix spreadsheet formula starters, including after control/space characters.
  if (/^[\u0000-\u0020]*[=+@-]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
function downloadCsv(filename, rows) {
  const csv = "\ufeff" + rows.map(row => row.map(csvEscape).join(",")).join("\r\n");
  const link = document.createElement("a"), url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportReport(date = null) {
  const period = reportMode === "monthly" && date == null ? reportMonth : date;
  const sales = data.sales.filter(s => !period || (reportMode === "monthly" && date == null ? localDateKey(new Date(s.date)).startsWith(period) : localDateKey(new Date(s.date)) === period));
  const rows = [["Namba ya mauzo", "Tarehe", "Mteja", "Bidhaa zilizouzwa", "Jumla ya kiasi", `Jumla (${currencyLabel()})`, "Malipo", "Muuzaji"]];
  sales.forEach(s => rows.push([s.id, new Date(s.date).toLocaleString("sw-KE"), s.customer, s.items.map(i => i.name).join("; "), s.items.map(i => `${formatQty(i.qty)} ${i.unit}`).join("; "), s.total, s.payment, s.seller]));
  const filePeriod = reportMode === "monthly" && date == null ? `mwezi-${period}` : date || "zote";
  downloadCsv(`ripoti-mauzo-${filePeriod}.csv`, rows); toast("Ripoti ya CSV imeshushwa.");
}

document.querySelectorAll(".nav-item").forEach(item => item.addEventListener("click", () => navigate(item.dataset.page)));
document.getElementById("sidebar").addEventListener("click", e => {
  const link = e.target.closest("[data-page]");
  if (link && !link.classList.contains("nav-item")) { e.preventDefault(); navigate(link.dataset.page); }
});
document.getElementById("page-content").addEventListener("click", e => {
  const pageButton = e.target.closest("[data-page]");
  if (pageButton) { e.preventDefault(); navigate(pageButton.dataset.page); return; }
  const filter = e.target.closest("[data-filter]"); if (filter) { productFilter = filter.dataset.filter; renderPage(); return; }
  const category = e.target.closest("[data-category]"); if (category) { posCategory = category.dataset.category; renderPage(); return; }
  const debtTab = e.target.closest("[data-debt-type]"); if (debtTab) { debtType = debtTab.dataset.debtType; renderPage(); return; }
  const mode = e.target.closest("[data-report-mode]"); if (mode) { reportMode = mode.dataset.reportMode; renderPage(); return; }
  const payment = e.target.closest("[data-payment]"); if (payment) { paymentType = payment.dataset.payment; renderPage(); return; }
  const action = e.target.closest("[data-action]"); if (!action) return;
  const id = action.dataset.id;
  switch (action.dataset.action) {
    case "add-product": openProductModal(); break;
    case "edit-product": { const p = productById(id); if (p) openProductModal(p); break; }
    case "delete-product": { const p = productById(id); if (p && confirm(`Ufute bidhaa "${p.name}"? Mauzo yaliyopita yatabaki kwenye ripoti.`)) { data.products = data.products.filter(item => item.id !== id); cart = cart.filter(item => item.productId !== id); save(); updateShell(); toast("Bidhaa imeondolewa kwenye orodha."); } break; }
    case "add-to-cart": addToCart(id); break;
    case "qty-minus": adjustCart(Number(action.dataset.index), -1); break;
    case "qty-plus": adjustCart(Number(action.dataset.index), 1); break;
    case "checkout": openCheckout(); break;
    case "add-debt": openDebtModal(); break;
    case "edit-debt": { const d = data.debts.find(item => item.id === id); if (d) openDebtModal(d); break; }
    case "record-payment": { const d = data.debts.find(item => item.id === id); if (d) openPaymentModal(d); break; }
    case "export-report": exportReport(reportMode === "monthly" ? null : reportDate); break;
    case "export-today": exportReport(localDateKey()); break;
    case "view-day": reportDate = action.dataset.date; navigate("reports"); break;
    case "view-month": reportMode = "monthly"; reportMonth = action.dataset.month; navigate("reports"); break;
    case "read-alert": data.readAlerts = [...new Set([...(data.readAlerts || []), id])]; save(); updateShell(); break;
    case "read-all-alerts": data.readAlerts = [...new Set([...(data.readAlerts || []), ...allAlerts().map(a => a.id)])]; save(); updateShell(); break;
  }
});
document.getElementById("page-content").addEventListener("input", e => {
  if (e.target.id === "product-search") { productSearch = e.target.value; const pos = e.target.selectionStart; renderPage(); const next = document.getElementById("product-search"); next?.focus(); next?.setSelectionRange(pos, pos); }
  if (e.target.id === "pos-search") { posSearch = e.target.value; const pos = e.target.selectionStart; renderPage(); const next = document.getElementById("pos-search"); next?.focus(); next?.setSelectionRange(pos, pos); }
});
document.getElementById("page-content").addEventListener("change", e => {
  if (e.target.id === "report-date") { reportDate = e.target.value || localDateKey(); renderPage(); }
  if (e.target.id === "report-month") { reportMonth = e.target.value || localDateKey().slice(0, 7); renderPage(); }
  if (e.target.id === "chart-range") { reportRange = Number(e.target.value) || 7; const chart = document.querySelector(".chart-box"); if (chart) chart.outerHTML = chartMarkup(reportRange); const subtitle = document.querySelector(".panel-heading p"); if (subtitle) subtitle.textContent = `Jumla ya mauzo yako kwa siku ${reportRange} zilizopita`; }
});
document.getElementById("modal-root").addEventListener("click", e => {
  const close = e.target.closest('[data-action="close-modal"]'); if (close) closeModal();
  if (e.target.closest('[data-action="new-sale"]')) { closeModal(); navigate("pos"); }
});
document.getElementById("role-switch").addEventListener("click", () => document.getElementById("role-menu").classList.toggle("hidden"));
document.getElementById("role-menu").addEventListener("click", async e => {
  const signOut = e.target.closest('[data-auth-action="sign-out"]');
  if (signOut && cloud.enabled) { document.getElementById("role-menu").classList.add("hidden"); await logoutCloud(); return; }
  const copyInvite = e.target.closest('[data-auth-action="copy-invite"]');
  if (copyInvite && cloud.enabled && cloud.inviteCode) {
    try { await navigator.clipboard.writeText(cloud.inviteCode); toast("Msimbo wa mwaliko umenakiliwa. Mpe muuzaji ajiunge."); }
    catch { toast(`Msimbo wa mwaliko wa duka lako ni ${cloud.inviteCode}.`, false); }
    document.getElementById("role-menu").classList.add("hidden"); return;
  }
  const roleButton = e.target.closest("[data-role]");
  if (!roleButton || cloud.enabled) return;
  role = roleButton.dataset.role; localStorage.setItem(ROLE_KEY, role); document.getElementById("role-menu").classList.add("hidden");
  if (role === "seller") currentPage = "pos"; updateShell(); toast(role === "admin" ? "Umeingia kwenye mwonekano wa msimamizi." : "Umeingia kwenye mwonekano wa muuzaji.");
});
document.addEventListener("click", e => { if (!e.target.closest(".role-wrap")) document.getElementById("role-menu").classList.add("hidden"); });
document.getElementById("notification-trigger").addEventListener("click", () => navigate("alerts"));
document.getElementById("top-search").addEventListener("click", () => { const activeRole = cloud.active ? cloud.role : role; const target = activeRole === "seller" ? "pos" : "products"; navigate(target); setTimeout(() => document.getElementById(activeRole === "seller" ? "pos-search" : "product-search")?.focus(), 30); });
document.getElementById("mobile-menu").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("profile-button").addEventListener("click", () => { document.getElementById("role-menu").classList.toggle("hidden"); });

// Apply the same clean line icon style to the permanent navigation and toolbar.
document.querySelectorAll("[data-icon]").forEach(node => { const name = node.dataset.icon; node.innerHTML = svgIcon(name); });
initializeAppInstallation();
if (cloud.enabled && window.supabase?.createClient) startHostedApp();
else if (cloud.enabled) authPanel("Huduma haipatikani", "Maktaba ya kuunganisha hifadhidata haikupakia. Hakikisha kifaa kina mtandao na ufungue ukurasa upya.", "");
else updateShell();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch(error => console.warn("Service worker haijasajiliwa", error)));
}
