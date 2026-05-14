const STORAGE_KEY = "restaurantv2.pos.state";
const STORAGE_RESET_VERSION = 20260514;

const money = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

const ACTIVE_ORDER_STATUSES = ["pending", "kitchen", "ready", "served"];
const ORDER_STATUS = {
  pending: { label: "Pendiente", className: "pending" },
  kitchen: { label: "En cocina", className: "kitchen" },
  ready: { label: "Listo", className: "ready" },
  served: { label: "Servido", className: "served" },
  paid: { label: "Cobrado", className: "paid" },
  settled: { label: "Liquidado", className: "paid" },
  merged: { label: "Unido", className: "paid" },
  cancelled: { label: "Anulado", className: "cancelled" },
};

const ORDER_TYPES = {
  salon: "Salon",
  takeaway: "Para llevar",
  delivery: "Delivery",
};

const DELIVERY_STATUS = {
  pending: "Pendiente",
  preparing: "Preparando",
  sent: "En reparto",
  delivered: "Entregado",
};

const defaultSettings = () => ({
  business: {
    name: "RestaurantV2",
    ruc: "",
    address: "",
    phone: "",
  },
  users: [
    { id: "u_admin", name: "Administrador", role: "admin", pin: "1234", active: true },
    { id: "u_cashier", name: "Caja", role: "cashier", pin: "2222", active: true },
    { id: "u_waiter", name: "Mozo", role: "waiter", pin: "1111", active: true },
    { id: "u_kitchen", name: "Cocina", role: "kitchen", pin: "3333", active: true },
  ],
  security: {
    adminPin: "1234",
  },
  rolePermissions: defaultRolePermissions(),
  currentUserId: "u_waiter",
  currentRole: "waiter",
});

const ROLE_LABELS = {
  admin: "Admin",
  cashier: "Cajero",
  waiter: "Mozo",
  kitchen: "Cocina",
};

const ROLE_PERMISSIONS = {
  admin: {
    views: ["operacion", "cocina", "menu", "inventario", "caja", "resumen", "config"],
    actions: ["orders", "kitchen", "checkout", "cash", "menu", "inventory", "reports", "config"],
  },
  cashier: {
    views: ["operacion", "caja", "resumen"],
    actions: ["orders", "checkout", "cash", "reports"],
  },
  waiter: {
    views: ["operacion", "cocina"],
    actions: ["orders", "kitchen"],
  },
  kitchen: {
    views: ["cocina"],
    actions: ["kitchen"],
  },
};

const VIEW_LABELS = {
  operacion: "Operacion",
  cocina: "Cocina",
  menu: "Menu",
  inventario: "Inventario",
  caja: "Caja",
  resumen: "Resumen",
  config: "Config",
};

const ACTION_LABELS = {
  orders: "Crear y editar comandas",
  kitchen: "Gestionar cocina",
  checkout: "Cobrar pedidos",
  cash: "Abrir/cerrar caja",
  menu: "Editar menu",
  inventory: "Inventario",
  reports: "Reportes",
  config: "Configuracion",
};

function defaultRolePermissions() {
  return Object.fromEntries(Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => [
    role,
    {
      views: [...permissions.views],
      actions: [...permissions.actions],
    },
  ]));
}

function normalizeUsers(users = []) {
  const defaultUsers = defaultSettings().users;
  const builtInRoles = {
    u_admin: "admin",
    u_cashier: "cashier",
    u_waiter: "waiter",
    u_kitchen: "kitchen",
  };
  const byId = new Map();

  users.forEach((user) => {
    if (!user?.id) return;
    byId.set(user.id, {
      ...user,
      name: String(user.name || "").trim() || defaultUsers.find((item) => item.id === user.id)?.name || "Usuario",
      role: ROLE_PERMISSIONS[user.role] ? user.role : "waiter",
      pin: String(user.pin || defaultUsers.find((item) => item.id === user.id)?.pin || "0000"),
      active: user.active ?? true,
    });
  });

  defaultUsers.forEach((user) => {
    if (!byId.has(user.id)) {
      byId.set(user.id, { ...user });
    }
  });

  return Array.from(byId.values()).map((user) => {
    if (builtInRoles[user.id]) {
      return {
        ...user,
        role: builtInRoles[user.id],
        active: user.id === "u_admin" ? true : user.active,
      };
    }
    return user;
  });
}

function normalizeRolePermissions(savedPermissions = {}) {
  const defaults = defaultRolePermissions();
  return Object.fromEntries(Object.entries(defaults).map(([role, permissions]) => {
    if (role === "admin") return [role, permissions];
    const saved = savedPermissions?.[role] || {};
    return [
      role,
      {
        views: (saved.views || permissions.views).filter((view) => VIEW_LABELS[view]),
        actions: (saved.actions || permissions.actions).filter((action) => ACTION_LABELS[action]),
      },
    ];
  }));
}

const demoState = () => ({
  storageVersion: STORAGE_RESET_VERSION,
  tables: [
    { id: "t1", name: "Mesa 1", zone: "Salon" },
    { id: "t2", name: "Mesa 2", zone: "Salon" },
    { id: "t3", name: "Mesa 3", zone: "Salon" },
    { id: "t4", name: "Mesa 4", zone: "Salon" },
    { id: "t5", name: "Terraza 1", zone: "Terraza" },
    { id: "t6", name: "Barra", zone: "Barra" },
  ],
  products: [
    { id: "p1", name: "Lomo saltado", price: 25, category: "Platos", type: "fixed", active: true, trackStock: true, stockUnlimited: false, stock: 18, minStock: 5 },
    { id: "p2", name: "Pollo broaster", price: 18, category: "Platos", type: "fixed", active: true, trackStock: true, stockUnlimited: false, stock: 24, minStock: 6 },
    { id: "p3", name: "Arroz chaufa", price: 16, category: "Platos", type: "fixed", active: true, trackStock: true, stockUnlimited: false, stock: 20, minStock: 5 },
    { id: "p4", name: "Menu ejecutivo", price: 14, category: "Menu dia", type: "daily", active: true, trackStock: true, stockUnlimited: false, stock: 30, minStock: 8 },
    { id: "p5", name: "Sopa del dia", price: 8, category: "Menu dia", type: "daily", active: true, stockUnlimited: false, trackStock: true, stock: 16, minStock: 4 },
    { id: "p6", name: "Inca Kola", price: 5, category: "Bebidas", type: "fixed", active: true, trackStock: true, stockUnlimited: false, stock: 48, minStock: 12 },
    { id: "p7", name: "Cubierto", price: 2, category: "Servicio", type: "fixed", active: true, trackStock: true, stockUnlimited: true, stock: 0, minStock: 0 },
  ],
  orders: [],
  customers: [
    { id: "c1", name: "Cliente frecuente" },
  ],
  reservations: [],
  cashSessions: [],
  cashMovements: [],
  inventoryMovements: [],
  settings: defaultSettings(),
});

