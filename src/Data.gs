/**
 * Business Dashboard — reading and writing the Google Sheet.
 * Every api* function is called from the dashboard (google.script.run).
 */

function ss_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(PROP_KEYS.SPREADSHEET_ID);
  if (id) return SpreadsheetApp.openById(id);
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) { props.setProperty(PROP_KEYS.SPREADSHEET_ID, active.getId()); return active; }
  throw new Error('The dashboard sheet is not set up yet. Open the sheet and run 📊 Dashboard → Set up sheets.');
}

function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('The "' + name + '" sheet is missing. Run 📊 Dashboard → Set up sheets.');
  return sh;
}

/** Reads a sheet into objects using the header row, so columns can be moved around. */
function readTable_(name, cols) {
  var sh = sheet_(name);
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  var headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(normKey_) : [];
  var index = {};
  cols.forEach(function (c) { index[c[1]] = headers.indexOf(normKey_(c[0])); });
  var missing = cols.filter(function (c) { return index[c[1]] < 0; }).map(function (c) { return c[0]; });
  if (missing.length) throw new Error('The "' + name + '" sheet is missing: ' + missing.join(', ') + '. Run 📊 Dashboard → Set up sheets.');
  var values = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];
  var rows = values.map(function (r) {
    var o = {};
    cols.forEach(function (c) { o[c[1]] = r[index[c[1]]]; });
    return o;
  });
  return { sheet: sh, index: index, rows: rows, width: lastCol };
}

function settings_() {
  var sh = sheet_(BD.SHEETS.SETTINGS);
  var v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues() : [];
  var m = {};
  v.forEach(function (r) { m[normKey_(r[0])] = String(r[1]).trim(); });
  var methods = parseList_(m['payment methods'] || BD.SETTINGS[2][1]);
  var due = m['due method'] || BD.SETTINGS[3][1];
  if (!methods.some(function (x) { return sameText_(x, due); })) methods.push(due);
  return {
    businessName: m['business name'] || 'Your Business',
    currency: m['currency'] || 'Rs',
    paymentMethods: methods,
    dueMethod: due,
    expenseCategories: parseList_(m['expense categories'] || BD.SETTINGS[4][1]),
    aiModel: m['ai model'] || BD.SETTINGS[5][1]
  };
}

function tz_() { return ss_().getSpreadsheetTimeZone() || Session.getScriptTimeZone(); }

function dayKey_(v, tz) {
  var d = toDate_(v);
  return d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
}

/** The moment to store for an entry on `day`: now if it is today, otherwise midday on that day. */
function entryDate_(day, tz) {
  var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  if (!day || day === today) return new Date();
  return Utilities.parseDate(day + ' 12:00', tz, 'yyyy-MM-dd HH:mm');
}

function userEmail_() {
  try { return Session.getActiveUser().getEmail() || ''; } catch (e) { return ''; }
}

function compactSale_(s, tz) {
  return [dayKey_(s.date, tz), String(s.item || '').trim(), String(s.category || '').trim(), num_(s.qty) || 1,
          num_(s.amount) || 0, String(s.payment || '').trim(), String(s.customer || '').trim()];
}
function compactExpense_(e, tz) { return [dayKey_(e.date, tz), String(e.category || '').trim(), num_(e.amount) || 0, String(e.payment || '').trim()]; }
function compactPayment_(p, tz) { return [dayKey_(p.date, tz), String(p.customer || '').trim(), num_(p.amount) || 0, String(p.payment || '').trim()]; }

// ---------------------------------------------------------------- api for the dashboard

function apiBootstrap() {
  var tz = tz_();
  var settings = settings_();
  var good = function (r) { return r[0] && r[r.length === 7 ? 4 : 2] > 0; };
  var sales = readTable_(BD.SHEETS.SALES, BD.SALE_COLS).rows.map(function (r) { return compactSale_(r, tz); }).filter(good);
  var expenses = readTable_(BD.SHEETS.EXPENSES, BD.EXPENSE_COLS).rows.map(function (r) { return compactExpense_(r, tz); }).filter(good);
  var payments = readTable_(BD.SHEETS.PAYMENTS, BD.PAYMENT_COLS).rows.map(function (r) { return compactPayment_(r, tz); }).filter(good);
  var items = readTable_(BD.SHEETS.ITEMS, BD.ITEM_COLS).rows
    .filter(function (i) { return String(i.name).trim(); })
    .map(function (i) { return { name: String(i.name).trim(), category: String(i.category || '').trim(), price: num_(i.price) || 0 }; });
  return {
    today: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    settings: settings, items: items, sales: sales, expenses: expenses, payments: payments,
    user: userEmail_(), aiReady: !!PropertiesService.getScriptProperties().getProperty(PROP_KEYS.API_KEY)
  };
}

