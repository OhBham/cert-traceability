'use strict';
/* CertTrace: material cert and lot traceability for a small fab shop.
   Plain JS, no dependencies. Data lives in localStorage, nothing is sent anywhere.
   Pure logic (seed, cert status, alerts, trace chains, report text) is kept
   separate from the DOM code below so it can be tested on its own. */

var STORAGE_KEY = 'certtrace-state-v1';
var MATERIALS = ['Aluminum 5052-H32', 'Aluminum 6061-T6', 'Mild Steel A36', 'Stainless 304', 'Copper C110', 'Brass C260'];
var SUPPLIERS = ['Pierce Aluminum', 'Ryerson', 'OnlineMetals', 'Metal Supermarkets'];
var PO_STATUSES = ['Active', 'Shipped', 'Delivered', 'Cancelled'];
var EXPIRING_SOON_DAYS = 30;
var LOW_STOCK_FRACTION = 0.25;

/* ---------------- Seed data ---------------- */

function seedState() {
  return {
    lots: [
      { id: 'lot-1', lotCode: 'LOT-5052-041', material: 'Aluminum 5052-H32', thickness: 0.125, supplier: 'Pierce Aluminum', mill: 'Kaiser Aluminum', millCert: 'MC-2026-88412', heatNumber: 'H-4471-A', receivedDate: '2026-11-02', qtyReceived: 24, qtyRemaining: 9, certValidThrough: '2027-11-02', notes: 'First 5052 lot for the NorthPeak bracket run.' },
      { id: 'lot-2', lotCode: 'LOT-5052-052', material: 'Aluminum 5052-H32', thickness: 0.063, supplier: 'Pierce Aluminum', mill: 'Kaiser Aluminum', millCert: 'MC-2026-90117', heatNumber: 'H-4490-C', receivedDate: '2026-11-18', qtyReceived: 30, qtyRemaining: 22, certValidThrough: '2027-11-18', notes: '' },
      { id: 'lot-3', lotCode: 'LOT-6061-018', material: 'Aluminum 6061-T6', thickness: 0.25, supplier: 'Ryerson', mill: 'Novelis', millCert: 'MC-2026-87230', heatNumber: 'H-3188-B', receivedDate: '2026-10-27', qtyReceived: 12, qtyRemaining: 3, certValidThrough: '2027-10-27', notes: 'Quarter inch plate for machine plates.' },
      { id: 'lot-4', lotCode: 'LOT-6061-027', material: 'Aluminum 6061-T6', thickness: 0.125, supplier: 'Ryerson', mill: 'Novelis', millCert: 'MC-2026-91544', heatNumber: 'H-3205-D', receivedDate: '2026-12-08', qtyReceived: 16, qtyRemaining: 14, certValidThrough: '2027-12-08', notes: '' },
      { id: 'lot-5', lotCode: 'LOT-CU-009', material: 'Copper C110', thickness: 0.062, supplier: 'OnlineMetals', mill: 'Aurubis', millCert: 'MC-2026-88901', heatNumber: 'H-7712-A', receivedDate: '2026-11-30', qtyReceived: 10, qtyRemaining: 2, certValidThrough: '2027-01-15', notes: 'Copper quotes are good 7 days only. Order per job, do not stock.' },
      { id: 'lot-6', lotCode: 'LOT-SS-014', material: 'Stainless 304', thickness: 0.125, supplier: 'Metal Supermarkets', mill: 'Outokumpu', millCert: 'MC-2026-86045', heatNumber: 'H-5520-F', receivedDate: '2026-10-12', qtyReceived: 8, qtyRemaining: 5, certValidThrough: '2027-10-12', notes: '' },
      { id: 'lot-7', lotCode: 'LOT-MS-021', material: 'Mild Steel A36', thickness: 0.125, supplier: 'Ryerson', mill: 'Nucor', millCert: 'MC-2026-84319', heatNumber: 'H-2209-E', receivedDate: '2026-09-28', qtyReceived: 20, qtyRemaining: 0, certValidThrough: '2026-12-15', notes: 'Fully used. Cert lapsed while the Atlas gusset job was still open.' },
      { id: 'lot-8', lotCode: 'LOT-BR-006', material: 'Brass C260', thickness: 0.062, supplier: 'OnlineMetals', mill: 'Wieland', millCert: 'MC-2026-92310', heatNumber: 'H-6610-B', receivedDate: '2026-12-15', qtyReceived: 6, qtyRemaining: 6, certValidThrough: '2027-12-15', notes: 'Brass for decorative and hardware work.' },
      { id: 'lot-9', lotCode: 'LOT-5052-063', material: 'Aluminum 5052-H32', thickness: 0.125, supplier: 'Pierce Aluminum', mill: 'Kaiser Aluminum', millCert: '', heatNumber: 'H-4512-A', receivedDate: '2026-12-20', qtyReceived: 10, qtyRemaining: 8, certValidThrough: '', notes: 'Mill cert still pending from the supplier. Do not ship parts from this lot until it arrives.' }
    ],
    parts: [
      { id: 'part-1', partCode: 'BRK-AL-500', name: 'Aluminum Mounting Bracket 3x3x0.125"', material: 'Aluminum 5052-H32', thickness: 0.125, lotId: 'lot-1', qty: 42 },
      { id: 'part-2', partCode: 'STR-GND-0518', name: 'C110 Copper Grounding Strap 0.5x0.032x18"', material: 'Copper C110', thickness: 0.062, lotId: 'lot-5', qty: 30 },
      { id: 'part-3', partCode: 'GUS-MS-440', name: 'Steel Gusset Bracket 4x4x0.125"', material: 'Mild Steel A36', thickness: 0.125, lotId: 'lot-7', qty: 14 },
      { id: 'part-4', partCode: 'PLT-MTG-680', name: 'Aluminum Mounting Plate 6x8x0.125"', material: 'Aluminum 6061-T6', thickness: 0.125, lotId: 'lot-4', qty: 25 },
      { id: 'part-5', partCode: 'BUS-CU-112', name: 'C110 Copper Bus Bar 1x0.25x12"', material: 'Copper C110', thickness: 0.062, lotId: 'lot-5', qty: 15 },
      { id: 'part-6', partCode: 'PNL-CON-1218', name: 'Aluminum Console Panel 12x18x0.063"', material: 'Aluminum 5052-H32', thickness: 0.063, lotId: 'lot-2', qty: 9 },
      { id: 'part-7', partCode: 'HSK-CU-4612', name: 'C110 Copper Heat Sink Plate 4x4x0.125"', material: 'Copper C110', thickness: 0.062, lotId: 'lot-5', qty: 6 },
      { id: 'part-8', partCode: 'BRK-SS-300', name: 'Stainless Bracket 3x3x0.125"', material: 'Stainless 304', thickness: 0.125, lotId: 'lot-6', qty: 12 },
      { id: 'part-9', partCode: 'PLT-6061-250', name: 'Aluminum Machine Plate 8x6x0.25"', material: 'Aluminum 6061-T6', thickness: 0.25, lotId: 'lot-3', qty: 8 },
      { id: 'part-10', partCode: 'BRK-AL-510', name: 'Aluminum Mounting Bracket 4x4x0.125"', material: 'Aluminum 5052-H32', thickness: 0.125, lotId: 'lot-9', qty: 10 }
    ],
    pos: [
      { id: 'po-1', poNumber: 'PO-1042', customer: 'NorthPeak Outdoors', partIds: ['part-1', 'part-6', 'part-10'], orderDate: '2026-12-10', dueDate: '2027-01-05', status: 'Active' },
      { id: 'po-2', poNumber: 'PO-1043', customer: 'Copperline Tools', partIds: ['part-2', 'part-5', 'part-7'], orderDate: '2026-12-12', dueDate: '2027-01-08', status: 'Active' },
      { id: 'po-3', poNumber: 'PO-1044', customer: 'Halo Beauty Labs', partIds: ['part-4', 'part-9'], orderDate: '2026-12-15', dueDate: '2027-01-12', status: 'Active' },
      { id: 'po-4', poNumber: 'PO-1045', customer: 'Atlas Kitchen Co.', partIds: ['part-3'], orderDate: '2026-12-18', dueDate: '2027-01-15', status: 'Active' },
      { id: 'po-5', poNumber: 'PO-1041', customer: 'NorthPeak Outdoors', partIds: ['part-8'], orderDate: '2026-12-01', dueDate: '2026-12-20', status: 'Delivered' }
    ]
  };
}