let state = loadState();
let selectedView = "operacion";
let selectedTableId = state.tables[0]?.id || null;
let productFilter = "all";
let selectedTicketOrderId = null;
let selectedTicketKind = "sale";
let appDialogResolve = null;
let appDialogConfig = null;
let orderMenuCategory = "all";
let sessionActive = false;
let splitDraft = {};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return demoState();

  try {
    const parsed = JSON.parse(saved);
    if (parsed.storageVersion !== STORAGE_RESET_VERSION) {
      const freshState = demoState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(freshState));
      return freshState;
    }

    const merged = {
      ...demoState(),
      ...parsed,
      tables: parsed.tables || [],
      products: parsed.products || [],
      orders: parsed.orders || [],
      customers: parsed.customers || [],
      reservations: parsed.reservations || [],
      cashSessions: parsed.cashSessions || [],
      cashMovements: parsed.cashMovements || [],
      inventoryMovements: parsed.inventoryMovements || [],
      settings: {
        ...defaultSettings(),
        ...(parsed.settings || {}),
        business: {
          ...defaultSettings().business,
          ...(parsed.settings?.business || {}),
        },
        users: parsed.settings?.users || defaultSettings().users,
        security: {
          ...defaultSettings().security,
          ...(parsed.settings?.security || {}),
        },
        rolePermissions: normalizeRolePermissions(parsed.settings?.rolePermissions),
      },
    };

    merged.settings.users = normalizeUsers(merged.settings.users);
    merged.settings.rolePermissions = normalizeRolePermissions(merged.settings.rolePermissions);
    const adminUser = merged.settings.users.find((user) => user.id === "u_admin");
    if (adminUser) adminUser.pin = String(merged.settings.security?.adminPin || adminUser.pin || "1234");

    merged.settings.currentRole = ROLE_PERMISSIONS[merged.settings.currentRole] ? merged.settings.currentRole : "waiter";

    if (!merged.settings.users.some((user) => user.id === merged.settings.currentUserId && user.active)) {
      const fallbackUser = merged.settings.users.find((user) => user.role === merged.settings.currentRole && user.active)
        || merged.settings.users.find((user) => user.active)
        || defaultSettings().users[0];
      merged.settings.currentUserId = fallbackUser.id;
    }

    const activeUser = merged.settings.users.find((user) => user.id === merged.settings.currentUserId && user.active);
    merged.settings.currentRole = activeUser?.role || "waiter";

    merged.tables = merged.tables.map((table) => ({
      ...table,
      zone: table.zone || "Salon",
    }));

    merged.products = merged.products.map((product) => ({
      ...product,
      trackStock: product.trackStock ?? false,
      stockUnlimited: product.stockUnlimited ?? false,
      stock: Number(product.stock || 0),
      minStock: Number(product.minStock || 0),
    }));

    merged.orders = merged.orders.map((order) => ({
      ...order,
      status: order.status === "open" ? "pending" : order.status,
      customerName: order.customerName || "",
      orderType: ORDER_TYPES[order.orderType] ? order.orderType : "salon",
      deliveryStatus: DELIVERY_STATUS[order.deliveryStatus] ? order.deliveryStatus : "pending",
      items: (order.items || []).map((item) => ({
        ...item,
        id: item.id || uid("item"),
        note: item.note || "",
      })),
    }));

    merged.customers = merged.customers
      .map((customer) => ({
        id: customer.id || uid("customer"),
        name: String(customer.name || "").trim(),
      }))
      .filter((customer) => customer.name);

    merged.reservations = merged.reservations.map((reservation) => ({
      ...reservation,
      customerName: reservation.customerName || "",
      tableId: reservation.tableId || merged.tables[0]?.id || "",
      date: reservation.date || "",
      time: reservation.time || "",
      notes: reservation.notes || "",
      status: reservation.status || "active",
    }));

    return merged;
  } catch {
    return demoState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetToDemoData() {
  localStorage.removeItem(STORAGE_KEY);
  state = demoState();
  state.settings.currentUserId = "u_admin";
  state.settings.currentRole = "admin";
  selectedView = "operacion";
  selectedTableId = state.tables[0]?.id || null;
  productFilter = "all";
  selectedTicketOrderId = null;
  selectedTicketKind = "sale";
  orderMenuCategory = "all";
  sessionActive = true;
  splitDraft = {};
  saveState();
  renderLogin();
  $("#loginPin").value = "";
  $("#loginScreen").classList.add("hidden");
  $("#appShell").classList.remove("hidden");
  render();
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function formatMoney(value) {
  return money.format(Number(value || 0));
}

function paymentLabel(method) {
  return {
    efectivo: "Efectivo",
    tarjeta: "Tarjeta",
    yape: "Yape / Plin",
    mixto: "Mixto",
  }[method] || method || "-";
}

function orderTypeLabel(type) {
  return ORDER_TYPES[type] || ORDER_TYPES.salon;
}

function deliveryStatusLabel(status) {
  return DELIVERY_STATUS[status] || DELIVERY_STATUS.pending;
}

function currentUser() {
  const users = state.settings?.users || defaultSettings().users;
  return users.find((user) => user.id === state.settings?.currentUserId && user.active)
    || users.find((user) => user.active)
    || defaultSettings().users[0];
}

function currentRole() {
  return currentUser().role || state.settings?.currentRole || "waiter";
}

function userName(userId) {
  return state.settings?.users?.find((user) => user.id === userId)?.name || "Sin usuario";
}

function can(action) {
  return state.settings?.rolePermissions?.[currentRole()]?.actions.includes(action) || false;
}

function canView(view) {
  return state.settings?.rolePermissions?.[currentRole()]?.views.includes(view) || false;
}

function ensureAllowedView() {
  if (canView(selectedView)) return;
  selectedView = state.settings?.rolePermissions?.[currentRole()]?.views[0] || "operacion";
}

function requirePermission(action, message = "Tu rol no permite esta accion.") {
  if (can(action)) return true;
  showToast(message);
  return false;
}

function tableName(tableId) {
  return state.tables.find((table) => table.id === tableId)?.name || "Mesa";
}

function roleAccessSummary(role) {
  return {
    admin: "Acceso total.",
    cashier: "Caja, cobros y resumen.",
    waiter: "Pedidos, mesas y cocina.",
    kitchen: "Solo pantalla de cocina.",
  }[role] || "Rol sin permisos.";
}

function adminPin() {
  return String(state.settings?.security?.adminPin || "1234");
}

async function confirmAdminAccess() {
  const pin = await modalInput({
    eyebrow: "Seguridad",
    title: "Clave de administrador",
    message: "Ingresa el PIN para activar el perfil Admin.",
    label: "PIN",
    type: "password",
    inputMode: "numeric",
    confirmText: "Ingresar",
  });

  if (pin === null) return false;
  if (pin === adminPin()) return true;
  showToast("Clave de administrador incorrecta.");
  return false;
}

function renderLogin() {
  $("#loginUserSelect").innerHTML = state.settings.users
    .filter((user) => user.active)
    .map((user) => `<option value="${user.id}">${user.name} - ${ROLE_LABELS[user.role]}</option>`)
    .join("");
}

function loginUser(event) {
  event.preventDefault();

  const userId = $("#loginUserSelect").value;
  const pin = $("#loginPin").value;
  const user = state.settings.users.find((item) => item.id === userId && item.active);

  if (!user || String(user.pin || "") !== String(pin || "")) {
    showToast("Usuario o PIN incorrecto.");
    return;
  }

  state.settings.currentUserId = user.id;
  state.settings.currentRole = user.role;
  sessionActive = true;
  $("#loginPin").value = "";
  $("#loginScreen").classList.add("hidden");
  $("#appShell").classList.remove("hidden");
  ensureAllowedView();
  saveState();
  render();
}

function logoutUser() {
  sessionActive = false;
  $("#appShell").classList.add("hidden");
  $("#loginScreen").classList.remove("hidden");
  $("#loginPin").value = "";
  renderLogin();
  setTimeout(() => $("#loginPin").focus(), 0);
}

function todayKey(date = new Date()) {
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getOpenCashSession() {
  return state.cashSessions.find((session) => session.status === "open") || null;
}

function getLatestCashSessionForCurrentDay() {
  const key = todayKey();
  return state.cashSessions
    .filter((session) => todayKey(new Date(session.openedAt)) === key)
    .sort((a, b) => new Date(b.openedAt) - new Date(a.openedAt))[0] || null;
}

function isActiveOrder(order) {
  return order && ACTIVE_ORDER_STATUSES.includes(order.status);
}

function getOpenOrder(tableId = selectedTableId) {
  return state.orders.find((order) => order.tableId === tableId && isActiveOrder(order)) || null;
}

function getPaidOrdersForCurrentDay() {
  const openSession = getOpenCashSession();
  if (openSession) {
    return state.orders.filter((order) => {
      if (order.status !== "paid") return false;
      return new Date(order.paidAt) >= new Date(openSession.openedAt);
    });
  }

  const key = todayKey();
  return state.orders.filter((order) => order.status === "paid" && todayKey(new Date(order.paidAt)) === key);
}

function getCancelledOrdersForCurrentDay() {
  const openSession = getOpenCashSession();
  if (openSession) {
    return state.orders.filter((order) => {
      if (order.status !== "cancelled") return false;
      return new Date(order.cancelledAt || order.updatedAt || order.createdAt) >= new Date(openSession.openedAt);
    });
  }

  const key = todayKey();
  return state.orders.filter((order) => (
    order.status === "cancelled"
    && todayKey(new Date(order.cancelledAt || order.updatedAt || order.createdAt)) === key
  ));
}

function getCashMovementsForCurrentDay() {
  const openSession = getOpenCashSession();
  if (openSession) {
    return state.cashMovements.filter((movement) => new Date(movement.createdAt) >= new Date(openSession.openedAt));
  }

  const key = todayKey();
  return state.cashMovements.filter((movement) => todayKey(new Date(movement.createdAt)) === key);
}

function orderTotal(order) {
  if (!order) return 0;
  return order.items.reduce((total, item) => total + item.price * item.qty, 0);
}

function trackedProducts() {
  return state.products.filter((product) => product.trackStock);
}

function stockStatus(product) {
  if (!product.trackStock) return { label: "Sin control", className: "neutral" };
  if (product.stockUnlimited) return { label: "Ilimitado", className: "infinite" };
  if (Number(product.stock || 0) <= 0) return { label: "Sin stock", className: "danger" };
  if (Number(product.stock || 0) <= Number(product.minStock || 0)) return { label: "Bajo stock", className: "warning" };
  return { label: "Disponible", className: "ok" };
}

function stockLabel(product) {
  if (!product.trackStock) return "Sin control de stock";
  if (product.stockUnlimited) return "Stock ilimitado";
  return `Stock ${Number(product.stock || 0)} / min. ${Number(product.minStock || 0)}`;
}

function stockNeedsForItems(items) {
  return items.reduce((acc, item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    if (!product?.trackStock) return acc;
    if (product.stockUnlimited) return acc;
    acc[item.productId] = (acc[item.productId] || 0) + item.qty;
    return acc;
  }, {});
}

function validateStockForItems(items) {
  const needs = stockNeedsForItems(items);
  const missing = Object.entries(needs)
    .map(([productId, qty]) => {
      const product = state.products.find((entry) => entry.id === productId);
      return product && Number(product.stock || 0) < qty
        ? `${product.name}: falta ${qty - Number(product.stock || 0)}`
        : null;
    })
    .filter(Boolean);

  if (missing.length > 0) {
    showToast(`Stock insuficiente. ${missing[0]}`);
    return false;
  }

  return true;
}

function registerInventoryMovement(product, type, qty, reason, source = "manual") {
  state.inventoryMovements.push({
    id: uid("stock"),
    productId: product.id,
    productName: product.name,
    type,
    qty: Number(qty || 0),
    reason,
    source,
    userId: currentUser().id,
    createdAt: new Date().toISOString(),
  });
}

function deductStockForItems(items, source) {
  const needs = stockNeedsForItems(items);
  Object.entries(needs).forEach(([productId, qty]) => {
    const product = state.products.find((entry) => entry.id === productId);
    if (!product) return;
    product.stock = Number(product.stock || 0) - qty;
    registerInventoryMovement(product, "out", qty, "Venta", source);
  });
}

function payableTotal(order, discount = 0) {
  return Math.max(0, orderTotal(order) - Number(discount || 0));
}

function itemMergeKey(item) {
  return [item.productId, item.name, item.price, item.note || ""].join("|");
}

function addItemsToOrder(order, items) {
  items.forEach((item) => {
    const existing = order.items.find((entry) => itemMergeKey(entry) === itemMergeKey(item));
    if (existing) {
      existing.qty += item.qty;
    } else {
      order.items.push({
        ...item,
        id: uid("item"),
        note: item.note || "",
      });
    }
  });
}

async function tableChoicePrompt(title, excludeTableId = selectedTableId) {
  const tablePool = state.tables.filter((table) => table.id !== excludeTableId);
  const options = tablePool.map((table) => ({
    value: table.id,
    label: `${table.name} - ${table.zone || "Salon"}`,
  }));

  if (options.length === 0) {
    showToast("No hay otra mesa disponible.");
    return null;
  }

  const tableId = await modalSelect({
    title,
    message: "Selecciona la mesa destino para continuar.",
    label: "Mesa destino",
    options,
  });

  return tablePool.find((table) => table.id === tableId) || null;
}

function paymentTotals(orders = getPaidOrdersForCurrentDay()) {
  return orders.reduce((acc, order) => {
    acc[order.paymentMethod] = (acc[order.paymentMethod] || 0) + order.total;
    return acc;
  }, {});
}

function currentCashNumbers() {
  const openSession = getOpenCashSession();
  const cashSession = openSession || getLatestCashSessionForCurrentDay();
  const orders = getPaidOrdersForCurrentDay();
  const cancelledOrders = getCancelledOrdersForCurrentDay();
  const movements = getCashMovementsForCurrentDay();
  const payments = paymentTotals(orders);
  const cashSales = payments.efectivo || 0;
  const totalSales = orders.reduce((total, order) => total + order.total, 0);
  const totalDiscounts = orders.reduce((total, order) => total + Number(order.discount || 0), 0);
  const movementIncome = movements
    .filter((movement) => movement.type === "income")
    .reduce((total, movement) => total + movement.amount, 0);
  const movementExpense = movements
    .filter((movement) => movement.type === "expense")
    .reduce((total, movement) => total + movement.amount, 0);
  const openingAmount = cashSession?.openingAmount || 0;
  const expectedCash = openingAmount + cashSales + movementIncome - movementExpense;

  return {
    openSession,
    cashSession,
    orders,
    cancelledOrders,
    movements,
    payments,
    cashSales,
    totalSales,
    totalDiscounts,
    movementIncome,
    movementExpense,
    openingAmount,
    expectedCash,
  };
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function openAppDialog(config) {
  return new Promise((resolve) => {
    appDialogResolve = resolve;
    appDialogConfig = config;

    $("#appDialogEyebrow").textContent = config.eyebrow || "Aviso";
    $("#appDialogTitle").textContent = config.title || "Confirmar accion";
    $("#appDialogMessage").textContent = config.message || "";
    $("#appDialogConfirm").textContent = config.confirmText || "Aceptar";
    $("#appDialogCancel").textContent = config.cancelText || "Cancelar";
    $("#appDialogConfirm").className = config.danger ? "danger-btn" : "primary-btn";

    const inputWrap = $("#appDialogInputWrap");
    const input = $("#appDialogInput");
    inputWrap.classList.toggle("hidden", !config.input);
    input.required = false;
    if (config.input) {
      $("#appDialogInputLabel").textContent = config.label || "Dato";
      input.type = config.type || "text";
      input.inputMode = config.inputMode || "";
      input.placeholder = config.placeholder || "";
      input.value = config.value || "";
      input.required = Boolean(config.required);
    }

    const selectWrap = $("#appDialogSelectWrap");
    const select = $("#appDialogSelect");
    selectWrap.classList.toggle("hidden", !config.options);
    if (config.options) {
      $("#appDialogSelectLabel").textContent = config.label || "Opcion";
      select.innerHTML = config.options.map((option) => `
        <option value="${option.value}">${option.label}</option>
      `).join("");
      select.value = config.value || config.options[0]?.value || "";
    }

    $("#appDialogCancel").classList.toggle("hidden", config.hideCancel === true);
    $("#appModal").classList.remove("hidden");
    $("#appModal").setAttribute("aria-hidden", "false");

    setTimeout(() => {
      if (config.input) input.focus();
      if (config.options) select.focus();
      if (!config.input && !config.options) $("#appDialogConfirm").focus();
    }, 0);
  });
}

function closeAppDialog(result) {
  if (!appDialogResolve) return;

  $("#appModal").classList.add("hidden");
  $("#appModal").setAttribute("aria-hidden", "true");
  const resolve = appDialogResolve;
  appDialogResolve = null;
  appDialogConfig = null;
  resolve(result);
}

function submitAppDialog(event) {
  event.preventDefault();
  if (!appDialogConfig) return;

  let value = true;
  if (appDialogConfig.input) value = $("#appDialogInput").value;
  if (appDialogConfig.options) value = $("#appDialogSelect").value;

  closeAppDialog({ confirmed: true, value });
}

function modalConfirm({ title, message, eyebrow = "Confirmar", confirmText = "Aceptar", danger = false }) {
  return openAppDialog({ title, message, eyebrow, confirmText, danger }).then((result) => result.confirmed);
}

function modalInput({ title, message, eyebrow = "Dato requerido", label, value = "", placeholder = "", type = "text", inputMode = "", confirmText = "Guardar", required = false }) {
  return openAppDialog({
    title,
    message,
    eyebrow,
    label,
    value,
    placeholder,
    type,
    inputMode,
    confirmText,
    required,
    input: true,
  }).then((result) => (result.confirmed ? result.value : null));
}

function modalSelect({ title, message, eyebrow = "Seleccionar", label, options, value = "", confirmText = "Continuar" }) {
  return openAppDialog({
    title,
    message,
    eyebrow,
    label,
    options,
    value,
    confirmText,
  }).then((result) => (result.confirmed ? result.value : null));
}

function setView(view) {
  if (!canView(view)) {
    showToast(`El rol ${ROLE_LABELS[currentRole()]} no tiene acceso a esta vista.`);
    return;
  }

  selectedView = view;
  $$(".nav-tab").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  $$(".view").forEach((section) => section.classList.remove("active"));
  $(`#view-${view}`).classList.add("active");
  $("#viewTitle").textContent = {
    operacion: "Operacion",
    cocina: "Cocina",
    menu: "Menu",
    inventario: "Inventario",
    caja: "Caja",
    resumen: "Resumen",
    config: "Configuracion",
  }[view];
  render();
}

function openCash(amount) {
  if (!requirePermission("cash", "Tu rol no permite abrir caja.")) return;

  if (getOpenCashSession()) {
    showToast("La caja ya esta abierta.");
    return;
  }

  state.cashSessions.push({
    id: uid("cash"),
    openedAt: new Date().toISOString(),
    openingAmount: Number(amount || 0),
    openedBy: currentUser().id,
    status: "open",
  });
  saveState();
  showToast("Caja abierta.");
  render();
}

async function openCashWithModal() {
  const amount = await modalInput({
    eyebrow: "Caja",
    title: "Abrir caja",
    message: "Ingresa el efectivo inicial para comenzar la jornada.",
    label: "Monto inicial",
    type: "number",
    inputMode: "decimal",
    placeholder: "0.00",
    confirmText: "Abrir caja",
    required: true,
  });
  if (amount === null) return;
  openCash(amount);
}

function closeCash(countedCash, note = "") {
  if (!requirePermission("cash", "Tu rol no permite cerrar caja.")) return false;

  const session = getOpenCashSession();
  if (!session) {
    showToast("No hay caja abierta.");
    return false;
  }

  const activeOrders = state.orders.filter(isActiveOrder);
  if (activeOrders.length > 0) {
    showToast("Cierra o anula las comandas activas antes de cerrar caja.");
    return false;
  }

  const numbers = currentCashNumbers();
  session.closedAt = new Date().toISOString();
  session.status = "closed";
  session.countedCash = Number(countedCash || 0);
  session.expectedCash = numbers.expectedCash;
  session.difference = session.countedCash - numbers.expectedCash;
  session.totalSales = numbers.totalSales;
  session.movementIncome = numbers.movementIncome;
  session.movementExpense = numbers.movementExpense;
  session.totalDiscounts = numbers.totalDiscounts;
  session.note = note.trim();
  session.closedBy = currentUser().id;

  saveState();
  showToast("Caja cerrada.");
  render();
  return true;
}

async function closeCashWithModal() {
  const numbers = currentCashNumbers();
  const activeOrders = state.orders.filter(isActiveOrder);
  if (!numbers.openSession) {
    showToast("No hay caja abierta.");
    return;
  }
  if (activeOrders.length > 0) {
    showToast("Cierra o anula las comandas activas antes de cerrar caja.");
    return;
  }

  const counted = await modalInput({
    eyebrow: "Cierre",
    title: "Cerrar caja",
    message: `Efectivo esperado: ${formatMoney(numbers.expectedCash)}. Ingresa el efectivo contado.`,
    label: "Efectivo contado",
    type: "number",
    inputMode: "decimal",
    placeholder: "0.00",
    confirmText: "Continuar",
    required: true,
  });
  if (counted === null) return;

  const difference = Number(counted || 0) - numbers.expectedCash;
  const note = await modalInput({
    eyebrow: "Cierre",
    title: Math.abs(difference) < 0.01 ? "Caja cuadrada" : "Diferencia por revisar",
    message: `Diferencia: ${formatMoney(difference)}. Agrega una observacion si corresponde.`,
    label: "Observacion",
    placeholder: "Opcional",
    confirmText: "Cerrar caja",
  });
  if (note === null) return;

  closeCash(counted, note);
}

function createOrderForSelectedTable() {
  if (!requirePermission("orders", "Tu rol no permite crear comandas.")) return null;

  if (!selectedTableId) {
    showToast("Selecciona una mesa.");
    return null;
  }

  const current = getOpenOrder(selectedTableId);
  if (current) return current;

  const order = {
    id: uid("order"),
    tableId: selectedTableId,
    createdAt: new Date().toISOString(),
    createdBy: currentUser().id,
    waiterUserId: currentUser().id,
    status: "pending",
    customerName: "",
    orderType: "salon",
    deliveryStatus: "pending",
    items: [],
  };

  state.orders.push(order);
  saveState();
  return order;
}

function addProductToOrder(productId) {
  if (!requirePermission("orders", "Tu rol no permite tomar pedidos.")) return;

  if (!getOpenCashSession()) {
    showToast("Abre caja antes de tomar pedidos.");
    setView("caja");
    return;
  }

  const product = state.products.find((item) => item.id === productId && item.active);
  if (!product) return;

  if (product.trackStock && !product.stockUnlimited && Number(product.stock || 0) <= 0) {
    showToast(`${product.name} esta sin stock.`);
    return;
  }

  const order = createOrderForSelectedTable();
  if (!order) return;
  const existing = order.items.find((item) => item.productId === product.id && !item.note);

  if (existing) {
    existing.qty += 1;
  } else {
    order.items.push({
      id: uid("item"),
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      qty: 1,
      note: "",
    });
  }

  saveState();
  render();
}

function changeQty(itemId, delta) {
  if (!requirePermission("orders", "Tu rol no permite modificar comandas.")) return;

  const order = getOpenOrder();
  if (!order) return;

  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    order.items = order.items.filter((entry) => entry.id !== itemId);
    delete splitDraft[itemId];
  }

  saveState();
  render();
}

async function editItemNote(itemId) {
  if (!requirePermission("orders", "Tu rol no permite agregar notas.")) return;

  const order = getOpenOrder();
  if (!order) return;

  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) return;

  const note = await modalInput({
    eyebrow: "Nota",
    title: item.name,
    message: "Agrega una indicacion para cocina o servicio.",
    label: "Nota del item",
    value: item.note || "",
    placeholder: "Ej. sin cebolla",
    confirmText: "Guardar nota",
  });
  if (note === null) return;

  item.note = note.trim();
  saveState();
  render();
}

async function cancelOrder(order, permission = "orders") {
  if (!requirePermission(permission, "Tu rol no permite anular comandas.")) return false;

  if (!order || !isActiveOrder(order)) {
    showToast("No hay comanda activa para anular.");
    return false;
  }

  if (!await modalConfirm({
    eyebrow: "Anular",
    title: "Anular comanda",
    message: `${tableName(order.tableId)} quedara marcada como anulada. Esta accion no cobra la cuenta.`,
    confirmText: "Anular",
    danger: true,
  })) {
    return false;
  }

  order.status = "cancelled";
  order.updatedAt = new Date().toISOString();
  order.cancelledAt = order.updatedAt;
  order.cancelledBy = currentUser().id;
  splitDraft = {};

  saveState();
  showToast("Comanda anulada.");
  render();
  return true;
}

async function cancelSelectedOrder(permission = "orders") {
  return cancelOrder(getOpenOrder(), permission);
}

async function updateOrderStatus(nextStatus) {
  const permission = nextStatus === "kitchen" || nextStatus === "cancelled" ? "orders" : "kitchen";
  if (!requirePermission(permission, "Tu rol no permite cambiar este estado.")) return;

  const order = getOpenOrder();
  if (!order) {
    showToast("No hay comanda activa.");
    return;
  }

  if (nextStatus === "kitchen" && order.items.length === 0) {
    showToast("Agrega productos antes de enviar a cocina.");
    return;
  }

  if (nextStatus === "kitchen" && order.status !== "pending") {
    showToast("Solo una comanda pendiente puede enviarse a cocina.");
    return;
  }

  if (nextStatus === "ready" && order.status !== "kitchen") {
    showToast("Solo una comanda en cocina puede marcarse como lista.");
    return;
  }

  if (nextStatus === "served" && order.status !== "ready") {
    showToast("Primero marca la comanda como lista.");
    return;
  }

  if (nextStatus === "cancelled") {
    await cancelOrder(order, permission);
    return;
  }

  order.status = nextStatus;
  order.updatedAt = new Date().toISOString();

  if (nextStatus === "kitchen") order.sentToKitchenAt = order.updatedAt;
  if (nextStatus === "kitchen") order.sentToKitchenBy = currentUser().id;
  if (nextStatus === "ready") order.readyAt = order.updatedAt;
  if (nextStatus === "ready") order.readyBy = currentUser().id;
  if (nextStatus === "served") order.servedAt = order.updatedAt;
  if (nextStatus === "served") order.servedBy = currentUser().id;
  if (nextStatus === "cancelled") order.cancelledAt = order.updatedAt;
  if (nextStatus === "cancelled") order.cancelledBy = currentUser().id;

  saveState();
  showToast(`Comanda: ${ORDER_STATUS[nextStatus].label}.`);
  render();
}

function updateOrderStatusForOrder(orderId, nextStatus) {
  if (!requirePermission("kitchen", "Tu rol no permite gestionar cocina.")) return;

  const order = state.orders.find((item) => item.id === orderId && isActiveOrder(item));
  if (!order) {
    showToast("No se encontro la comanda activa.");
    return;
  }

  if (nextStatus === "ready" && order.status !== "kitchen") {
    showToast("Solo las comandas en cocina pueden marcarse como listas.");
    return;
  }

  if (nextStatus === "served" && order.status !== "ready") {
    showToast("Solo las comandas listas pueden marcarse como servidas.");
    return;
  }

  order.status = nextStatus;
  order.updatedAt = new Date().toISOString();
  if (nextStatus === "ready") order.readyAt = order.updatedAt;
  if (nextStatus === "ready") order.readyBy = currentUser().id;
  if (nextStatus === "served") order.servedAt = order.updatedAt;
  if (nextStatus === "served") order.servedBy = currentUser().id;

  saveState();
  showToast(`Comanda: ${ORDER_STATUS[nextStatus].label}.`);
  render();
}

function mergeOrders(sourceOrder, targetOrder) {
  addItemsToOrder(targetOrder, sourceOrder.items);
  targetOrder.updatedAt = new Date().toISOString();
  sourceOrder.status = "merged";
  sourceOrder.mergedInto = targetOrder.id;
  sourceOrder.updatedAt = targetOrder.updatedAt;
  splitDraft = {};
}

async function moveSelectedOrder() {
  if (!requirePermission("orders", "Tu rol no permite mover mesas.")) return;

  const order = getOpenOrder();
  if (!order) {
    showToast("No hay comanda activa para mover.");
    return;
  }

  const targetTable = await tableChoicePrompt("Mover comanda a otra mesa");
  if (!targetTable) return;

  const targetOrder = getOpenOrder(targetTable.id);
  if (targetOrder) {
    if (!await modalConfirm({
      eyebrow: "Cuenta existente",
      title: "Unir cuentas",
      message: `${targetTable.name} ya tiene una comanda activa. Se uniran ambas cuentas.`,
      confirmText: "Unir cuentas",
    })) return;
    mergeOrders(order, targetOrder);
  } else {
    order.tableId = targetTable.id;
    order.updatedAt = new Date().toISOString();
  }

  selectedTableId = targetTable.id;
  saveState();
  showToast("Comanda movida.");
  render();
}

async function mergeSelectedOrder() {
  if (!requirePermission("orders", "Tu rol no permite unir cuentas.")) return;

  const order = getOpenOrder();
  if (!order) {
    showToast("No hay comanda activa para unir.");
    return;
  }

  const targetTable = await tableChoicePrompt("Unir esta cuenta con otra mesa");
  if (!targetTable) return;

  let targetOrder = getOpenOrder(targetTable.id);
  if (!targetOrder) {
    order.tableId = targetTable.id;
    order.updatedAt = new Date().toISOString();
    selectedTableId = targetTable.id;
    saveState();
    showToast("La cuenta se movio a la mesa elegida.");
    render();
    return;
  }

  mergeOrders(order, targetOrder);
  selectedTableId = targetTable.id;
  saveState();
  showToast("Cuentas unidas.");
  render();
}

function splitQtyForItem(itemId) {
  const order = getOpenOrder();
  if (!order) return 0;
  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) return 0;
  return Math.min(Number(splitDraft[itemId] || 0), item.qty);
}

function splitTotal(order = getOpenOrder()) {
  if (!order) return 0;
  return order.items.reduce((total, item) => total + splitQtyForItem(item.id) * item.price, 0);
}

function changeSplitQty(itemId, delta) {
  const order = getOpenOrder();
  if (!order) return;

  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) return;

  const nextQty = Math.min(item.qty, Math.max(0, splitQtyForItem(itemId) + delta));
  if (nextQty === 0) {
    delete splitDraft[itemId];
  } else {
    splitDraft[itemId] = nextQty;
  }

  renderSplit();
  renderCashSplit();
}