/** Appends one row by header name, with readable formats. Returns nothing. */
function appendRow_(name, cols, fields) {
  var t = readTable_(name, cols);
  var row = t.sheet.getLastRow() + 1;
  var width = Math.max(t.width, cols.length);
  var vals = new Array(width).fill('');
  Object.keys(fields).forEach(function (k) { if (t.index[k] >= 0) vals[t.index[k]] = fields[k]; });
  t.sheet.getRange(row, 1, 1, width).setValues([vals]);
  if (t.index.date >= 0) t.sheet.getRange(row, t.index.date + 1).setNumberFormat('dd mmm yyyy, h:mm am/pm');
  if (t.index.amount >= 0) t.sheet.getRange(row, t.index.amount + 1).setNumberFormat('#,##0');
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/** Matches a typed payment method to the spelling in Settings. */
function method_(typed, settings) {
  return settings.paymentMethods.filter(function (m) { return sameText_(m, typed); })[0] || String(typed).trim();
}

function apiAddSale(input) {
  var settings = settings_(), tz = tz_();
  var err = saleError_(input, settings);
  if (err) throw new Error(err);
  var fields = {
    date: entryDate_(input.date, tz), item: safeText_(input.item), category: safeText_(input.category),
    qty: num_(input.qty === '' || input.qty == null ? 1 : input.qty), amount: num_(input.amount),
    payment: method_(input.payment, settings), customer: safeText_(input.customer), note: safeText_(input.note), by: userEmail_()
  };
  withLock_(function () { appendRow_(BD.SHEETS.SALES, BD.SALE_COLS, fields); });
  return { row: compactSale_(fields, tz) };
}

function apiAddExpense(input) {
  var settings = settings_(), tz = tz_();
  var err = expenseError_(input, settings);
  if (err) throw new Error(err);
  var fields = {
    date: entryDate_(input.date, tz), category: safeText_(input.category), amount: num_(input.amount),
    payment: method_(input.payment, settings), note: safeText_(input.note), by: userEmail_()
  };
  withLock_(function () { appendRow_(BD.SHEETS.EXPENSES, BD.EXPENSE_COLS, fields); });
  return { row: compactExpense_(fields, tz) };
}

function apiReceivePayment(input) {
  var settings = settings_(), tz = tz_();
  return withLock_(function () {
    var sales = readTable_(BD.SHEETS.SALES, BD.SALE_COLS).rows;
    var pays = readTable_(BD.SHEETS.PAYMENTS, BD.PAYMENT_COLS).rows;
    var c = owedByCustomer_(sales, pays, settings.dueMethod)[normKey_(input && input.customer)];
    var owed = c ? c.owed : 0;
    var err = paymentError_(input, settings, owed);
    if (err) throw new Error(err);
    var fields = {
      date: entryDate_(input.date, tz), customer: safeText_(c.name), amount: num_(input.amount),
      payment: method_(input.payment, settings), note: safeText_(input.note), by: userEmail_()
    };
    appendRow_(BD.SHEETS.PAYMENTS, BD.PAYMENT_COLS, fields);
    return { row: compactPayment_(fields, tz) };
  });
}

/** AI summary of the figures the dashboard is showing. Customer names are never sent. */
function apiAiSummary(input) {
  var d = cleanAiInput_(input);
  var settings = settings_();
  var cache = CacheService.getScriptCache();
  var hash = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(d) + '|' + settings.businessName + '|' + settings.currency));
  var hit = cache.get('ai:' + hash);
  if (hit) { var o = JSON.parse(hit); o.cached = true; return o; }
  if (!PropertiesService.getScriptProperties().getProperty(PROP_KEYS.API_KEY)) {
    throw new Error('NO_KEY');
  }
  var res = callGemini_(buildAiPrompt_(d, settings.businessName, settings.currency), aiSchema_(), settings.aiModel);
  var out = { points: parseAiPoints_(res.text), model: res.model };
  cache.put('ai:' + hash, JSON.stringify(out), BD.AI.CACHE_SECONDS);
  return out;
}