/* ---------------- Helpers ---------------- */

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
}

function isValidDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T00:00:00Z').getTime());
}

function nextId(state, prefix) {
  var n = 1;
  var ids = {};
  state.lots.concat(state.parts, state.pos).forEach(function (x) { ids[x.id] = true; });
  while (ids[prefix + '-' + n]) n++;
  return prefix + '-' + n;
}

/* ---------------- Cert status and alerts ---------------- */

function deriveCertStatus(lot, today) {
  if (!lot.millCert) return 'Missing';
  if (!lot.certValidThrough) return 'Valid';
  if (lot.certValidThrough < today) return 'Expired';
  if (daysBetween(today, lot.certValidThrough) <= EXPIRING_SOON_DAYS) return 'Expiring soon';
  return 'Valid';
}

function activePartIds(state) {
  var ids = {};
  state.pos.forEach(function (po) {
    if (po.status === 'Active') po.partIds.forEach(function (id) { ids[id] = true; });
  });
  return ids;
}

function computeAlerts(state, today) {
  var alerts = [];
  var active = activePartIds(state);
  state.lots.forEach(function (lot) {
    var parts = state.parts.filter(function (p) { return p.lotId === lot.id; });
    var activeParts = parts.filter(function (p) { return active[p.id]; });
    var status = deriveCertStatus(lot, today);
    if (status === 'Missing' && activeParts.length > 0) {
      alerts.push({ severity: 'high', lotId: lot.id, text: 'Cert missing: lot ' + lot.lotCode + ' (' + lot.material + ') has no mill cert number recorded and ' + activeParts.length + ' part(s) from it are on active POs.' });
    }
    if (status === 'Expired' && activeParts.length > 0) {
      alerts.push({ severity: 'high', lotId: lot.id, text: 'Cert expired: lot ' + lot.lotCode + ' mill cert ' + lot.millCert + ' expired ' + lot.certValidThrough + ' and ' + activeParts.length + ' part(s) from it are on active POs.' });
    }
    if (status === 'Expiring soon' && activeParts.length > 0) {
      alerts.push({ severity: 'medium', lotId: lot.id, text: 'Cert expiring soon: lot ' + lot.lotCode + ' mill cert ' + lot.millCert + ' is valid through ' + lot.certValidThrough + ' (' + daysBetween(today, lot.certValidThrough) + ' days) and feeds active POs.' });
    }
    if (lot.qtyRemaining === 0 && activeParts.length > 0) {
      alerts.push({ severity: 'high', lotId: lot.id, text: 'Lot exhausted: lot ' + lot.lotCode + ' has no sheets left but ' + activeParts.length + ' part(s) from it are on active POs.' });
    } else if (lot.qtyReceived > 0 && lot.qtyRemaining / lot.qtyReceived <= LOW_STOCK_FRACTION && activeParts.length > 0) {
      alerts.push({ severity: 'medium', lotId: lot.id, text: 'Lot running low: lot ' + lot.lotCode + ' has ' + lot.qtyRemaining + ' of ' + lot.qtyReceived + ' sheets left and feeds active POs.' });
    }
  });
  alerts.sort(function (a, b) {
    if (a.severity !== b.severity) return a.severity === 'high' ? -1 : 1;
    return a.text < b.text ? -1 : (a.text > b.text ? 1 : 0);
  });
  return alerts;
}

/* ---------------- Trace chains and report ---------------- */

function buildTraceForPart(state, partId) {
  var part = null;
  var i;
  for (i = 0; i < state.parts.length; i++) if (state.parts[i].id === partId) part = state.parts[i];
  if (!part) return null;
  var lot = null;
  for (i = 0; i < state.lots.length; i++) if (state.lots[i].id === part.lotId) lot = state.lots[i];
  return { kind: 'part', part: part, lot: lot };
}

function buildTraceForPo(state, poId) {
  var po = null;
  var i;
  for (i = 0; i < state.pos.length; i++) if (state.pos[i].id === poId) po = state.pos[i];
  if (!po) return null;
  var items = [];
  po.partIds.forEach(function (partId) {
    var part = null;
    var j;
    for (j = 0; j < state.parts.length; j++) if (state.parts[j].id === partId) part = state.parts[j];
    if (!part) return;
    var lot = null;
    for (j = 0; j < state.lots.length; j++) if (state.lots[j].id === part.lotId) lot = state.lots[j];
    items.push({ part: part, lot: lot });
  });
  return { kind: 'po', po: po, items: items };
}

function lotReportLines(lot) {
  if (!lot) return ['  Lot: not recorded'];
  var lines = [];
  lines.push('  Lot: ' + lot.lotCode + ' - ' + lot.material + ', ' + lot.thickness + ' in');
  lines.push('  Supplier: ' + lot.supplier);
  lines.push('  Mill: ' + lot.mill);
  lines.push('  Mill cert: ' + (lot.millCert || 'not recorded'));
  lines.push('  Heat number: ' + (lot.heatNumber || 'not recorded'));
  lines.push('  Received: ' + lot.receivedDate);
  if (lot.millCert) lines.push('  Cert valid through: ' + (lot.certValidThrough || 'no expiry recorded'));
  return lines;
}