function clearSplitDraft() {
  splitDraft = {};
  $("#splitAmountReceived").value = "";
  $("#cashSplitAmountReceived").value = "";
  renderSplit();
  renderCashSplit();
}

function chargeSplitOrder() {
  if (!requirePermission("checkout", "Tu rol no permite cobrar.")) return;

  const sourceOrder = getOpenOrder();
  if (!sourceOrder || sourceOrder.items.length === 0) {
    showToast("No hay productos para separar.");
    return;
  }

  if (sourceOrder.status !== "served") {
    showToast("Marca la comanda como servida antes de separar cobros.");
    return;
  }

  if (!getOpenCashSession()) {
    showToast("Abre caja antes de cobrar.");
    setView("caja");
    return;
  }

  const selectedItems = sourceOrder.items
    .map((item) => ({
      ...item,
      qty: splitQtyForItem(item.id),
    }))
    .filter((item) => item.qty > 0);

  if (selectedItems.length === 0) {
    showToast("Selecciona al menos un producto para la cuenta separada.");
    return;
  }

  const total = selectedItems.reduce((sum, item) => sum + item.qty * item.price, 0);
  const method = $("#splitPaymentMethod").value;
  const received = Number($("#splitAmountReceived").value || 0);

  if (method === "efectivo" && received < total) {
    showToast("El efectivo recibido no cubre la cuenta separada.");
    return;
  }

  if (!validateStockForItems(selectedItems)) return;

  const splitOrder = {
    id: uid("order"),
    parentOrderId: sourceOrder.id,
    tableId: sourceOrder.tableId,
    createdAt: sourceOrder.createdAt,
    paidAt: new Date().toISOString(),
    paidBy: currentUser().id,
    waiterUserId: sourceOrder.waiterUserId || sourceOrder.createdBy || currentUser().id,
    customerName: sourceOrder.customerName || "",
    orderType: sourceOrder.orderType || "salon",
    deliveryStatus: sourceOrder.deliveryStatus || "pending",
    status: "paid",
    paymentMethod: method,
    subtotal: total,
    discount: 0,
    total,
    received: method === "efectivo" ? received : total,
    change: Math.max(0, (method === "efectivo" ? received : total) - total),
    items: selectedItems.map((item) => ({
      id: uid("item"),
      productId: item.productId,
      name: item.name,
      price: item.price,
      qty: item.qty,
      note: item.note || "",
    })),
  };

  selectedItems.forEach((selectedItem) => {
    const sourceItem = sourceOrder.items.find((item) => item.id === selectedItem.id);
    if (!sourceItem) return;
    sourceItem.qty -= selectedItem.qty;
  });

  sourceOrder.items = sourceOrder.items.filter((item) => item.qty > 0);
  sourceOrder.updatedAt = new Date().toISOString();
  if (sourceOrder.items.length === 0) {
    sourceOrder.status = "settled";
    sourceOrder.settledAt = sourceOrder.updatedAt;
  }

  state.orders.push(splitOrder);
  rememberCustomerName(splitOrder.customerName, false);
  deductStockForItems(splitOrder.items, splitOrder.id);
  splitDraft = {};
  $("#splitAmountReceived").value = "";
  saveState();
  showToast("Cuenta separada cobrada.");
  render();
  openTicket(splitOrder.id);
}

function chargeCashSplitOrder() {
  if (!requirePermission("checkout", "Tu rol no permite cobrar.")) return;

  const sourceOrder = getOpenOrder();
  if (!sourceOrder || sourceOrder.items.length === 0) {
    showToast("No hay productos para separar.");
    return;
  }

  if (sourceOrder.status !== "served") {
    showToast("Marca la comanda como servida antes de separar cobros.");
    return;
  }

  if (!getOpenCashSession()) {
    showToast("Abre caja antes de cobrar.");
    setView("caja");
    return;
  }

  const selectedItems = sourceOrder.items
    .map((item) => ({
      ...item,
      qty: splitQtyForItem(item.id),
    }))
    .filter((item) => item.qty > 0);

  if (selectedItems.length === 0) {
    showToast("Selecciona al menos un producto para la cuenta separada.");
    return;
  }

  const total = selectedItems.reduce((sum, item) => sum + item.qty * item.price, 0);
  const method = $("#cashSplitPaymentMethod").value;
  const received = Number($("#cashSplitAmountReceived").value || 0);

  if (method === "efectivo" && received < total) {
    showToast("El efectivo recibido no cubre la cuenta separada.");
    return;
  }

  if (!validateStockForItems(selectedItems)) return;

  const splitOrder = {
    id: uid("order"),
    parentOrderId: sourceOrder.id,
    tableId: sourceOrder.tableId,
    createdAt: sourceOrder.createdAt,
    paidAt: new Date().toISOString(),
    paidBy: currentUser().id,
    waiterUserId: sourceOrder.waiterUserId || sourceOrder.createdBy || currentUser().id,
    customerName: sourceOrder.customerName || "",
    orderType: sourceOrder.orderType || "salon",
    deliveryStatus: sourceOrder.deliveryStatus || "pending",
    status: "paid",
    paymentMethod: method,
    subtotal: total,
    discount: 0,
    total,
    received: method === "efectivo" ? received : total,
    change: Math.max(0, (method === "efectivo" ? received : total) - total),
    items: selectedItems.map((item) => ({
      id: uid("item"),
      productId: item.productId,
      name: item.name,
      price: item.price,
      qty: item.qty,
      note: item.note || "",
    })),
  };

  selectedItems.forEach((selectedItem) => {
    const sourceItem = sourceOrder.items.find((item) => item.id === selectedItem.id);
    if (!sourceItem) return;
    sourceItem.qty -= selectedItem.qty;
  });

  sourceOrder.items = sourceOrder.items.filter((item) => item.qty > 0);
  sourceOrder.updatedAt = new Date().toISOString();
  if (sourceOrder.items.length === 0) {
    sourceOrder.status = "settled";
    sourceOrder.settledAt = sourceOrder.updatedAt;
  }

  state.orders.push(splitOrder);
  rememberCustomerName(splitOrder.customerName, false);
  deductStockForItems(splitOrder.items, splitOrder.id);
  splitDraft = {};
  $("#cashSplitAmountReceived").value = "";
  saveState();
  showToast("Cuenta separada cobrada.");
  render();
  openTicket(splitOrder.id);
}