function traceReportText(chain, today) {
  var lines = [];
  lines.push('CERT TRACE REPORT');
  lines.push('Generated: ' + today);
  lines.push('');
  if (chain.kind === 'part') {
    lines.push('Part: ' + chain.part.partCode + ' - ' + chain.part.name);
    lines.push('  Material: ' + chain.part.material + ', ' + chain.part.thickness + ' in');
    lines.push('  Quantity: ' + chain.part.qty);
    lines = lines.concat(lotReportLines(chain.lot));
  } else {
    lines.push('Purchase order: ' + chain.po.poNumber + ' - ' + chain.po.customer);
    lines.push('Ordered: ' + chain.po.orderDate + '  Due: ' + chain.po.dueDate + '  Status: ' + chain.po.status);
    chain.items.forEach(function (item, i) {
      lines.push('');
      lines.push('Part ' + (i + 1) + ': ' + item.part.partCode + ' - ' + item.part.name);
      lines.push('  Material: ' + item.part.material + ', ' + item.part.thickness + ' in');
      lines.push('  Quantity: ' + item.part.qty);
      lines = lines.concat(lotReportLines(item.lot));
    });
  }
  lines.push('');
  lines.push('End of report. Sample data for demonstration only.');
  return lines.join('\n');
}

/* ---------------- Validation and guarded deletes ---------------- */

function validateLot(data, state, excludeId) {
  if (!data.lotCode) return 'Lot code is required.';
  var dup = state.lots.some(function (l) { return l.lotCode === data.lotCode && l.id !== excludeId; });
  if (dup) return 'Lot code ' + data.lotCode + ' already exists.';
  if (MATERIALS.indexOf(data.material) < 0) return 'Pick a material from the list.';
  if (!(data.thickness > 0)) return 'Thickness must be greater than zero.';
  if (!isValidDate(data.receivedDate)) return 'Received date must be a valid date.';
  if (!Number.isInteger(data.qtyReceived) || data.qtyReceived < 0) return 'Sheets received must be a whole number of zero or more.';
  if (!Number.isInteger(data.qtyRemaining) || data.qtyRemaining < 0) return 'Sheets remaining must be a whole number of zero or more.';
  if (data.qtyRemaining > data.qtyReceived) return 'Sheets remaining cannot be more than sheets received.';
  if (data.millCert && !isValidDate(data.certValidThrough)) return 'Cert valid through must be a valid date when a mill cert is recorded.';
  return null;
}

function validatePart(data, state, excludeId) {
  if (!data.partCode) return 'Part code is required.';
  var dup = state.parts.some(function (p) { return p.partCode === data.partCode && p.id !== excludeId; });
  if (dup) return 'Part code ' + data.partCode + ' already exists.';
  if (!data.name) return 'Part name is required.';
  if (MATERIALS.indexOf(data.material) < 0) return 'Pick a material from the list.';
  if (!(data.thickness > 0)) return 'Thickness must be greater than zero.';
  var lot = null;
  state.lots.forEach(function (l) { if (l.id === data.lotId) lot = l; });
  if (!lot) return 'Pick the lot this part was cut from.';
  if (lot.material !== data.material) return 'Part material must match the lot material (' + lot.material + ').';
  if (lot.thickness !== data.thickness) return 'Part thickness must match the lot thickness (' + lot.thickness + ' in).';
  if (!Number.isInteger(data.qty) || data.qty < 0) return 'Quantity must be a whole number of zero or more.';
  return null;
}

function validatePo(data, state, excludeId) {
  if (!data.poNumber) return 'PO number is required.';
  var dup = state.pos.some(function (p) { return p.poNumber === data.poNumber && p.id !== excludeId; });
  if (dup) return 'PO number ' + data.poNumber + ' already exists.';
  if (!data.customer) return 'Customer is required.';
  if (!isValidDate(data.orderDate)) return 'Order date must be a valid date.';
  if (!isValidDate(data.dueDate)) return 'Due date must be a valid date.';
  if (PO_STATUSES.indexOf(data.status) < 0) return 'Pick a PO status from the list.';
  if (!data.partIds || data.partIds.length === 0) return 'Pick at least one part for this PO.';
  var bad = data.partIds.some(function (id) { return !state.parts.some(function (p) { return p.id === id; }); });
  if (bad) return 'One of the picked parts does not exist.';
  return null;
}

/* Returns an error string when the lot cannot be deleted, otherwise null and removes it. */
function deleteLot(state, lotId) {
  var usedBy = state.parts.filter(function (p) { return p.lotId === lotId; });
  if (usedBy.length > 0) {
    return 'Cannot delete this lot: ' + usedBy.map(function (p) { return p.partCode; }).join(', ') + ' was cut from it. Move or delete those parts first.';
  }
  state.lots = state.lots.filter(function (l) { return l.id !== lotId; });
  return null;
}

/* Removes the part and drops it from every PO that lists it. */
function deletePart(state, partId) {
  state.parts = state.parts.filter(function (p) { return p.id !== partId; });
  state.pos.forEach(function (po) {
    po.partIds = po.partIds.filter(function (id) { return id !== partId; });
  });
}

function deletePo(state, poId) {
  state.pos = state.pos.filter(function (p) { return p.id !== poId; });
}

/* ---------------- Persistence ---------------- */

function normalizeState(raw) {
  var s = { lots: [], parts: [], pos: [] };
  if (!raw || typeof raw !== 'object') return s;
  if (Array.isArray(raw.lots)) s.lots = raw.lots.filter(function (l) { return l && l.id && l.lotCode; });
  if (Array.isArray(raw.parts)) s.parts = raw.parts.filter(function (p) { return p && p.id && p.partCode; });
  if (Array.isArray(raw.pos)) s.pos = raw.pos.filter(function (p) { return p && p.id && p.poNumber; });
  var lotIds = {};
  s.lots.forEach(function (l) { lotIds[l.id] = true; });
  s.parts = s.parts.filter(function (p) { return lotIds[p.lotId]; });
  var partIds = {};
  s.parts.forEach(function (p) { partIds[p.id] = true; });
  s.pos.forEach(function (po) {
    po.partIds = (po.partIds || []).filter(function (id) { return partIds[id]; });
  });
  return s;
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    var parsed = JSON.parse(raw);
    var s = normalizeState(parsed);
    if (s.lots.length === 0 && s.parts.length === 0 && s.pos.length === 0) return seedState();
    return s;
  } catch (e) {
    return seedState();
  }
}

function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or unavailable */ }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    seedState: seedState,
    deriveCertStatus: deriveCertStatus,
    computeAlerts: computeAlerts,
    buildTraceForPart: buildTraceForPart,
    buildTraceForPo: buildTraceForPo,
    traceReportText: traceReportText,
    validateLot: validateLot,
    validatePart: validatePart,
    validatePo: validatePo,
    deleteLot: deleteLot,
    deletePart: deletePart,
    deletePo: deletePo,
    normalizeState: normalizeState,
    MATERIALS: MATERIALS,
    SUPPLIERS: SUPPLIERS,
    PO_STATUSES: PO_STATUSES
  };
}

/* ---------------- DOM ---------------- */

var state = loadState();
var currentTrace = null; /* { chain, text } */

function $(id) { return document.getElementById(id); }
function statusPill(status) {
  if (status === 'Valid') return '<span class="pill ok">Valid</span>';
  if (status === 'Expiring soon') return '<span class="pill low">Expiring soon</span>';
  if (status === 'Expired') return '<span class="pill out">Expired</span>';
  return '<span class="pill out">Missing</span>';
}
function poStatusPill(status) {
  if (status === 'Active') return '<span class="pill ok">Active</span>';
  if (status === 'Shipped') return '<span class="pill low">Shipped</span>';
  if (status === 'Delivered') return '<span class="pill ok">Delivered</span>';
  return '<span class="pill out">Cancelled</span>';
}
function lotById(id) {
  var found = null;
  state.lots.forEach(function (l) { if (l.id === id) found = l; });
  return found;
}
function partById(id) {
  var found = null;
  state.parts.forEach(function (p) { if (p.id === id) found = p; });
  return found;
}

function showView(name) {
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.dataset.view === name);
  });
  document.querySelectorAll('.view').forEach(function (v) {
    v.classList.toggle('active', v.id === 'view-' + name);
  });
  var titles = { dashboard: 'Dashboard', lots: 'Lot Register', parts: 'Parts', pos: 'Purchase Orders', trace: 'Trace' };
  $('viewTitle').textContent = titles[name] || 'Dashboard';
}

/* ---------------- Dashboard ---------------- */

function renderDashboard() {
  var today = todayStr();
  var alerts = computeAlerts(state, today);
  var valid = 0, expiring = 0;
  state.lots.forEach(function (lot) {
    var s = deriveCertStatus(lot, today);
    if (s === 'Valid') valid++;
    else if (s === 'Expiring soon' || s === 'Expired') expiring++;
  });
  var activePos = state.pos.filter(function (po) { return po.status === 'Active'; }).length;
  $('statLots').textContent = state.lots.length;
  $('statValid').textContent = valid;
  $('statExpiring').textContent = expiring;
  $('statAlerts').textContent = alerts.length;
  $('alertBadge').textContent = alerts.length > 0 ? alerts.length : '';

  var list = $('alertList');
  if (alerts.length === 0) {
    list.innerHTML = '<li>No open alerts. Every lot tied to an active job has a valid cert and stock on hand.</li>';
  } else {
    list.innerHTML = alerts.map(function (a) {
      var cls = a.severity === 'high' ? 'out' : 'low';
      return '<li><span class="sev ' + cls + '">' + (a.severity === 'high' ? 'Urgent' : 'Watch') + ':</span> ' + esc(a.text) + '</li>';
    }).join('');
  }

  var bad = state.lots.filter(function (lot) { return deriveCertStatus(lot, today) !== 'Valid'; });
  var tbody = document.querySelector('#certAttentionTable tbody');
  $('certAttentionEmpty').hidden = bad.length > 0;
  tbody.innerHTML = bad.map(function (lot) {
    return '<tr><td>' + esc(lot.lotCode) + '</td><td>' + esc(lot.millCert || 'not recorded') + '</td><td>' + esc(lot.certValidThrough || 'n/a') + '</td><td>' + statusPill(deriveCertStatus(lot, today)) + '</td></tr>';
  }).join('');

  var byMaterial = {};
  state.lots.forEach(function (lot) {
    byMaterial[lot.material] = (byMaterial[lot.material] || 0) + 1;
  });
  var max = 0;
  Object.keys(byMaterial).forEach(function (k) { if (byMaterial[k] > max) max = byMaterial[k]; });
  $('materialBars').innerHTML = MATERIALS.map(function (m) {
    var n = byMaterial[m] || 0;
    var pct = max > 0 ? Math.round((n / max) * 100) : 0;
    return '<div class="bar-row"><span class="bar-label">' + esc(m) + '</span><span class="bar-track"><span class="bar-fill" style="display:block;width:' + pct + '%"></span></span><span class="bar-num">' + n + '</span></div>';
  }).join('');

  var partsWithLots = state.parts.filter(function (p) { return lotById(p.lotId); }).length;
  var active = activePartIds(state);
  var tracedActive = state.parts.filter(function (p) { return active[p.id] && lotById(p.lotId); }).length;
  var activeCount = Object.keys(active).length;
  $('coverageBox').innerHTML =
    '<dt>Parts linked to a lot</dt><dd>' + partsWithLots + ' of ' + state.parts.length + '</dd>' +
    '<dt>Parts on active POs with a traceable lot</dt><dd>' + tracedActive + ' of ' + activeCount + '<span class="sub">Every part on an active PO should trace back to a mill cert.</span></dd>' +
    '<dt>Active purchase orders</dt><dd>' + activePos + '</dd>';
}

/* ---------------- Lot register ---------------- */