function chargeSelectedOrder() {
  if (!requirePermission("checkout", "Tu rol no permite cobrar.")) return;

  const order = getOpenOrder();
  if (!order || order.items.length === 0) {
    showToast("La comanda esta vacia.");
    return;
  }

  if (!getOpenCashSession()) {
    showToast("Abre caja antes de cobrar.");
    setView("caja");
    return;
  }

  if (order.status !== "served") {
    showToast("Marca la comanda como servida antes de cobrar.");
    return;
  }

  const subtotal = orderTotal(order);
  const discount = Math.min(Math.max(0, Number($("#orderDiscount").value || 0)), subtotal);
  const total = payableTotal(order, discount);
  const method = $("#paymentMethod").value;
  const received = Number($("#amountReceived").value || 0);

  if (method === "efectivo" && received < total) {
    showToast("El efectivo recibido no cubre el total.");
    return;
  }

  if (!validateStockForItems(order.items)) return;

  order.status = "paid";
  order.paidAt = new Date().toISOString();
  order.paidBy = currentUser().id;
  order.paymentMethod = method;
  order.subtotal = subtotal;
  order.discount = discount;
  order.total = total;
  order.received = method === "efectivo" ? received : total;
  order.change = Math.max(0, order.received - total);
  if (order.orderType === "delivery" && order.deliveryStatus === "pending") {
    order.deliveryStatus = "sent";
  }
  rememberCustomerName(order.customerName, false);
  deductStockForItems(order.items, order.id);

  splitDraft = {};
  $("#amountReceived").value = "";
  $("#orderDiscount").value = "";
  saveState();
  showToast("Pedido cobrado.");
  render();
  openTicket(order.id);
}

async function addTable() {
  if (!requirePermission("config", "Tu rol no permite crear mesas.")) return;

  const nextNumber = state.tables.length + 1;
  const name = await modalInput({
    eyebrow: "Salon",
    title: "Nueva mesa",
    message: "Crea una mesa o punto de atencion.",
    label: "Nombre",
    value: `Mesa ${nextNumber}`,
    required: true,
  });
  if (!name) return;
  const zone = await modalInput({
    eyebrow: "Salon",
    title: "Zona de mesa",
    message: "Indica la zona donde aparecera esta mesa.",
    label: "Zona",
    value: "Salon",
  }) || "Salon";

  state.tables.push({ id: uid("table"), name: name.trim(), zone: zone.trim() || "Salon" });
  selectedTableId = state.tables[state.tables.length - 1].id;
  saveState();
  render();
}

function addConfigTable(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite configurar mesas.")) return;

  const name = $("#configTableName").value.trim();
  const zone = $("#configTableZone").value.trim() || "Salon";

  if (!name) {
    showToast("Escribe el nombre de la mesa.");
    return;
  }

  state.tables.push({ id: uid("table"), name, zone });
  selectedTableId = state.tables[state.tables.length - 1].id;
  event.target.reset();
  saveState();
  showToast("Mesa agregada.");
  render();
}

async function editTable(tableId) {
  if (!requirePermission("config", "Tu rol no permite editar mesas.")) return;

  const table = state.tables.find((item) => item.id === tableId);
  if (!table) return;

  const name = await modalInput({
    eyebrow: "Salon",
    title: "Editar mesa",
    label: "Nombre",
    value: table.name,
    required: true,
  });
  if (!name) return;
  const zone = await modalInput({
    eyebrow: "Salon",
    title: "Editar zona",
    label: "Zona",
    value: table.zone || "Salon",
  }) || "Salon";

  table.name = name.trim();
  table.zone = zone.trim() || "Salon";
  saveState();
  render();
}

async function deleteTable(tableId) {
  if (!requirePermission("config", "Tu rol no permite eliminar mesas.")) return;

  if (getOpenOrder(tableId)) {
    showToast("No puedes eliminar una mesa con comanda activa.");
    return;
  }

  const table = state.tables.find((item) => item.id === tableId);
  if (!table || !await modalConfirm({
    eyebrow: "Eliminar",
    title: "Eliminar mesa",
    message: `${table.name} desaparecera del salon.`,
    confirmText: "Eliminar",
    danger: true,
  })) return;

  state.tables = state.tables.filter((item) => item.id !== tableId);
  if (selectedTableId === tableId) {
    selectedTableId = state.tables[0]?.id || null;
  }

  saveState();
  render();
}

function saveBusinessSettings(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite cambiar configuracion.")) return;

  state.settings.business = {
    name: $("#businessName").value.trim() || "RestaurantV2",
    ruc: $("#businessRuc").value.trim(),
    address: $("#businessAddress").value.trim(),
    phone: $("#businessPhone").value.trim(),
  };

  saveState();
  showToast("Datos del negocio guardados.");
  render();
}

function saveSecuritySettings(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite cambiar seguridad.")) return;

  const pin = $("#adminPin").value.trim();
  if (!pin) {
    showToast("Escribe un PIN para administrador.");
    return;
  }

  state.settings.security = {
    ...(state.settings.security || {}),
    adminPin: pin,
  };
  const admin = state.settings.users.find((user) => user.id === "u_admin");
  if (admin) admin.pin = pin;

  $("#adminPin").value = "";
  saveState();
  showToast("PIN de administrador actualizado.");
  render();
}

function renderRoleAccessConfig() {
  const role = $("#roleAccessRole").value || "cashier";
  const permissions = state.settings.rolePermissions?.[role] || defaultRolePermissions()[role];
  const disabled = !can("config") || role === "admin";

  $("#roleViewsList").innerHTML = Object.entries(VIEW_LABELS).map(([view, label]) => `
    <label class="permission-check">
      <input type="checkbox" value="${view}" data-role-view ${permissions.views.includes(view) ? "checked" : ""}>
      <span>${label}</span>
    </label>
  `).join("");

  $("#roleActionsList").innerHTML = Object.entries(ACTION_LABELS).map(([action, label]) => `
    <label class="permission-check">
      <input type="checkbox" value="${action}" data-role-action ${permissions.actions.includes(action) ? "checked" : ""}>
      <span>${label}</span>
    </label>
  `).join("");

  $$("#roleViewsList input, #roleActionsList input").forEach((control) => {
    control.disabled = disabled;
  });
}

function saveRoleAccessSettings(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite cambiar permisos.")) return;

  const role = $("#roleAccessRole").value;
  if (role === "admin") {
    showToast("Admin conserva acceso total.");
    renderRoleAccessConfig();
    return;
  }

  const views = $$("#roleViewsList [data-role-view]:checked").map((item) => item.value);
  const actions = $$("#roleActionsList [data-role-action]:checked").map((item) => item.value);

  if (views.length === 0) {
    showToast("El rol debe tener al menos una vista.");
    return;
  }

  state.settings.rolePermissions[role] = { views, actions };
  ensureAllowedView();
  saveState();
  showToast("Permisos del rol guardados.");
  render();
}

function addUser(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite gestionar usuarios.")) return;

  const name = $("#userName").value.trim();
  const role = $("#userRole").value;
  const pin = $("#userPin").value.trim();

  if (!name || !ROLE_PERMISSIONS[role] || !pin) {
    showToast("Completa nombre, rol y PIN del usuario.");
    return;
  }

  state.settings.users.push({
    id: uid("user"),
    name,
    role,
    pin,
    active: true,
  });

  event.target.reset();
  saveState();
  showToast("Usuario agregado.");
  render();
}

async function editUser(userId) {
  if (!requirePermission("config", "Tu rol no permite editar usuarios.")) return;

  const user = state.settings.users.find((item) => item.id === userId);
  if (!user) return;

  const name = await modalInput({
    eyebrow: "Personal",
    title: "Editar usuario",
    label: "Nombre",
    value: user.name,
    required: true,
  });
  if (!name) return;
  const fixedRole = {
    u_admin: "admin",
    u_cashier: "cashier",
    u_waiter: "waiter",
    u_kitchen: "kitchen",
  }[user.id];
  const role = fixedRole || await modalSelect({
    eyebrow: "Personal",
    title: "Rol del usuario",
    label: "Rol",
    value: user.role,
    options: Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
  });
  if (!ROLE_PERMISSIONS[role]) {
    showToast("Rol no valido.");
    return;
  }
  const pin = await modalInput({
    eyebrow: "Personal",
    title: "PIN del usuario",
    label: "PIN",
    value: user.pin || "",
    type: "password",
    inputMode: "numeric",
    required: true,
  });
  if (!pin) return;

  user.name = name.trim();
  user.role = role;
  user.pin = String(pin);
  if (user.id === currentUser().id) {
    state.settings.currentRole = role;
  }

  ensureAllowedView();
  saveState();
  render();
}

function toggleUser(userId) {
  if (!requirePermission("config", "Tu rol no permite cambiar usuarios.")) return;

  const user = state.settings.users.find((item) => item.id === userId);
  if (!user) return;

  if (user.id === "u_admin") {
    showToast("El administrador principal debe quedar activo.");
    return;
  }

  if (user.id === currentUser().id && user.active) {
    showToast("No puedes desactivar el usuario activo.");
    return;
  }

  user.active = !user.active;
  if (!state.settings.users.some((item) => item.active)) {
    user.active = true;
    showToast("Debe quedar al menos un usuario activo.");
    return;
  }

  saveState();
  render();
}

async function changeUser(userId) {
  const user = state.settings.users.find((item) => item.id === userId && item.active);
  if (!user) return;

  if (currentUser().id !== user.id) {
    const pin = await modalInput({
      eyebrow: "Sesion",
      title: `Cambiar a ${user.name}`,
      message: "Ingresa el PIN del usuario para cambiar la sesion.",
      label: "PIN",
      type: "password",
      inputMode: "numeric",
      confirmText: "Cambiar",
    });
    if (pin === null || String(pin) !== String(user.pin || "")) {
      showToast("PIN incorrecto.");
      renderLayoutMeta();
      return;
    }
  }

  state.settings.currentUserId = user.id;
  state.settings.currentRole = user.role;
  ensureAllowedView();
  saveState();
  showToast(`Usuario activo: ${user.name}.`);
  render();
}

function rememberCustomerName(name, shouldSave = true) {
  const cleanName = String(name || "").trim();
  if (!cleanName) return;

  const exists = state.customers.some((customer) => customer.name.toLowerCase() === cleanName.toLowerCase());
  if (exists) return;

  state.customers.push({ id: uid("customer"), name: cleanName });
  state.customers.sort((a, b) => a.name.localeCompare(b.name, "es"));
  if (shouldSave) saveState();
}

function updateOrderMeta() {
  const order = getOpenOrder();
  if (!order) return;

  if (!can("orders") && !can("checkout")) {
    showToast("Tu rol no permite editar los datos del pedido.");
    renderOrder();
    return;
  }

  const customerName = $("#orderCustomerName").value.trim();
  const orderType = $("#orderType").value;
  const deliveryStatus = $("#deliveryStatus").value;

  order.customerName = customerName;
  order.orderType = ORDER_TYPES[orderType] ? orderType : "salon";
  order.deliveryStatus = order.orderType === "delivery" && DELIVERY_STATUS[deliveryStatus] ? deliveryStatus : "pending";
  order.updatedAt = new Date().toISOString();

  rememberCustomerName(customerName, false);
  saveState();
  render();
}

function addCustomer(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite gestionar clientes.")) return;

  const name = $("#customerNameInput").value.trim();
  if (!name) {
    showToast("Escribe el nombre del cliente.");
    return;
  }

  const before = state.customers.length;
  rememberCustomerName(name, false);
  if (state.customers.length === before) {
    showToast("Ese cliente ya esta en la lista.");
    return;
  }

  event.target.reset();
  saveState();
  showToast("Cliente agregado.");
  render();
}

async function deleteCustomer(customerId) {
  if (!requirePermission("config", "Tu rol no permite gestionar clientes.")) return;

  const customer = state.customers.find((item) => item.id === customerId);
  if (!customer || !await modalConfirm({
    eyebrow: "Clientes",
    title: "Eliminar cliente",
    message: `${customer.name} se quitara de nombres frecuentes.`,
    confirmText: "Eliminar",
    danger: true,
  })) return;

  state.customers = state.customers.filter((customer) => customer.id !== customerId);
  saveState();
  render();
}

function addReservation(event) {
  event.preventDefault();

  if (!requirePermission("config", "Tu rol no permite gestionar reservas.")) return;

  const customerName = $("#reservationCustomerName").value.trim();
  const tableId = $("#reservationTable").value;
  const date = $("#reservationDate").value;
  const time = $("#reservationTime").value;
  const notes = $("#reservationNotes").value.trim();

  if (!customerName || !tableId || !date || !time) {
    showToast("Completa cliente, mesa, fecha y hora.");
    return;
  }

  state.reservations.push({
    id: uid("reservation"),
    customerName,
    tableId,
    date,
    time,
    notes,
    status: "active",
    createdAt: new Date().toISOString(),
  });

  rememberCustomerName(customerName, false);
  event.target.reset();
  saveState();
  showToast("Reserva agregada.");
  render();
}

async function deleteReservation(reservationId) {
  if (!requirePermission("config", "Tu rol no permite gestionar reservas.")) return;

  const reservation = state.reservations.find((item) => item.id === reservationId);
  if (!reservation || !await modalConfirm({
    eyebrow: "Reservas",
    title: "Eliminar reserva",
    message: `${reservation.customerName} - ${reservation.date} ${reservation.time}`,
    confirmText: "Eliminar",
    danger: true,
  })) return;

  state.reservations = state.reservations.filter((reservation) => reservation.id !== reservationId);
  saveState();
  render();
}

function addProduct(event) {
  if (!requirePermission("menu", "Tu rol no permite modificar el menu.")) {
    event.preventDefault();
    return;
  }

  event.preventDefault();

  const product = {
    id: uid("product"),
    name: $("#productName").value.trim(),
    price: Number($("#productPrice").value),
    category: $("#productCategory").value.trim(),
    type: $("#productType").value,
    trackStock: $("#productTrackStock").value !== "no",
    stockUnlimited: $("#productTrackStock").value === "unlimited",
    stock: Number($("#productStock").value || 0),
    minStock: Number($("#productMinStock").value || 0),
    active: true,
  };

  if (!product.name || !product.category || product.price <= 0) {
    showToast("Completa los datos del producto.");
    return;
  }

  state.products.push(product);
  if (product.trackStock && !product.stockUnlimited && product.stock > 0) {
    registerInventoryMovement(product, "in", product.stock, "Stock inicial", product.id);
  }
  event.target.reset();
  saveState();
  showToast("Producto guardado.");
  render();
}