function renderLots() {
  var q = ($('lotSearch').value || '').toLowerCase();
  var mat = $('lotMaterialFilter').value;
  var statusFilter = $('lotStatusFilter').value;
  var today = todayStr();
  var rows = state.lots.filter(function (lot) {
    if (mat !== 'all' && lot.material !== mat) return false;
    if (statusFilter !== 'all' && deriveCertStatus(lot, today) !== statusFilter) return false;
    if (q) {
      var hay = (lot.lotCode + ' ' + lot.millCert + ' ' + lot.heatNumber + ' ' + lot.supplier + ' ' + lot.mill).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  $('lotsBody').innerHTML = rows.map(function (lot) {
    var status = deriveCertStatus(lot, today);
    var rowCls = status === 'Expired' || status === 'Missing' ? 'out' : (status === 'Expiring soon' ? 'low' : '');
    return '<tr class="clickable ' + rowCls + '" data-lot="' + esc(lot.id) + '">' +
      '<td>' + esc(lot.lotCode) + '</td>' +
      '<td>' + esc(lot.material) + '</td>' +
      '<td class="num">' + lot.thickness + ' in</td>' +
      '<td>' + esc(lot.supplier) + '</td>' +
      '<td>' + esc(lot.mill) + '</td>' +
      '<td>' + esc(lot.millCert || 'not recorded') + '</td>' +
      '<td>' + esc(lot.heatNumber || 'n/a') + '</td>' +
      '<td>' + esc(lot.receivedDate) + '</td>' +
      '<td class="num">' + lot.qtyRemaining + ' / ' + lot.qtyReceived + '</td>' +
      '<td>' + statusPill(status) + '</td>' +
      '<td><button type="button" class="small" data-edit-lot="' + esc(lot.id) + '">Edit</button> ' +
      '<button type="button" class="small danger" data-del-lot="' + esc(lot.id) + '">Delete</button></td>' +
      '</tr>';
  }).join('');
}

/* ---------------- Parts ---------------- */

function renderParts() {
  var q = ($('partSearch').value || '').toLowerCase();
  var mat = $('partMaterialFilter').value;
  var rows = state.parts.filter(function (part) {
    if (mat !== 'all' && part.material !== mat) return false;
    if (q) {
      var hay = (part.partCode + ' ' + part.name).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  $('partsBody').innerHTML = rows.map(function (part) {
    var lot = lotById(part.lotId);
    return '<tr class="clickable" data-part="' + esc(part.id) + '">' +
      '<td>' + esc(part.partCode) + '</td>' +
      '<td>' + esc(part.name) + '</td>' +
      '<td>' + esc(part.material) + '</td>' +
      '<td class="num">' + part.thickness + ' in</td>' +
      '<td>' + (lot ? esc(lot.lotCode) : 'not recorded') + '</td>' +
      '<td>' + (lot ? esc(lot.millCert || 'not recorded') : 'n/a') + '</td>' +
      '<td class="num">' + part.qty + '</td>' +
      '<td><button type="button" class="small" data-edit-part="' + esc(part.id) + '">Edit</button> ' +
      '<button type="button" class="small danger" data-del-part="' + esc(part.id) + '">Delete</button></td>' +
      '</tr>';
  }).join('');
}

/* ---------------- Purchase orders ---------------- */

function renderPos() {
  var statusFilter = $('poStatusFilter').value;
  var rows = state.pos.filter(function (po) {
    return statusFilter === 'all' || po.status === statusFilter;
  });
  $('posBody').innerHTML = rows.map(function (po) {
    var partNames = po.partIds.map(function (id) {
      var p = partById(id);
      return p ? p.partCode : null;
    }).filter(Boolean).join(', ');
    return '<tr class="clickable" data-po="' + esc(po.id) + '">' +
      '<td>' + esc(po.poNumber) + '</td>' +
      '<td>' + esc(po.customer) + '</td>' +
      '<td>' + esc(partNames || 'no parts') + '</td>' +
      '<td>' + esc(po.orderDate) + '</td>' +
      '<td>' + esc(po.dueDate) + '</td>' +
      '<td>' + poStatusPill(po.status) + '</td>' +
      '<td><button type="button" class="small" data-edit-po="' + esc(po.id) + '">Edit</button> ' +
      '<button type="button" class="small danger" data-del-po="' + esc(po.id) + '">Delete</button></td>' +
      '</tr>';
  }).join('');
}

/* ---------------- Trace view ---------------- */

function renderTraceSelectors() {
  var partSel = $('tracePart');
  var poSel = $('tracePo');
  partSel.innerHTML = '<option value="">Pick a part</option>' + state.parts.map(function (p) {
    return '<option value="' + esc(p.id) + '">' + esc(p.partCode) + ' - ' + esc(p.name) + '</option>';
  }).join('');
  poSel.innerHTML = '<option value="">Pick a PO</option>' + state.pos.map(function (po) {
    return '<option value="' + esc(po.id) + '">' + esc(po.poNumber) + ' - ' + esc(po.customer) + ' (' + esc(po.status) + ')</option>';
  }).join('');
}

function chainStepHtml(kind, main, details, certClass) {
  var cls = 'chain-step' + (certClass ? ' ' + certClass : '');
  return '<div class="' + cls + '"><div class="step-kind">' + esc(kind) + '</div><div class="step-main">' + esc(main) + '</div>' + details + '</div>';
}

function lotStepHtml(lot, today) {
  if (!lot) return chainStepHtml('Lot', 'Not recorded', '<p class="step-detail">No lot is linked to this part.</p>');
  var status = deriveCertStatus(lot, today);
  var certClass = status === 'Valid' ? 'cert' : (status === 'Expiring soon' ? 'cert warn' : 'cert bad');
  var details = '<p class="step-detail"><span>Material:</span> ' + esc(lot.material) + ', ' + lot.thickness + ' in</p>' +
    '<p class="step-detail"><span>Supplier:</span> ' + esc(lot.supplier) + '</p>' +
    '<p class="step-detail"><span>Received:</span> ' + esc(lot.receivedDate) + '</p>' +
    '<p class="step-detail"><span>On hand:</span> ' + lot.qtyRemaining + ' of ' + lot.qtyReceived + ' sheets</p>';
  var certDetails = '<p class="step-detail"><span>Mill:</span> ' + esc(lot.mill) + '</p>' +
    '<p class="step-detail"><span>Mill cert:</span> ' + esc(lot.millCert || 'not recorded') + '</p>' +
    '<p class="step-detail"><span>Heat no.:</span> ' + esc(lot.heatNumber || 'n/a') + '</p>' +
    '<p class="step-detail"><span>Valid through:</span> ' + esc(lot.certValidThrough || 'n/a') + '</p>' +
    '<p class="step-detail"><span>Status:</span> ' + esc(status) + '</p>';
  return chainStepHtml('Lot', lot.lotCode, details, '') +
    '<div class="chain-arrow" aria-hidden="true">&#8594;</div>' +
    chainStepHtml('Mill cert', lot.millCert || 'No cert', certDetails, certClass);
}

function showTrace(chain) {
  var today = todayStr();
  var html = '';
  if (chain.kind === 'part') {
    $('traceTitle').textContent = 'Trace: ' + chain.part.partCode + ' - ' + chain.part.name;
    html = '<div class="chain-group"><div class="chain">' +
      chainStepHtml('Part', chain.part.partCode, '<p class="step-detail">' + esc(chain.part.name) + '</p><p class="step-detail"><span>Material:</span> ' + esc(chain.part.material) + ', ' + chain.part.thickness + ' in</p><p class="step-detail"><span>Qty:</span> ' + chain.part.qty + '</p>', '') +
      '<div class="chain-arrow" aria-hidden="true">&#8594;</div>' +
      lotStepHtml(chain.lot, today) +
      '</div></div>';
  } else {
    $('traceTitle').textContent = 'Trace: ' + chain.po.poNumber + ' - ' + chain.po.customer;
    html = '<p class="chain-note">PO ' + esc(chain.po.poNumber) + ' (' + esc(chain.po.status) + '), ordered ' + esc(chain.po.orderDate) + ', due ' + esc(chain.po.dueDate) + '. Each part below traces to its own lot and mill cert.</p>';
    html += chain.items.map(function (item) {
      return '<div class="chain-group"><h3>' + esc(item.part.partCode) + ' - ' + esc(item.part.name) + '</h3><div class="chain">' +
        chainStepHtml('Part', item.part.partCode, '<p class="step-detail"><span>Material:</span> ' + esc(item.part.material) + ', ' + item.part.thickness + ' in</p><p class="step-detail"><span>Qty:</span> ' + item.part.qty + '</p>', '') +
        '<div class="chain-arrow" aria-hidden="true">&#8594;</div>' +
        lotStepHtml(item.lot, today) +
        '</div></div>';
    }).join('');
    if (chain.items.length === 0) html += '<p class="chain-note">This PO has no parts on it.</p>';
  }
  $('traceChain').innerHTML = html;
  $('traceCard').hidden = false;
  currentTrace = { chain: chain, text: traceReportText(chain, today) };
  $('traceReport').textContent = currentTrace.text;
  $('copyReportBtn').disabled = false;
  $('downloadReportBtn').disabled = false;
}

function renderAll() {
  renderDashboard();
  renderLots();
  renderParts();
  renderPos();
  renderTraceSelectors();
}

/* ---------------- Modal ---------------- */

function openModal(title, bodyHtml) {
  $('modalBox').innerHTML = '<h2>' + esc(title) + '</h2>' + bodyHtml;
  $('modalBackdrop').classList.remove('hidden');
}
function closeModal() {
  $('modalBackdrop').classList.add('hidden');
  $('modalBox').innerHTML = '';
}
function materialOptions(selected) {
  return MATERIALS.map(function (m) {
    return '<option value="' + esc(m) + '"' + (m === selected ? ' selected' : '') + '>' + esc(m) + '</option>';
  }).join('');
}
function supplierOptions(selected) {
  var opts = SUPPLIERS.map(function (s) {
    return '<option value="' + esc(s) + '"' + (s === selected ? ' selected' : '') + '>' + esc(s) + '</option>';
  }).join('');
  if (selected && SUPPLIERS.indexOf(selected) < 0) {
    opts = '<option value="' + esc(selected) + '" selected>' + esc(selected) + '</option>' + opts;
  }
  return opts;
}

function lotFormHtml(lot) {
  var l = lot || { lotCode: '', material: MATERIALS[0], thickness: 0.125, supplier: SUPPLIERS[0], mill: '', millCert: '', heatNumber: '', receivedDate: todayStr(), qtyReceived: 0, qtyRemaining: 0, certValidThrough: '', notes: '' };
  return '<form id="lotForm"><div class="form-grid">' +
    '<div class="field"><label>Lot code *<input type="text" name="lotCode" required maxlength="40" value="' + esc(l.lotCode) + '" placeholder="e.g. LOT-5052-064"></label></div>' +
    '<div class="field"><label>Material *<select name="material">' + materialOptions(l.material) + '</select></label></div>' +
    '<div class="field"><label>Thickness (in) *<input type="number" name="thickness" required min="0.001" step="0.001" value="' + l.thickness + '"></label></div>' +
    '<div class="field"><label>Supplier *<select name="supplier">' + supplierOptions(l.supplier) + '</select></label></div>' +
    '<div class="field"><label>Mill<input type="text" name="mill" maxlength="60" value="' + esc(l.mill) + '" placeholder="e.g. Kaiser Aluminum"></label></div>' +
    '<div class="field"><label>Mill cert number<input type="text" name="millCert" maxlength="40" value="' + esc(l.millCert) + '" placeholder="e.g. MC-2026-88412"></label></div>' +
    '<div class="field"><label>Heat number<input type="text" name="heatNumber" maxlength="40" value="' + esc(l.heatNumber) + '" placeholder="e.g. H-4471-A"></label></div>' +
    '<div class="field"><label>Cert valid through<input type="date" name="certValidThrough" value="' + esc(l.certValidThrough) + '"></label></div>' +
    '<div class="field"><label>Received date *<input type="date" name="receivedDate" required value="' + esc(l.receivedDate) + '"></label></div>' +
    '<div class="field"><label>Sheets received *<input type="number" name="qtyReceived" required min="0" step="1" value="' + l.qtyReceived + '"></label></div>' +
    '<div class="field"><label>Sheets remaining *<input type="number" name="qtyRemaining" required min="0" step="1" value="' + l.qtyRemaining + '"></label></div>' +
    '<div class="field full"><label>Notes<textarea name="notes" maxlength="300" placeholder="Anything worth remembering about this lot.">' + esc(l.notes) + '</textarea></label></div>' +
    '</div><p class="form-error" id="formError"></p>' +
    '<div class="modal-actions"><button type="button" id="modalCancel">Cancel</button><button type="submit" class="primary">Save lot</button></div></form>';
}

function openLotForm(lot) {
  openModal(lot ? 'Edit lot ' + lot.lotCode : 'Add lot', lotFormHtml(lot));
  $('modalCancel').addEventListener('click', closeModal);
  $('lotForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var data = {
      lotCode: f.lotCode.value.trim(),
      material: f.material.value,
      thickness: parseFloat(f.thickness.value),
      supplier: f.supplier.value,
      mill: f.mill.value.trim(),
      millCert: f.millCert.value.trim(),
      heatNumber: f.heatNumber.value.trim(),
      receivedDate: f.receivedDate.value,
      qtyReceived: parseInt(f.qtyReceived.value, 10),
      qtyRemaining: parseInt(f.qtyRemaining.value, 10),
      certValidThrough: f.certValidThrough.value,
      notes: f.notes.value.trim()
    };
    var err = validateLot(data, state, lot ? lot.id : null);
    if (err) { $('formError').textContent = err; return; }
    if (lot) {
      Object.keys(data).forEach(function (k) { lot[k] = data[k]; });
    } else {
      data.id = nextId(state, 'lot');
      state.lots.push(data);
    }
    saveState(state);
    closeModal();
    renderAll();
  });
}

function partFormHtml(part) {
  var p = part || { partCode: '', name: '', material: MATERIALS[0], thickness: 0.125, lotId: state.lots.length ? state.lots[0].id : '', qty: 0 };
  var lotOptions = state.lots.map(function (l) {
    return '<option value="' + esc(l.id) + '"' + (l.id === p.lotId ? ' selected' : '') + '>' + esc(l.lotCode) + ' - ' + esc(l.material) + ', ' + l.thickness + ' in</option>';
  }).join('');
  return '<form id="partForm"><div class="form-grid">' +
    '<div class="field"><label>Part code *<input type="text" name="partCode" required maxlength="40" value="' + esc(p.partCode) + '" placeholder="e.g. BRK-AL-520"></label></div>' +
    '<div class="field"><label>Part name *<input type="text" name="name" required maxlength="80" value="' + esc(p.name) + '" placeholder="e.g. Aluminum Mounting Bracket"></label></div>' +
    '<div class="field"><label>Material *<select name="material">' + materialOptions(p.material) + '</select></label></div>' +
    '<div class="field"><label>Thickness (in) *<input type="number" name="thickness" required min="0.001" step="0.001" value="' + p.thickness + '"></label></div>' +
    '<div class="field full"><label>Cut from lot *<select name="lotId">' + lotOptions + '</select></label></div>' +
    '<div class="field"><label>Quantity *<input type="number" name="qty" required min="0" step="1" value="' + p.qty + '"></label></div>' +
    '</div><p class="form-error" id="formError"></p>' +
    '<div class="modal-actions"><button type="button" id="modalCancel">Cancel</button><button type="submit" class="primary">Save part</button></div></form>';
}

function openPartForm(part) {
  if (state.lots.length === 0) {
    openModal('Add a lot first', '<p>Parts are cut from lots, so add a lot before adding a part.</p><div class="modal-actions"><button type="button" id="modalCancel" class="primary">OK</button></div>');
    $('modalCancel').addEventListener('click', closeModal);
    return;
  }
  openModal(part ? 'Edit part ' + part.partCode : 'Add part', partFormHtml(part));
  $('modalCancel').addEventListener('click', closeModal);
  $('partForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var data = {
      partCode: f.partCode.value.trim(),
      name: f.name.value.trim(),
      material: f.material.value,
      thickness: parseFloat(f.thickness.value),
      lotId: f.lotId.value,
      qty: parseInt(f.qty.value, 10)
    };
    var err = validatePart(data, state, part ? part.id : null);
    if (err) { $('formError').textContent = err; return; }
    if (part) {
      Object.keys(data).forEach(function (k) { part[k] = data[k]; });
    } else {
      data.id = nextId(state, 'part');
      state.parts.push(data);
    }
    saveState(state);
    closeModal();
    renderAll();
  });
}

function poFormHtml(po) {
  var p = po || { poNumber: '', customer: '', partIds: [], orderDate: todayStr(), dueDate: todayStr(), status: 'Active' };
  var checks = state.parts.map(function (part) {
    var checked = p.partIds.indexOf(part.id) >= 0 ? ' checked' : '';
    return '<label><input type="checkbox" name="partIds" value="' + esc(part.id) + '"' + checked + '> ' + esc(part.partCode) + ' - ' + esc(part.name) + '</label>';
  }).join('');
  var statusOptions = PO_STATUSES.map(function (s) {
    return '<option value="' + esc(s) + '"' + (s === p.status ? ' selected' : '') + '>' + esc(s) + '</option>';
  }).join('');
  return '<form id="poForm"><div class="form-grid">' +
    '<div class="field"><label>PO number *<input type="text" name="poNumber" required maxlength="40" value="' + esc(p.poNumber) + '" placeholder="e.g. PO-1046"></label></div>' +
    '<div class="field"><label>Customer *<input type="text" name="customer" required maxlength="80" value="' + esc(p.customer) + '" placeholder="e.g. NorthPeak Outdoors"></label></div>' +
    '<div class="field"><label>Order date *<input type="date" name="orderDate" required value="' + esc(p.orderDate) + '"></label></div>' +
    '<div class="field"><label>Due date *<input type="date" name="dueDate" required value="' + esc(p.dueDate) + '"></label></div>' +
    '<div class="field"><label>Status *<select name="status">' + statusOptions + '</select></label></div>' +
    '<div class="field full"><label>Parts on this PO *</label><div class="check-list">' + (checks || 'No parts yet. Add a part first.') + '</div></div>' +
    '</div><p class="form-error" id="formError"></p>' +
    '<div class="modal-actions"><button type="button" id="modalCancel">Cancel</button><button type="submit" class="primary">Save PO</button></div></form>';
}

function openPoForm(po) {
  openModal(po ? 'Edit PO ' + po.poNumber : 'Add PO', poFormHtml(po));
  $('modalCancel').addEventListener('click', closeModal);
  $('poForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var partIds = [];
    f.querySelectorAll('input[name="partIds"]:checked').forEach(function (cb) { partIds.push(cb.value); });
    var data = {
      poNumber: f.poNumber.value.trim(),
      customer: f.customer.value.trim(),
      partIds: partIds,
      orderDate: f.orderDate.value,
      dueDate: f.dueDate.value,
      status: f.status.value
    };
    var err = validatePo(data, state, po ? po.id : null);
    if (err) { $('formError').textContent = err; return; }
    if (po) {
      Object.keys(data).forEach(function (k) { po[k] = data[k]; });
    } else {
      data.id = nextId(state, 'po');
      state.pos.push(data);
    }
    saveState(state);
    closeModal();
    renderAll();
  });
}

function openLotDetail(lot) {
  var today = todayStr();
  var parts = state.parts.filter(function (p) { return p.lotId === lot.id; });
  var partRows = parts.length === 0
    ? '<p class="hint">No parts cut from this lot yet.</p>'
    : '<table class="table"><thead><tr><th>Part</th><th>Name</th><th class="num">Qty</th><th>On POs</th></tr></thead><tbody>' +
      parts.map(function (p) {
        var pos = state.pos.filter(function (po) { return po.partIds.indexOf(p.id) >= 0; }).map(function (po) { return po.poNumber + ' (' + po.status + ')'; }).join(', ');
        return '<tr><td>' + esc(p.partCode) + '</td><td>' + esc(p.name) + '</td><td class="num">' + p.qty + '</td><td>' + esc(pos || 'none') + '</td></tr>';
      }).join('') + '</tbody></table>';
  openModal('Lot ' + lot.lotCode,
    '<dl class="kv">' +
    '<dt>Material</dt><dd>' + esc(lot.material) + ', ' + lot.thickness + ' in</dd>' +
    '<dt>Supplier / Mill</dt><dd>' + esc(lot.supplier) + ' / ' + esc(lot.mill) + '</dd>' +
    '<dt>Mill cert</dt><dd>' + esc(lot.millCert || 'not recorded') + '<span class="sub">Heat ' + esc(lot.heatNumber || 'n/a') + ', valid through ' + esc(lot.certValidThrough || 'n/a') + '</span></dd>' +
    '<dt>Cert status</dt><dd>' + esc(deriveCertStatus(lot, today)) + '</dd>' +
    '<dt>Stock</dt><dd>' + lot.qtyRemaining + ' of ' + lot.qtyReceived + ' sheets remaining<span class="sub">Received ' + esc(lot.receivedDate) + '</span></dd>' +
    (lot.notes ? '<dt>Notes</dt><dd>' + esc(lot.notes) + '</dd>' : '') +
    '</dl><h2 style="margin-top:18px">Parts cut from this lot</h2>' + partRows +
    '<div class="modal-actions"><button type="button" id="modalCancel" class="primary">Close</button></div>');
  $('modalCancel').addEventListener('click', closeModal);
}

/* ---------------- Export / import / reset ---------------- */

function downloadFile(name, text, type) {
  var blob = new Blob([text], { type: type || 'text/plain' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 500);
}

function exportJson() {
  downloadFile('certtrace-export.json', JSON.stringify(state, null, 2), 'application/json');
}

function importJsonFile(file) {
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(reader.result);
      var s = normalizeState(parsed);
      if (s.lots.length === 0 && s.parts.length === 0 && s.pos.length === 0) {
        alert('That file has no lots, parts, or POs I recognize.');
        return;
      }
      state = s;
      saveState(state);
      renderAll();
    } catch (e) {
      alert('Could not read that file as CertTrace JSON.');
    }
  };
  reader.readAsText(file);
}