function addCashMovement(event) {
  event.preventDefault();

  if (!requirePermission("cash", "Tu rol no permite registrar movimientos.")) return;

  const openSession = getOpenCashSession();
  if (!openSession) {
    showToast("Abre caja antes de registrar movimientos.");
    return;
  }

  const type = $("#movementType").value;
  const amount = Number($("#movementAmount").value || 0);
  const reason = $("#movementReason").value.trim();

  if (amount <= 0 || !reason) {
    showToast("Completa monto y concepto del movimiento.");
    return;
  }

  state.cashMovements.push({
    id: uid("movement"),
    cashSessionId: openSession.id,
    type,
    amount,
    reason,
    userId: currentUser().id,
    createdAt: new Date().toISOString(),
  });

  event.target.reset();
  saveState();
  showToast(type === "income" ? "Ingreso registrado." : "Egreso registrado.");
  render();
}

function addInventoryMovement(event) {
  event.preventDefault();

  if (!requirePermission("inventory", "Tu rol no permite modificar inventario.")) return;

  const product = state.products.find((item) => item.id === $("#inventoryProduct").value);
  const type = $("#inventoryMovementType").value;
  const qty = Number($("#inventoryMovementQty").value || 0);
  const reason = $("#inventoryMovementReason").value.trim();

  if (!product) {
    showToast("Selecciona un producto.");
    return;
  }

  if (product.stockUnlimited) {
    showToast("Este producto tiene stock ilimitado y no requiere movimientos.");
    return;
  }

  if (!product.trackStock) {
    product.trackStock = true;
  }

  if (qty < 0 || !reason) {
    showToast("Completa cantidad y motivo.");
    return;
  }

  if (type !== "set" && qty <= 0) {
    showToast("La cantidad debe ser mayor a cero.");
    return;
  }

  if (type === "out" && Number(product.stock || 0) < qty) {
    showToast("La salida supera el stock disponible.");
    return;
  }

  if (type === "in") product.stock = Number(product.stock || 0) + qty;
  if (type === "out") product.stock = Number(product.stock || 0) - qty;
  if (type === "set") product.stock = qty;

  registerInventoryMovement(product, type, qty, reason, "manual");
  event.target.reset();
  saveState();
  showToast("Movimiento de inventario registrado.");
  render();
}

function changeProductPriceFromInventory(event) {
  event.preventDefault();

  if (!requirePermission("config", "Solo Administrador puede cambiar precios desde inventario.")) return;

  const product = state.products.find((item) => item.id === $("#priceProduct").value);
  const price = Number($("#priceNewValue").value || 0);

  if (!product || price <= 0) {
    showToast("Selecciona producto y precio valido.");
    return;
  }

  const oldPrice = Number(product.price || 0);
  product.price = price;
  state.inventoryMovements.push({
    id: uid("price"),
    productId: product.id,
    productName: product.name,
    type: "price",
    qty: 0,
    reason: `Precio: ${formatMoney(oldPrice)} -> ${formatMoney(price)}`,
    source: "price-change",
    userId: currentUser().id,
    createdAt: new Date().toISOString(),
  });

  $("#priceNewValue").value = "";
  saveState();
  showToast("Precio actualizado.");
  render();
}

function ticketMarkup(order) {
  if (!order) {
    return `<div class="empty-state">No se encontro el ticket.</div>`;
  }

  const business = state.settings.business;
  const paidAt = order.paidAt ? new Date(order.paidAt) : new Date();
  const subtotal = Number(order.subtotal ?? orderTotal(order));
  const discount = Number(order.discount || 0);
  const total = Number(order.total ?? payableTotal(order, discount));
  const received = Number(order.received || 0);
  const change = Number(order.change || 0);

  return `
    <div class="ticket-header">
      <strong>${business.name || "RestaurantV2"}</strong>
      ${business.ruc ? `<span>RUC ${business.ruc}</span>` : ""}
      ${business.address ? `<small>${business.address}</small>` : ""}
      ${business.phone ? `<small>${business.phone}</small>` : ""}
      <span>Ticket de venta</span>
      <small>${paidAt.toLocaleDateString("es-PE")} ${paidAt.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}</small>
    </div>

    <div class="ticket-meta">
      <span>Pedido</span><strong>#${order.id.slice(-6).toUpperCase()}</strong>
      <span>Mesa</span><strong>${tableName(order.tableId)}</strong>
      <span>Tipo</span><strong>${orderTypeLabel(order.orderType)}</strong>
      ${order.customerName ? `<span>Cliente</span><strong>${order.customerName}</strong>` : ""}
      ${order.orderType === "delivery" ? `<span>Delivery</span><strong>${deliveryStatusLabel(order.deliveryStatus)}</strong>` : ""}
      <span>Pago</span><strong>${paymentLabel(order.paymentMethod)}</strong>
      <span>Atendio</span><strong>${userName(order.waiterUserId || order.createdBy)}</strong>
      <span>Cobro</span><strong>${userName(order.paidBy)}</strong>
    </div>

    <div class="ticket-lines">
      ${order.items.map((item) => `
        <div>
          <div class="ticket-line">
            <span>${item.qty} x ${item.name}</span>
            <strong>${formatMoney(item.qty * item.price)}</strong>
          </div>
          ${item.note ? `<small class="ticket-note">${item.note}</small>` : ""}
        </div>
      `).join("")}
    </div>

    <div class="ticket-total">
      <span>Subtotal</span><strong>${formatMoney(subtotal)}</strong>
      <span>Descuento</span><strong>${formatMoney(discount)}</strong>
      <span>Total</span><strong>${formatMoney(total)}</strong>
      <span>Recibido</span><strong>${formatMoney(received)}</strong>
      <span>Vuelto</span><strong>${formatMoney(change)}</strong>
    </div>

    <p class="ticket-footer">Gracias por su compra.</p>
  `;
}

function deliveryTicketMarkup(order) {
  if (!order) {
    return `<div class="empty-state">No se encontro el pedido.</div>`;
  }

  const createdAt = new Date(order.paidAt || order.createdAt);
  const itemCount = order.items.reduce((total, item) => total + item.qty, 0);

  return `
    <div class="ticket-header delivery-ticket-header">
      <strong>Ticket delivery</strong>
      <span>#${order.id.slice(-6).toUpperCase()}</span>
      <small>${createdAt.toLocaleDateString("es-PE")} ${createdAt.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}</small>
    </div>

    <div class="ticket-meta">
      <span>Cliente</span><strong>${order.customerName || "Sin nombre"}</strong>
      <span>Origen</span><strong>${tableName(order.tableId)}</strong>
      <span>Estado</span><strong>${deliveryStatusLabel(order.deliveryStatus)}</strong>
      <span>Items</span><strong>${itemCount}</strong>
      <span>Total</span><strong>${formatMoney(order.total ?? orderTotal(order))}</strong>
      <span>Atendio</span><strong>${userName(order.waiterUserId || order.createdBy)}</strong>
    </div>

    <div class="ticket-lines compact">
      ${order.items.map((item) => `
        <div>
          <div class="ticket-line">
            <span>${item.qty} x ${item.name}</span>
            <strong>${formatMoney(item.qty * item.price)}</strong>
          </div>
          ${item.note ? `<small class="ticket-note">${item.note}</small>` : ""}
        </div>
      `).join("")}
    </div>

    <p class="ticket-footer">Ticket adicional para control de reparto.</p>
  `;
}

function openTicket(orderId, kind = "sale") {
  const order = state.orders.find((item) => item.id === orderId);
  selectedTicketOrderId = orderId;
  selectedTicketKind = kind;
  $("#ticketPaper").innerHTML = kind === "delivery" ? deliveryTicketMarkup(order) : ticketMarkup(order);
  $("#printDeliveryCopyBtn").classList.toggle("hidden", !order || order.orderType !== "delivery" || kind === "delivery");
  $("#ticketModal").classList.remove("hidden");
  $("#ticketModal").setAttribute("aria-hidden", "false");
}

function closeTicket() {
  selectedTicketOrderId = null;
  selectedTicketKind = "sale";
  $("#ticketModal").classList.add("hidden");
  $("#ticketModal").setAttribute("aria-hidden", "true");
  $("#printDeliveryCopyBtn").classList.add("hidden");
}

function printTicket() {
  if (!selectedTicketOrderId) return;
  window.print();
}

function toggleProduct(productId) {
  if (!requirePermission("menu", "Tu rol no permite modificar productos.")) return;

  const product = state.products.find((item) => item.id === productId);
  if (!product) return;
  product.active = !product.active;
  saveState();
  render();
}

async function deleteProduct(productId) {
  if (!requirePermission("menu", "Tu rol no permite eliminar productos.")) return;

  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  const used = state.orders.some((order) => order.items.some((item) => item.productId === productId));
  const message = used
    ? `${product.name} ya tiene ventas registradas. Se ocultara del menu para conservar el historial.`
    : `${product.name} se eliminara del catalogo.`;

  if (!await modalConfirm({
    eyebrow: "Menu",
    title: used ? "Ocultar producto" : "Eliminar producto",
    message,
    confirmText: used ? "Ocultar" : "Eliminar",
    danger: true,
  })) return;

  if (used) {
    product.active = false;
  } else {
    state.products = state.products.filter((item) => item.id !== productId);
  }

  saveState();
  showToast(used ? "Producto oculto." : "Producto eliminado.");
  render();
}

function renderLayoutMeta() {
  ensureAllowedView();

  $("#currentDate").textContent = new Date().toLocaleDateString("es-PE", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const numbers = currentCashNumbers();
  const session = numbers.openSession;
  $("#cashStatus").textContent = session ? "Caja abierta" : "Caja cerrada";
  $("#cashMeta").textContent = session
    ? `Apertura: ${formatMoney(session.openingAmount)}`
    : "Abre caja para empezar ventas.";
  $("#quickCashBtn").textContent = session ? "Cerrar caja" : "Abrir caja";
  $("#quickCashBtn").classList.toggle("danger-btn", Boolean(session));
  $("#quickCashBtn").classList.toggle("primary-btn", !session);
  $("#quickCashBtn").disabled = !can("cash");
  $("#seedBtn").disabled = !can("config");
  $("#todaySales").textContent = formatMoney(numbers.totalSales);
  $("#todayOrders").textContent = String(numbers.orders.length);
  $("#userSelect").innerHTML = state.settings.users
    .filter((user) => user.active)
    .map((user) => `<option value="${user.id}">${user.name} - ${ROLE_LABELS[user.role]}</option>`)
    .join("");
  $("#userSelect").value = currentUser().id;
  $("#userSelect").disabled = true;
  $("#currentRoleLabel").textContent = ROLE_LABELS[currentRole()] || "Sin rol";
  $("#currentRoleMeta").textContent = roleAccessSummary(currentRole());

  $$(".nav-tab").forEach((button) => {
    const allowed = canView(button.dataset.view);
    button.classList.toggle("active", button.dataset.view === selectedView);
    button.classList.toggle("locked", !allowed);
    button.disabled = !allowed;
  });

  $$(".view").forEach((section) => section.classList.remove("active"));
  $(`#view-${selectedView}`).classList.add("active");
  $("#viewTitle").textContent = {
    operacion: "Operacion",
    cocina: "Cocina",
    menu: "Menu",
    inventario: "Inventario",
    caja: "Caja",
    resumen: "Resumen",
    config: "Configuracion",
  }[selectedView];
}

function renderTables() {
  const grid = $("#tablesGrid");
  grid.innerHTML = "";
  $("#addTableBtn").disabled = !can("config");

  state.tables.forEach((table) => {
    const order = getOpenOrder(table.id);
    const status = order ? ORDER_STATUS[order.status] || ORDER_STATUS.pending : null;
    const button = document.createElement("button");
    button.className = `table-card ${order ? `busy ${status.className}` : ""} ${selectedTableId === table.id ? "active" : ""}`;
    button.innerHTML = `
      <strong>${table.name}</strong>
      <small>${table.zone || "Salon"}</small>
      <span>${order ? `${status.label} - ${orderTypeLabel(order.orderType)} - ${order.items.length} items - ${formatMoney(orderTotal(order))}` : "Libre"}</span>
    `;
    button.addEventListener("click", () => {
      selectedTableId = table.id;
      render();
      if (can("orders")) openOrderMenuModal();
    });
    grid.appendChild(button);
  });
}

function renderOrder() {
  const table = state.tables.find((item) => item.id === selectedTableId);
  const order = getOpenOrder();
  const list = $("#orderItems");
  const status = order ? ORDER_STATUS[order.status] || ORDER_STATUS.pending : null;

  $(".order-panel").classList.toggle("no-order", !order);
  $("#selectedTableTitle").textContent = table ? table.name : "Selecciona una mesa";
  list.innerHTML = "";
  $("#orderStatusMeta").innerHTML = order
    ? `
      <span class="status-badge ${status.className}">${status.label}</span>
      <small>${orderTypeLabel(order.orderType)}${order.customerName ? ` - ${order.customerName}` : ""}${order.orderType === "delivery" ? ` - ${deliveryStatusLabel(order.deliveryStatus)}` : ""}</small>
    `
    : `<span class="status-badge muted">Sin comanda</span>`;

  $("#customerOptions").innerHTML = state.customers
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
    .map((customer) => `<option value="${customer.name}"></option>`)
    .join("");
  $("#orderCustomerName").value = order?.customerName || "";
  $("#orderType").value = order?.orderType || "salon";
  $("#deliveryStatus").value = order?.deliveryStatus || "pending";

  const metaDisabled = !order || (!can("orders") && !can("checkout"));
  $("#orderCustomerName").disabled = metaDisabled;
  $("#orderType").disabled = metaDisabled;
  $("#deliveryStatus").disabled = metaDisabled || order?.orderType !== "delivery";
  $("#printDeliveryTicketBtn").disabled = !order || order.orderType !== "delivery" || (!can("orders") && !can("checkout"));

  $("#newOrderBtn").disabled = !selectedTableId || !can("orders");
  $("#openOrderMenuBtn").disabled = !selectedTableId || !can("orders");
  $("#goCheckoutBtn").disabled = !order || order.status !== "served" || order.items.length === 0 || !can("checkout");
  $("#sendKitchenBtn").disabled = !order || order.status !== "pending" || order.items.length === 0 || !can("orders");
  $("#markReadyBtn").disabled = !order || order.status !== "kitchen" || !can("kitchen");
  $("#markServedBtn").disabled = !order || order.status !== "ready" || !can("kitchen");
  $("#moveOrderBtn").disabled = !order || !can("orders");
  $("#mergeOrderBtn").disabled = !order || !can("orders");
  $("#cancelOrderBtn").disabled = !order || !can("orders");
  $("#chargeBtn").disabled = !order || order.status !== "served" || order.items.length === 0 || !can("checkout");
  $("#paymentMethod").disabled = !can("checkout");
  $("#amountReceived").disabled = !can("checkout");
  $("#orderDiscount").disabled = !can("checkout");

  if (!order || order.items.length === 0) {
    list.innerHTML = `<div class="empty-state">Agrega productos desde el menu activo.</div>`;
  } else {
    order.items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "order-item";
      row.innerHTML = `
        <div>
          <strong>${item.name}</strong>
          <small>${formatMoney(item.price)} x ${item.qty} = ${formatMoney(item.price * item.qty)}</small>
          ${item.note ? `<span class="item-note">${item.note}</span>` : ""}
        </div>
        <div class="order-actions">
          <button class="qty-btn" data-action="minus" aria-label="Reducir">-</button>
          <strong>${item.qty}</strong>
          <button class="qty-btn" data-action="plus" aria-label="Aumentar">+</button>
          <button class="note-btn" data-action="note">Nota</button>
        </div>
      `;
      row.querySelector("[data-action='minus']").addEventListener("click", () => changeQty(item.id, -1));
      row.querySelector("[data-action='plus']").addEventListener("click", () => changeQty(item.id, 1));
      row.querySelector("[data-action='note']").addEventListener("click", () => editItemNote(item.id));
      row.querySelectorAll("button").forEach((button) => {
        button.disabled = !can("orders");
      });
      list.appendChild(row);
    });
  }

  $("#orderTotal").textContent = formatMoney(orderTotal(order));
  renderChange();
  renderSplit();
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const products = state.products.filter((product) => {
    if (!product.active) return false;
    return productFilter === "all" || product.type === productFilter;
  });

  if (products.length === 0) {
    grid.innerHTML = `<div class="empty-state">No hay productos activos para este filtro.</div>`;
    return;
  }

  products.forEach((product) => {
    const button = document.createElement("button");
    button.className = "product-button";
    button.innerHTML = `
      <strong>${product.name}</strong>
      <small>${product.category} - ${formatMoney(product.price)}</small>
      <span class="badge ${product.type === "daily" ? "daily" : ""}">${product.type === "daily" ? "Del dia" : "Fijo"}</span>
      <span class="stock-chip ${stockStatus(product).className}">${stockLabel(product)}</span>
    `;
    button.disabled = !can("orders") || (product.trackStock && !product.stockUnlimited && Number(product.stock || 0) <= 0);
    button.addEventListener("click", () => addProductToOrder(product.id));
    grid.appendChild(button);
  });
}

function openOrderMenuModal() {
  if (!requirePermission("orders", "Tu rol no permite tomar pedidos.")) return;

  if (!selectedTableId) {
    showToast("Selecciona una mesa.");
    return;
  }

  const existingOrder = getOpenOrder();
  if (!existingOrder && !getOpenCashSession()) {
    showToast("Abre caja antes de tomar pedidos.");
    setView("caja");
    return;
  }

  if (!existingOrder) createOrderForSelectedTable();
  orderMenuCategory = "all";
  $("#orderMenuSearch").value = "";
  $("#orderMenuModal").classList.remove("hidden");
  $("#orderMenuModal").setAttribute("aria-hidden", "false");
  renderOrderMenu();
  setTimeout(() => $("#orderMenuSearch").focus(), 0);
}

function closeOrderMenuModal() {
  $("#orderMenuModal").classList.add("hidden");
  $("#orderMenuModal").setAttribute("aria-hidden", "true");
  render();
}

function renderOrderMenu() {
  const order = getOpenOrder();
  const table = state.tables.find((item) => item.id === selectedTableId);
  const search = $("#orderMenuSearch").value.trim().toLowerCase();
  const activeProducts = state.products.filter((product) => product.active);
  const categories = ["all", ...Array.from(new Set(activeProducts.map((product) => product.category || "Sin categoria")))];

  $("#orderMenuTitle").textContent = table ? table.name : "Selecciona una mesa";
  $("#orderMenuMeta").textContent = order
    ? `${orderTypeLabel(order.orderType)} - ${order.items.reduce((total, item) => total + item.qty, 0)} items - ${formatMoney(orderTotal(order))}`
    : "Sin comanda activa";

  $("#orderMenuCategories").innerHTML = categories.map((category) => `
    <button class="filter-chip ${orderMenuCategory === category ? "active" : ""}" data-menu-category="${category}">
      ${category === "all" ? "Todo" : category}
    </button>
  `).join("");

  $$("#orderMenuCategories [data-menu-category]").forEach((button) => {
    button.addEventListener("click", () => {
      orderMenuCategory = button.dataset.menuCategory;
      renderOrderMenu();
    });
  });

  const products = activeProducts.filter((product) => {
    const categoryMatch = orderMenuCategory === "all" || (product.category || "Sin categoria") === orderMenuCategory;
    const searchMatch = !search || `${product.name} ${product.category}`.toLowerCase().includes(search);
    return categoryMatch && searchMatch;
  });

  $("#orderMenuProducts").innerHTML = products.length
    ? products.map((product) => `
      <button class="product-button order-menu-product" data-order-menu-product="${product.id}">
        <strong>${product.name}</strong>
        <small>${product.category} - ${formatMoney(product.price)}</small>
        <span class="stock-chip ${stockStatus(product).className}">${stockLabel(product)}</span>
      </button>
    `).join("")
    : `<div class="empty-state">No hay productos para mostrar.</div>`;

  $$("#orderMenuProducts [data-order-menu-product]").forEach((button) => {
    const product = state.products.find((item) => item.id === button.dataset.orderMenuProduct);
    button.disabled = !can("orders") || (product?.trackStock && !product.stockUnlimited && Number(product.stock || 0) <= 0);
    button.addEventListener("click", () => {
      addProductToOrder(button.dataset.orderMenuProduct);
      renderOrderMenu();
    });
  });

  $("#orderMenuSummary").innerHTML = order?.items.length
    ? `
      <div class="order-menu-items">
        ${order.items.map((item) => `
          <div class="order-menu-item-row">
            <div>
              <strong>${item.qty} x ${item.name}</strong>
              ${item.note ? `<small>${item.note}</small>` : ""}
            </div>
            <span>${formatMoney(item.qty * item.price)}</span>
          </div>
        `).join("")}
      </div>
      <div class="order-menu-total">
        <span>Total</span>
        <strong>${formatMoney(orderTotal(order))}</strong>
      </div>
    `
    : `<div class="empty-state">Agrega productos desde la cuadricula.</div>`;
  $("#orderMenuSendKitchenBtn").disabled = !order || order.status !== "pending" || order.items.length === 0 || !can("orders");
}

function renderProductList() {
  const list = $("#productList");
  list.innerHTML = "";

  $$("#productForm input, #productForm select, #productForm button").forEach((control) => {
    control.disabled = !can("menu");
  });
  updateProductStockFields();

  state.products.forEach((product) => {
    const row = document.createElement("div");
    row.className = "data-row";
    row.innerHTML = `
      <div>
        <strong>${product.name}</strong>
        <small>${product.category} - ${formatMoney(product.price)} - ${product.type === "daily" ? "Menu del dia" : "Menu fijo"}</small>
        <small>${stockLabel(product)}</small>
      </div>
      <div class="row-actions">
        <button class="ghost-btn" data-toggle-product="${product.id}">${product.active ? "Activo" : "Oculto"}</button>
        <button class="danger-btn" data-delete-product="${product.id}">Eliminar</button>
      </div>
    `;
    row.querySelector("[data-toggle-product]").disabled = !can("menu");
    row.querySelector("[data-delete-product]").disabled = !can("menu");
    row.querySelector("[data-toggle-product]").addEventListener("click", () => toggleProduct(product.id));
    row.querySelector("[data-delete-product]").addEventListener("click", () => deleteProduct(product.id));
    list.appendChild(row);
  });
}

function updateProductStockFields() {
  const mode = $("#productTrackStock").value;
  const disabled = mode !== "yes" || !can("menu");
  $("#productStock").disabled = disabled;
  $("#productMinStock").disabled = disabled;
  if (mode !== "yes") {
    $("#productStock").value = "";
    $("#productMinStock").value = "";
  }
}

function renderChange() {
  const order = getOpenOrder();
  const subtotal = orderTotal(order);
  const discountInput = $("#orderDiscount");
  const discount = Math.min(Math.max(0, Number(discountInput.value || 0)), subtotal);
  const total = payableTotal(order, discount);
  const method = $("#paymentMethod").value;
  const received = Number($("#amountReceived").value || 0);
  const change = method === "efectivo" ? Math.max(0, received - total) : 0;
  $("#orderTotal").textContent = discount > 0
    ? `${formatMoney(total)} (desc. ${formatMoney(discount)})`
    : formatMoney(total);
  $("#changeDue").textContent = formatMoney(change);
}

function renderSplit() {
  const order = getOpenOrder();
  const splitBox = $("#splitBox");
  const splitItems = $("#splitItems");
  $("#splitPaymentMethod").disabled = !can("checkout");
  $("#splitAmountReceived").disabled = !can("checkout");
  $("#clearSplitBtn").disabled = !can("checkout");

  if (!order || order.status !== "served" || order.items.length === 0) {
    splitBox.classList.add("muted");
    splitItems.innerHTML = `<div class="empty-state">Disponible cuando la comanda este servida.</div>`;
    $("#splitTotal").textContent = formatMoney(0);
    $("#splitChangeDue").textContent = formatMoney(0);
    $("#chargeSplitBtn").disabled = true;
    return;
  }

  splitBox.classList.remove("muted");
  splitItems.innerHTML = "";

  order.items.forEach((item) => {
    const qty = splitQtyForItem(item.id);
    const row = document.createElement("div");
    row.className = "split-row";
    row.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <small>Disponible: ${item.qty} - ${formatMoney(item.price)}</small>
      </div>
      <div class="split-actions">
        <button class="qty-btn" data-action="split-minus" aria-label="Quitar">-</button>
        <strong>${qty}</strong>
        <button class="qty-btn" data-action="split-plus" aria-label="Agregar">+</button>
      </div>
    `;
    row.querySelector("[data-action='split-minus']").addEventListener("click", () => changeSplitQty(item.id, -1));
    row.querySelector("[data-action='split-plus']").addEventListener("click", () => changeSplitQty(item.id, 1));
    splitItems.appendChild(row);
  });

  const total = splitTotal(order);
  const method = $("#splitPaymentMethod").value;
  const received = Number($("#splitAmountReceived").value || 0);
  const change = method === "efectivo" ? Math.max(0, received - total) : 0;

  $("#splitTotal").textContent = formatMoney(total);
  $("#splitChangeDue").textContent = formatMoney(change);
  $("#chargeSplitBtn").disabled = total <= 0 || !can("checkout");
  $$("#splitItems button").forEach((button) => {
    button.disabled = !can("checkout");
  });
}

function renderCashSplit() {
  const order = getOpenOrder();
  const splitBox = $("#cashSplitBox");
  const splitItems = $("#cashSplitItems");
  $("#cashSplitPaymentMethod").disabled = !can("checkout");
  $("#cashSplitAmountReceived").disabled = !can("checkout");
  $("#cashClearSplitBtn").disabled = !can("checkout");

  if (!order || order.status !== "served" || order.items.length === 0) {
    splitBox.classList.add("muted");
    splitItems.innerHTML = `<div class="empty-state">Disponible cuando la comanda este servida.</div>`;
    $("#cashSplitTotal").textContent = formatMoney(0);
    $("#cashSplitChangeDue").textContent = formatMoney(0);
    $("#cashChargeSplitBtn").disabled = true;
    return;
  }

  splitBox.classList.remove("muted");
  splitItems.innerHTML = "";

  order.items.forEach((item) => {
    const qty = splitQtyForItem(item.id);
    const row = document.createElement("div");
    row.className = "split-row";
    row.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <small>Disponible: ${item.qty} - ${formatMoney(item.price)}</small>
      </div>
      <div class="split-actions">
        <button class="qty-btn" data-action="cash-split-minus" aria-label="Quitar">-</button>
        <strong>${qty}</strong>
        <button class="qty-btn" data-action="cash-split-plus" aria-label="Agregar">+</button>
      </div>
    `;
    row.querySelector("[data-action='cash-split-minus']").addEventListener("click", () => changeSplitQty(item.id, -1));
    row.querySelector("[data-action='cash-split-plus']").addEventListener("click", () => changeSplitQty(item.id, 1));
    splitItems.appendChild(row);
  });

  const total = splitTotal(order);
  const method = $("#cashSplitPaymentMethod").value;
  const received = Number($("#cashSplitAmountReceived").value || 0);
  const change = method === "efectivo" ? Math.max(0, received - total) : 0;

  $("#cashSplitTotal").textContent = formatMoney(total);
  $("#cashSplitChangeDue").textContent = formatMoney(change);
  $("#cashChargeSplitBtn").disabled = total <= 0 || !can("checkout");
  $$("#cashSplitItems button").forEach((button) => {
    button.disabled = !can("checkout");
  });
}

function renderCashSessionReport(numbers = currentCashNumbers()) {
  const session = numbers.cashSession;
  const activeOrders = state.orders.filter(isActiveOrder);

  if (!session) {
    $("#cashSessionReport").innerHTML = `<div class="empty-state">Aun no se ha abierto caja hoy.</div>`;
    return;
  }

  const openedAt = new Date(session.openedAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
  const closedAt = session.closedAt
    ? new Date(session.closedAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })
    : null;
  const expectedCash = session.status === "closed" ? Number(session.expectedCash || 0) : numbers.expectedCash;
  const countedCash = session.status === "closed" ? Number(session.countedCash || 0) : null;
  const difference = session.status === "closed" ? Number(session.difference || 0) : null;

  $("#cashSessionReport").innerHTML = `
    <div class="data-row">
      <div>
        <strong>Inicio</strong>
        <small>${openedAt} - ${userName(session.openedBy)}</small>
      </div>
      <strong>${formatMoney(session.openingAmount)}</strong>
    </div>
    <div class="data-row">
      <div>
        <strong>Cierre</strong>
        <small>${closedAt ? `${closedAt} - ${userName(session.closedBy)}` : "Caja aun abierta"}</small>
      </div>
      <strong>${closedAt ? formatMoney(countedCash) : "-"}</strong>
    </div>
    <div class="data-row"><span>Efectivo esperado</span><strong>${formatMoney(expectedCash)}</strong></div>
    <div class="data-row"><span>Diferencia</span><strong>${difference === null ? "-" : formatMoney(difference)}</strong></div>
    <div class="data-row"><span>Ventas cobradas</span><strong>${numbers.orders.length}</strong></div>
    <div class="data-row"><span>Comandas activas</span><strong>${activeOrders.length}</strong></div>
    ${session.note ? `<div class="data-row"><span>Nota de cierre</span><strong>${session.note}</strong></div>` : ""}
  `;
}