/* ---------------- Events and init ---------------- */

function fillFilter(selectEl, includeAll) {
  var current = selectEl.value;
  selectEl.innerHTML = (includeAll ? '<option value="all">All materials</option>' : '') + MATERIALS.map(function (m) {
    return '<option value="' + esc(m) + '">' + esc(m) + '</option>';
  }).join('');
  if (current) selectEl.value = current;
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function () { showView(b.dataset.view); });
  });
  $('exportJsonBtn').addEventListener('click', exportJson);
  $('importJsonBtn').addEventListener('click', function () { $('importFile').click(); });
  $('importFile').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) importJsonFile(e.target.files[0]);
    e.target.value = '';
  });
  $('resetBtn').addEventListener('click', function () {
    if (confirm('Reset all data back to the seeded demo lots, parts, and POs?')) {
      state = seedState();
      saveState(state);
      currentTrace = null;
      $('traceCard').hidden = true;
      $('traceReport').textContent = 'Pick a part or a PO above and trace it. The full chain, part to lot to mill cert to supplier, appears here as a plain text report you can hand to a customer or an auditor.';
      $('copyReportBtn').disabled = true;
      $('downloadReportBtn').disabled = true;
      renderAll();
    }
  });

  $('lotSearch').addEventListener('input', renderLots);
  $('lotMaterialFilter').addEventListener('change', renderLots);
  $('lotStatusFilter').addEventListener('change', renderLots);
  $('addLotBtn').addEventListener('click', function () { openLotForm(null); });

  $('partSearch').addEventListener('input', renderParts);
  $('partMaterialFilter').addEventListener('change', renderParts);
  $('addPartBtn').addEventListener('click', function () { openPartForm(null); });

  $('poStatusFilter').addEventListener('change', renderPos);
  $('addPoBtn').addEventListener('click', function () { openPoForm(null); });

  $('tracePartBtn').addEventListener('click', function () {
    var id = $('tracePart').value;
    if (!id) return;
    var chain = buildTraceForPart(state, id);
    if (chain) showTrace(chain);
  });
  $('tracePoBtn').addEventListener('click', function () {
    var id = $('tracePo').value;
    if (!id) return;
    var chain = buildTraceForPo(state, id);
    if (chain) showTrace(chain);
  });
  $('copyReportBtn').addEventListener('click', function () {
    if (!currentTrace) return;
    var done = function () { $('copyReportBtn').textContent = 'Copied'; setTimeout(function () { $('copyReportBtn').textContent = 'Copy report'; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(currentTrace.text).then(done, function () { fallbackCopy(); });
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = currentTrace.text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* copy unavailable */ }
      document.body.removeChild(ta);
    }
  });
  $('downloadReportBtn').addEventListener('click', function () {
    if (!currentTrace) return;
    var name = currentTrace.chain.kind === 'part'
      ? 'trace-' + currentTrace.chain.part.partCode + '.txt'
      : 'trace-' + currentTrace.chain.po.poNumber + '.txt';
    downloadFile(name, currentTrace.text, 'text/plain');
  });

  $('modalBackdrop').addEventListener('click', function (e) {
    if (e.target === $('modalBackdrop')) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  document.querySelectorAll('tbody').forEach(function (tbody) {
    tbody.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (btn) {
        var lotEdit = btn.getAttribute('data-edit-lot');
        var lotDel = btn.getAttribute('data-del-lot');
        var partEdit = btn.getAttribute('data-edit-part');
        var partDel = btn.getAttribute('data-del-part');
        var poEdit = btn.getAttribute('data-edit-po');
        var poDel = btn.getAttribute('data-del-po');
        if (lotEdit) { var lot = lotById(lotEdit); if (lot) openLotForm(lot); return; }
        if (lotDel) {
          var l = lotById(lotDel);
          if (!l) return;
          var err = deleteLot(state, lotDel);
          if (err) {
            openModal('Cannot delete lot', '<p>' + esc(err) + '</p><div class="modal-actions"><button type="button" id="modalCancel" class="primary">OK</button></div>');
            $('modalCancel').addEventListener('click', closeModal);
            return;
          }
          saveState(state);
          renderAll();
          return;
        }
        if (partEdit) { var part = partById(partEdit); if (part) openPartForm(part); return; }
        if (partDel) {
          var p = partById(partDel);
          if (!p) return;
          if (confirm('Delete part ' + p.partCode + '? It will also be removed from any PO that lists it.')) {
            deletePart(state, partDel);
            saveState(state);
            renderAll();
          }
          return;
        }
        if (poEdit) {
          var po = null;
          state.pos.forEach(function (x) { if (x.id === poEdit) po = x; });
          if (po) openPoForm(po);
          return;
        }
        if (poDel) {
          var po2 = null;
          state.pos.forEach(function (x) { if (x.id === poDel) po2 = x; });
          if (!po2) return;
          if (confirm('Delete PO ' + po2.poNumber + '?')) {
            deletePo(state, poDel);
            saveState(state);
            renderAll();
          }
          return;
        }
        return;
      }
      var row = e.target.closest('tr[data-lot]');
      if (row) { var lot2 = lotById(row.getAttribute('data-lot')); if (lot2) openLotDetail(lot2); return; }
      var prow = e.target.closest('tr[data-part]');
      if (prow) {
        var chain = buildTraceForPart(state, prow.getAttribute('data-part'));
        if (chain) { showView('trace'); showTrace(chain); }
        return;
      }
      var porow = e.target.closest('tr[data-po]');
      if (porow) {
        var chain2 = buildTraceForPo(state, porow.getAttribute('data-po'));
        if (chain2) { showView('trace'); showTrace(chain2); }
      }
    });
  });
}

function init() {
  fillFilter($('lotMaterialFilter'), true);
  fillFilter($('partMaterialFilter'), true);
  bindEvents();
  renderAll();
}

if (typeof document !== 'undefined') {
  init();
}