function renderCash() {
  const numbers = currentCashNumbers();
  const order = getOpenOrder();
  const payableOrders = state.orders.filter((item) => isActiveOrder(item) && item.items.length > 0);
  const movementsList = $("#cashMovementsList");

  $("#cashCheckoutMeta").innerHTML = order
    ? `
      <div class="data-row">
        <div>
          <strong>${tableName(order.tableId)} - ${orderTypeLabel(order.orderType)}</strong>
          <small>${ORDER_STATUS[order.status]?.label || "Pendiente"} - ${order.items.length} items</small>
          ${order.customerName ? `<small>${order.customerName}</small>` : ""}
        </div>
        <strong>${formatMoney(orderTotal(order))}</strong>
      </div>
    `
    : `<div class="empty-state">Selecciona una mesa con comanda para cobrar.</div>`;

  $("#cashOrdersList").innerHTML = payableOrders.length
    ? payableOrders.map((item) => `
      <button class="cash-order-card ${item.tableId === selectedTableId ? "active" : ""}" data-cash-order-table="${item.tableId}">
        <strong>${tableName(item.tableId)}</strong>
        <small>${ORDER_STATUS[item.status]?.label || "Pendiente"} - ${item.items.length} items</small>
        <span>${formatMoney(orderTotal(item))}</span>
      </button>
    `).join("")
    : `<div class="empty-state">No hay comandas activas para cobrar.</div>`;

  $$("#cashOrdersList [data-cash-order-table]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedTableId = button.dataset.cashOrderTable;
      render();
    });
  });

  movementsList.innerHTML = numbers.movements.length
    ? numbers.movements.slice().reverse().map((movement) => {
      const label = movement.type === "income" ? "Ingreso" : "Egreso";
      const sign = movement.type === "income" ? "+" : "-";
      return `
        <div class="data-row">
          <div>
            <strong>${label}: ${movement.reason}</strong>
            <small>${new Date(movement.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}</small>
          </div>
          <strong>${sign}${formatMoney(movement.amount)}</strong>
        </div>
      `;
    }).join("")
    : `<div class="empty-state">Aun no hay movimientos de caja.</div>`;

  $("#cashMoveOrderBtn").disabled = !order || !can("orders");
  $("#cashMergeOrderBtn").disabled = !order || !can("orders");
  $("#cashCancelOrderBtn").disabled = !order || !can("orders");
  renderCashSplit();
  $("#movementType").disabled = !can("cash");
  $("#movementAmount").disabled = !can("cash");
  $("#movementReason").disabled = !can("cash");
  $("#cashMovementForm button").disabled = !can("cash") || !numbers.openSession;
}

function renderInventory() {
  const tracked = trackedProducts();
  const finite = tracked.filter((product) => !product.stockUnlimited);
  const unlimited = tracked.filter((product) => product.stockUnlimited);
  const low = finite.filter((product) => Number(product.stock || 0) > 0 && Number(product.stock || 0) <= Number(product.minStock || 0));
  const empty = finite.filter((product) => Number(product.stock || 0) <= 0);
  const totalUnits = finite.reduce((total, product) => total + Number(product.stock || 0), 0);

  $("#inventoryCards").innerHTML = `
    <div class="summary-card"><span>Productos controlados</span><strong>${tracked.length}</strong></div>
    <div class="summary-card"><span>Unidades en stock</span><strong>${totalUnits}</strong></div>
    <div class="summary-card"><span>Stock ilimitado</span><strong>${unlimited.length}</strong></div>
    <div class="summary-card"><span>Bajo stock</span><strong>${low.length}</strong></div>
    <div class="summary-card"><span>Sin stock</span><strong>${empty.length}</strong></div>
  `;

  $("#inventoryList").innerHTML = tracked.length
    ? tracked.map((product) => {
      const status = stockStatus(product);
      return `
        <div class="data-row inventory-row">
          <div>
            <strong>${product.name}</strong>
            <small>${product.category} - ${stockLabel(product)}</small>
          </div>
          <span class="stock-chip ${status.className}">${status.label}</span>
        </div>
      `;
    }).join("")
    : `<div class="empty-state">No hay productos con control de stock.</div>`;

  const selectedInventoryProduct = $("#inventoryProduct").value;
  const productOptions = state.products
    .map((product) => `<option value="${product.id}">${product.name}</option>`)
    .join("");
  $("#inventoryProduct").innerHTML = productOptions || `<option value="">Sin productos</option>`;
  $("#priceProduct").innerHTML = productOptions || `<option value="">Sin productos</option>`;
  if (selectedInventoryProduct && state.products.some((product) => product.id === selectedInventoryProduct)) {
    $("#inventoryProduct").value = selectedInventoryProduct;
  }

  const disabled = !can("inventory") || state.products.length === 0;
  $$("#inventoryMovementForm select, #inventoryMovementForm input, #inventoryMovementForm button").forEach((control) => {
    control.disabled = disabled;
  });
  const priceDisabled = !can("config") || state.products.length === 0;
  $$("#priceChangeForm select, #priceChangeForm input, #priceChangeForm button").forEach((control) => {
    control.disabled = priceDisabled;
  });

  $("#inventoryMovementsList").innerHTML = state.inventoryMovements.length
    ? state.inventoryMovements.slice().reverse().slice(0, 12).map((movement) => {
      const labels = { in: "Ingreso", out: "Salida", set: "Ajuste", price: "Precio" };
      const sign = movement.type === "in" ? "+" : movement.type === "out" ? "-" : movement.type === "price" ? "" : "=";
      return `
        <div class="data-row">
          <div>
            <strong>${labels[movement.type] || "Movimiento"}: ${movement.productName}</strong>
            <small>${movement.reason} - ${new Date(movement.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })} - ${userName(movement.userId)}</small>
          </div>
          <strong>${sign}${movement.qty}</strong>
        </div>
      `;
    }).join("")
    : `<div class="empty-state">Aun no hay movimientos de inventario.</div>`;
}

function renderConfig() {
  const business = state.settings.business;
  $("#businessName").value = business.name || "";
  $("#businessRuc").value = business.ruc || "";
  $("#businessAddress").value = business.address || "";
  $("#businessPhone").value = business.phone || "";
  $("#adminPin").value = "";
  $("#adminPin").placeholder = state.settings.security?.adminPin ? "PIN configurado" : "1234";

  const disabled = !can("config");
  $$("#businessForm input, #businessForm button, #tableForm input, #tableForm button").forEach((control) => {
    control.disabled = disabled;
  });
  $$("#securityForm input, #securityForm button").forEach((control) => {
    control.disabled = disabled;
  });
  $$("#userForm input, #userForm select, #userForm button").forEach((control) => {
    control.disabled = disabled;
  });
  $$("#roleAccessForm select, #roleAccessForm button").forEach((control) => {
    control.disabled = disabled;
  });
  $$("#customerForm input, #customerForm button, #reservationForm input, #reservationForm select, #reservationForm button").forEach((control) => {
    control.disabled = disabled;
  });

  renderRoleAccessConfig();

  $("#reservationTable").innerHTML = state.tables.map((table) => `
    <option value="${table.id}">${table.name}</option>
  `).join("");

  $("#configTablesList").innerHTML = state.tables.length
    ? state.tables.map((table) => `
      <div class="data-row table-config-row">
        <div>
          <strong>${table.name}</strong>
          <small>${table.zone || "Salon"}</small>
        </div>
        <div class="row-actions">
          <button class="ghost-btn" data-edit-table="${table.id}">Editar</button>
          <button class="danger-btn" data-delete-table="${table.id}">Eliminar</button>
        </div>
      </div>
    `).join("")
    : `<div class="empty-state">Aun no hay mesas configuradas.</div>`;

  $$("#configTablesList [data-edit-table]").forEach((button) => {
    button.disabled = disabled;
    button.addEventListener("click", () => editTable(button.dataset.editTable));
  });

  $$("#configTablesList [data-delete-table]").forEach((button) => {
    button.disabled = disabled;
    button.addEventListener("click", () => deleteTable(button.dataset.deleteTable));
  });

  $("#usersList").innerHTML = state.settings.users.length
    ? state.settings.users.map((user) => `
      <div class="data-row user-row ${user.active ? "" : "inactive"}">
        <div>
          <strong>${user.name}</strong>
          <small>${ROLE_LABELS[user.role]}${user.id === currentUser().id ? " - activo" : ""}</small>
        </div>
        <div class="row-actions">
          <button class="ghost-btn" data-select-user="${user.id}">Usar</button>
          <button class="ghost-btn" data-edit-user="${user.id}">Editar</button>
          <button class="${user.active ? "danger-btn" : "secondary-btn"}" data-toggle-user="${user.id}">
            ${user.active ? "Desactivar" : "Activar"}
          </button>
        </div>
      </div>
    `).join("")
    : `<div class="empty-state">No hay usuarios configurados.</div>`;

  $$("#usersList [data-select-user]").forEach((button) => {
    const user = state.settings.users.find((item) => item.id === button.dataset.selectUser);
    button.disabled = disabled || !user?.active;
    button.addEventListener("click", () => changeUser(button.dataset.selectUser));
  });

  $$("#usersList [data-edit-user]").forEach((button) => {
    button.disabled = disabled;
    button.addEventListener("click", () => editUser(button.dataset.editUser));
  });

  $$("#usersList [data-toggle-user]").forEach((button) => {
    button.disabled = disabled;
    button.addEventListener("click", () => toggleUser(button.dataset.toggleUser));
  });

  $("#customersList").innerHTML = state.customers.length
    ? state.customers
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
      .map((customer) => `
        <div class="data-row">
          <div>
            <strong>${customer.name}</strong>
            <small>Nombre guardado</small>
          </div>
          <button class="danger-btn" data-delete-customer="${customer.id}">Eliminar</button>
        </div>
      `).join("")
    : `<div class="empty-state">Aun no hay clientes guardados.</div>`;

  $$("#customersList [data-delete-customer]").forEach((button) => {
    button.disabled = disabled;
    button.addEventListener("click", () => deleteCustomer(button.dataset.deleteCustomer));
  });

  const reservations = state.reservations
    .slice()
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  $("#reservationsList").innerHTML = reservations.length
    ? reservations.map((reservation) => `
      <div class="data-row">
        <div>
          <strong>${reservation.customerName}</strong>
          <small>${reservation.date} ${reservation.time} - ${tableName(reservation.tableId)}</small>
          ${reservation.notes ? `<small>${reservation.notes}</small>` : ""}
        </div>
        <button class="danger-btn" data-delete-reservation="${reservation.id}">Eliminar</button>
      </div>
    `).join("")
    : `<div class="empty-state">Aun no hay reservas registradas.</div>`;

  $$("#reservationsList [data-delete-reservation]").forEach((button) => {
    button.disabled = disabled;
    button.addEventListener("click", () => deleteReservation(button.dataset.deleteReservation));
  });
}

function renderReport() {
  const numbers = currentCashNumbers();
  const payments = numbers.payments;
  const averageTicket = numbers.orders.length ? numbers.totalSales / numbers.orders.length : 0;
  const netMovements = numbers.movementIncome - numbers.movementExpense;
  const stockAlerts = trackedProducts()
    .filter((product) => !product.stockUnlimited && Number(product.stock || 0) <= Number(product.minStock || 0))
    .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));

  $("#reportCards").innerHTML = `
    <div class="summary-card"><span>Total vendido</span><strong>${formatMoney(numbers.totalSales)}</strong></div>
    <div class="summary-card"><span>Pedidos cobrados</span><strong>${numbers.orders.length}</strong></div>
    <div class="summary-card"><span>Ticket promedio</span><strong>${formatMoney(averageTicket)}</strong></div>
    <div class="summary-card"><span>Efectivo esperado</span><strong>${formatMoney(numbers.expectedCash)}</strong></div>
    <div class="summary-card"><span>Ventas en efectivo</span><strong>${formatMoney(numbers.cashSales)}</strong></div>
    <div class="summary-card"><span>Movimientos netos</span><strong>${formatMoney(netMovements)}</strong></div>
    <div class="summary-card"><span>Descuentos aplicados</span><strong>${formatMoney(numbers.totalDiscounts)}</strong></div>
    <div class="summary-card"><span>Comandas anuladas</span><strong>${numbers.cancelledOrders.length}</strong></div>
  `;

  renderCashSessionReport(numbers);

  const productMap = new Map();
  numbers.orders.forEach((order) => {
    order.items.forEach((item) => {
      const current = productMap.get(item.productId) || { name: item.name, qty: 0, total: 0 };
      current.qty += item.qty;
      current.total += item.qty * item.price;
      productMap.set(item.productId, current);
    });
  });

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 8);

  $("#topProducts").innerHTML = topProducts.length
    ? topProducts.map((item) => `
      <div class="data-row">
        <div><strong>${item.name}</strong><small>${item.qty} vendidos</small></div>
        <strong>${formatMoney(item.total)}</strong>
      </div>
    `).join("")
    : `<div class="empty-state">Aun no hay productos vendidos.</div>`;

  $("#paymentBreakdown").innerHTML = Object.keys(payments).length
    ? Object.entries(payments).map(([method, total]) => `
      <div class="data-row"><span>${paymentLabel(method)}</span><strong>${formatMoney(total)}</strong></div>
    `).join("")
    : `<div class="empty-state">Aun no hay metodos de pago.</div>`;

  const orderTypeMap = numbers.orders.reduce((map, order) => {
    const key = ORDER_TYPES[order.orderType] ? order.orderType : "salon";
    const current = map.get(key) || { count: 0, total: 0 };
    current.count += 1;
    current.total += Number(order.total || 0);
    map.set(key, current);
    return map;
  }, new Map());

  $("#orderTypeReport").innerHTML = Object.keys(ORDER_TYPES).map((type) => {
    const value = orderTypeMap.get(type) || { count: 0, total: 0 };
    return `
      <div class="data-row">
        <div><strong>${orderTypeLabel(type)}</strong><small>${value.count} pedidos</small></div>
        <strong>${formatMoney(value.total)}</strong>
      </div>
    `;
  }).join("");

  const hourlyMap = new Map();
  numbers.orders.forEach((order) => {
    const hour = new Date(order.paidAt).getHours();
    const current = hourlyMap.get(hour) || { total: 0, count: 0 };
    current.total += order.total;
    current.count += 1;
    hourlyMap.set(hour, current);
  });
  const hourlyRows = Array.from(hourlyMap.entries()).sort((a, b) => a[0] - b[0]);
  const maxHourly = Math.max(...hourlyRows.map(([, value]) => value.total), 0);

  $("#hourlySales").innerHTML = hourlyRows.length
    ? hourlyRows.map(([hour, value]) => {
      const width = maxHourly ? Math.max(6, (value.total / maxHourly) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-meta">
            <strong>${String(hour).padStart(2, "0")}:00</strong>
            <span>${value.count} pedidos - ${formatMoney(value.total)}</span>
          </div>
          <div class="bar-track"><span style="width: ${width}%"></span></div>
        </div>
      `;
    }).join("")
    : `<div class="empty-state">Aun no hay ventas por hora.</div>`;

  $("#cashMovementReport").innerHTML = numbers.movements.length
    ? numbers.movements.slice().reverse().slice(0, 8).map((movement) => {
      const label = movement.type === "income" ? "Ingreso" : "Egreso";
      const sign = movement.type === "income" ? "+" : "-";
      return `
        <div class="data-row">
          <div>
            <strong>${label}: ${movement.reason}</strong>
            <small>${new Date(movement.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })} - ${userName(movement.userId)}</small>
          </div>
          <strong>${sign}${formatMoney(movement.amount)}</strong>
        </div>
      `;
    }).join("")
    : `<div class="empty-state">Aun no hay movimientos de caja.</div>`;

  const discountedOrders = numbers.orders.filter((order) => Number(order.discount || 0) > 0);
  const exceptions = [
    ...discountedOrders.map((order) => ({
      label: `Descuento: ${tableName(order.tableId)}`,
      meta: `${new Date(order.paidAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })} - ${paymentLabel(order.paymentMethod)}`,
      value: formatMoney(order.discount),
    })),
    ...numbers.cancelledOrders.map((order) => ({
      label: `Anulada: ${tableName(order.tableId)}`,
      meta: new Date(order.cancelledAt || order.updatedAt || order.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }),
      value: `${order.items.length} items`,
    })),
  ];

  $("#exceptionsReport").innerHTML = exceptions.length
    ? exceptions.slice(0, 10).map((item) => `
      <div class="data-row">
        <div><strong>${item.label}</strong><small>${item.meta}</small></div>
        <strong>${item.value}</strong>
      </div>
    `).join("")
    : `<div class="empty-state">No hay anulaciones ni descuentos.</div>`;

  $("#stockAlertsReport").innerHTML = stockAlerts.length
    ? stockAlerts.slice(0, 10).map((product) => {
      const status = stockStatus(product);
      return `
        <div class="data-row inventory-row">
          <div>
            <strong>${product.name}</strong>
            <small>${stockLabel(product)}</small>
          </div>
          <span class="stock-chip ${status.className}">${status.label}</span>
        </div>
      `;
    }).join("")
    : `<div class="empty-state">No hay alertas de stock.</div>`;

  const userSales = new Map();
  numbers.orders.forEach((order) => {
    const userId = order.waiterUserId || order.createdBy || order.paidBy || "unknown";
    const current = userSales.get(userId) || { name: userName(userId), count: 0, total: 0, discounts: 0 };
    current.count += 1;
    current.total += order.total;
    current.discounts += Number(order.discount || 0);
    userSales.set(userId, current);
  });

  const userRows = Array.from(userSales.values()).sort((a, b) => b.total - a.total);
  $("#userSalesReport").innerHTML = userRows.length
    ? userRows.map((item) => `
      <div class="data-row">
        <div>
          <strong>${item.name}</strong>
          <small>${item.count} pedidos - descuentos ${formatMoney(item.discounts)}</small>
        </div>
        <strong>${formatMoney(item.total)}</strong>
      </div>
    `).join("")
    : `<div class="empty-state">Aun no hay ventas por usuario.</div>`;

  const recentOrders = numbers.orders
    .slice()
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
    .slice(0, 8);

  $("#recentTickets").innerHTML = recentOrders.length
    ? recentOrders.map((order) => `
      <div class="data-row ticket-row">
        <div>
          <strong>${orderTypeLabel(order.orderType)} - ${formatMoney(order.total)}</strong>
          <small>${new Date(order.paidAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })} - ${tableName(order.tableId)} - ${paymentLabel(order.paymentMethod)} - ${userName(order.paidBy)}</small>
          ${order.customerName ? `<small>${order.customerName}</small>` : ""}
        </div>
        <div class="row-actions">
          <button class="secondary-btn" data-ticket-order="${order.id}">Ver ticket</button>
          ${order.orderType === "delivery" ? `<button class="ghost-btn" data-delivery-ticket-order="${order.id}">Delivery</button>` : ""}
        </div>
      </div>
    `).join("")
    : `<div class="empty-state">Aun no hay tickets emitidos.</div>`;

  $$("#recentTickets [data-ticket-order]").forEach((button) => {
    button.addEventListener("click", () => openTicket(button.dataset.ticketOrder));
  });

  $$("#recentTickets [data-delivery-ticket-order]").forEach((button) => {
    button.addEventListener("click", () => openTicket(button.dataset.deliveryTicketOrder, "delivery"));
  });
}

function renderKitchen() {
  const board = $("#kitchenBoard");
  const stats = $("#kitchenStats");
  const kitchenOrders = state.orders
    .filter((order) => order.status === "kitchen" || order.status === "ready")
    .sort((a, b) => new Date(a.sentToKitchenAt || a.updatedAt || a.createdAt) - new Date(b.sentToKitchenAt || b.updatedAt || b.createdAt));
  const pendingOrders = state.orders.filter((order) => order.status === "pending").length;
  const readyOrders = state.orders.filter((order) => order.status === "ready").length;
  const servedOrders = state.orders.filter((order) => order.status === "served").length;

  stats.innerHTML = `
    <div class="summary-card"><span>En cocina</span><strong>${state.orders.filter((order) => order.status === "kitchen").length}</strong></div>
    <div class="summary-card"><span>Listos</span><strong>${readyOrders}</strong></div>
    <div class="summary-card"><span>Pendientes</span><strong>${pendingOrders}</strong></div>
    <div class="summary-card"><span>Servidos</span><strong>${servedOrders}</strong></div>
    <div class="summary-card"><span>Items por preparar</span><strong>${kitchenOrders.filter((order) => order.status === "kitchen").reduce((total, order) => total + order.items.reduce((sum, item) => sum + item.qty, 0), 0)}</strong></div>
  `;

  if (kitchenOrders.length === 0) {
    board.innerHTML = `<div class="empty-state">No hay comandas enviadas a cocina.</div>`;
    return;
  }

  board.innerHTML = "";
  kitchenOrders.forEach((order) => {
    const table = state.tables.find((item) => item.id === order.tableId);
    const sentAt = new Date(order.sentToKitchenAt || order.updatedAt || order.createdAt).toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const card = document.createElement("article");
    const status = ORDER_STATUS[order.status];
    card.className = `kitchen-ticket ${status.className}`;
    card.innerHTML = `
      <div class="kitchen-ticket-head">
        <div>
          <span class="eyebrow">${sentAt}</span>
          <h3>${table?.name || "Mesa"}</h3>
          <small>${orderTypeLabel(order.orderType)}${order.customerName ? ` - ${order.customerName}` : ""}</small>
        </div>
        <span class="status-badge ${status.className}">${status.label}</span>
      </div>
      <div class="kitchen-items">
        ${order.items.map((item) => `
          <div class="kitchen-item">
            <strong>${item.qty}x</strong>
            <span>${item.name}${item.note ? `<small>${item.note}</small>` : ""}</span>
          </div>
        `).join("")}
      </div>
      <div class="kitchen-actions">
        <button class="primary-btn" data-next-order="${order.id}">
          ${order.status === "kitchen" ? "Marcar listo" : "Marcar servido"}
        </button>
        <button class="danger-btn" data-cancel-kitchen-order="${order.id}">Anular</button>
      </div>
    `;
    card.querySelector("[data-next-order]").disabled = !can("kitchen");
    card.querySelector("[data-cancel-kitchen-order]").disabled = !can("kitchen");
    card.querySelector("[data-next-order]").addEventListener("click", () => {
      updateOrderStatusForOrder(order.id, order.status === "kitchen" ? "ready" : "served");
    });
    card.querySelector("[data-cancel-kitchen-order]").addEventListener("click", () => {
      cancelOrder(order, "kitchen");
    });
    board.appendChild(card);
  });
}

function render() {
  renderLayoutMeta();
  renderTables();
  renderOrder();
  renderProducts();
  renderProductList();
  renderInventory();
  renderCash();
  renderConfig();
  renderReport();
  renderKitchen();
}

function bindEvents() {
  $$(".nav-tab").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));

  $("#loginForm").addEventListener("submit", loginUser);
  $("#logoutBtn").addEventListener("click", logoutUser);
  $("#appDialogForm").addEventListener("submit", submitAppDialog);
  $("#appDialogCancel").addEventListener("click", () => closeAppDialog({ confirmed: false, value: null }));
  $("#appModalBackdrop").addEventListener("click", () => closeAppDialog({ confirmed: false, value: null }));
  $("#userSelect").addEventListener("change", (event) => changeUser(event.target.value));
  $("#quickCashBtn").addEventListener("click", () => {
    if (getOpenCashSession()) {
      closeCashWithModal();
      return;
    }
    openCashWithModal();
  });
  $("#addTableBtn").addEventListener("click", addTable);
  $("#newOrderBtn").addEventListener("click", openOrderMenuModal);
  $("#openOrderMenuBtn").addEventListener("click", openOrderMenuModal);
  $("#goCheckoutBtn").addEventListener("click", () => setView("caja"));
  $("#closeOrderMenuBtn").addEventListener("click", closeOrderMenuModal);
  $("#finishOrderMenuBtn").addEventListener("click", closeOrderMenuModal);
  $("#orderMenuSendKitchenBtn").addEventListener("click", async () => {
    await updateOrderStatus("kitchen");
    renderOrderMenu();
  });
  $("#orderMenuBackdrop").addEventListener("click", closeOrderMenuModal);
  $("#orderMenuSearch").addEventListener("input", renderOrderMenu);

  $$(".filter-chip").forEach((button) => {
    button.addEventListener("click", () => {
      productFilter = button.dataset.filter;
      $$(".filter-chip").forEach((chip) => chip.classList.toggle("active", chip === button));
      renderProducts();
    });
  });

  $("#paymentMethod").addEventListener("change", renderChange);
  $("#amountReceived").addEventListener("input", renderChange);
  $("#orderDiscount").addEventListener("input", renderChange);
  $("#orderCustomerName").addEventListener("change", updateOrderMeta);
  $("#orderCustomerName").addEventListener("blur", updateOrderMeta);
  $("#orderType").addEventListener("change", updateOrderMeta);
  $("#deliveryStatus").addEventListener("change", updateOrderMeta);
  $("#printDeliveryTicketBtn").addEventListener("click", () => {
    const order = getOpenOrder();
    if (order?.orderType === "delivery") openTicket(order.id, "delivery");
  });
  $("#sendKitchenBtn").addEventListener("click", () => updateOrderStatus("kitchen"));
  $("#markReadyBtn").addEventListener("click", () => updateOrderStatus("ready"));
  $("#markServedBtn").addEventListener("click", () => updateOrderStatus("served"));
  $("#moveOrderBtn").addEventListener("click", moveSelectedOrder);
  $("#mergeOrderBtn").addEventListener("click", mergeSelectedOrder);
  $("#cashMoveOrderBtn").addEventListener("click", moveSelectedOrder);
  $("#cashMergeOrderBtn").addEventListener("click", mergeSelectedOrder);
  $("#cashCancelOrderBtn").addEventListener("click", () => cancelSelectedOrder("orders"));
  $("#cancelOrderBtn").addEventListener("click", () => updateOrderStatus("cancelled"));
  $("#chargeBtn").addEventListener("click", chargeSelectedOrder);
  $("#splitPaymentMethod").addEventListener("change", renderSplit);
  $("#splitAmountReceived").addEventListener("input", renderSplit);
  $("#clearSplitBtn").addEventListener("click", clearSplitDraft);
  $("#chargeSplitBtn").addEventListener("click", chargeSplitOrder);
  $("#cashSplitPaymentMethod").addEventListener("change", renderCashSplit);
  $("#cashSplitAmountReceived").addEventListener("input", renderCashSplit);
  $("#cashClearSplitBtn").addEventListener("click", clearSplitDraft);
  $("#cashChargeSplitBtn").addEventListener("click", chargeCashSplitOrder);
  $("#productForm").addEventListener("submit", addProduct);
  $("#productTrackStock").addEventListener("change", updateProductStockFields);
  $("#inventoryMovementForm").addEventListener("submit", addInventoryMovement);
  $("#priceChangeForm").addEventListener("submit", changeProductPriceFromInventory);
  $("#cashMovementForm").addEventListener("submit", addCashMovement);
  $("#businessForm").addEventListener("submit", saveBusinessSettings);
  $("#securityForm").addEventListener("submit", saveSecuritySettings);
  $("#tableForm").addEventListener("submit", addConfigTable);
  $("#userForm").addEventListener("submit", addUser);
  $("#roleAccessRole").addEventListener("change", renderRoleAccessConfig);
  $("#roleAccessForm").addEventListener("submit", saveRoleAccessSettings);
  $("#customerForm").addEventListener("submit", addCustomer);
  $("#reservationForm").addEventListener("submit", addReservation);

  $("#closeTicketBtn").addEventListener("click", closeTicket);
  $("#ticketBackdrop").addEventListener("click", closeTicket);
  $("#printTicketBtn").addEventListener("click", printTicket);
  $("#printDeliveryCopyBtn").addEventListener("click", () => {
    if (selectedTicketOrderId) openTicket(selectedTicketOrderId, "delivery");
  });

  $("#seedBtn").addEventListener("click", async () => {
    if (!requirePermission("config", "Tu rol no permite reemplazar datos.")) return;
    if (!await modalConfirm({
      eyebrow: "Datos demo",
      title: "Reemplazar datos locales",
      message: "Esto reemplaza los datos locales por datos demo.",
      confirmText: "Reemplazar",
      danger: true,
    })) return;
    resetToDemoData();
    showToast("Datos demo cargados. Inicia sesion nuevamente.");
  });
}

bindEvents();
renderLogin();
render();
