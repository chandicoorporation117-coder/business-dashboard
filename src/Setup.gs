/**
 * Business Dashboard — first-time setup and sample data.
 */

function setupAll() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty(PROP_KEYS.SPREADSHEET_ID, ss.getId());

  var sales = ensureSheet_(ss, BD.SHEETS.SALES, headersOf_(BD.SALE_COLS));
  var exp = ensureSheet_(ss, BD.SHEETS.EXPENSES, headersOf_(BD.EXPENSE_COLS));
  var pay = ensureSheet_(ss, BD.SHEETS.PAYMENTS, headersOf_(BD.PAYMENT_COLS));
  var items = ensureSheet_(ss, BD.SHEETS.ITEMS, headersOf_(BD.ITEM_COLS));
  var set = ensureSheet_(ss, BD.SHEETS.SETTINGS, ['Setting', 'Value', 'What it does']);

  if (set.getLastRow() < 2) set.getRange(2, 1, BD.SETTINGS.length, 3).setValues(BD.SETTINGS);
  set.setColumnWidth(1, 160); set.setColumnWidth(2, 420); set.setColumnWidth(3, 520);
  set.getRange('C:C').setFontColor('#52525B').setWrap(true);

  var rows = 5000;
  [[sales, BD.SALE_COLS], [exp, BD.EXPENSE_COLS], [pay, BD.PAYMENT_COLS]].forEach(function (p) {
    var col = function (k) { for (var i = 0; i < p[1].length; i++) if (p[1][i][1] === k) return i + 1; return 0; };
    p[0].getRange(2, col('date'), rows, 1).setNumberFormat('dd mmm yyyy, h:mm am/pm');
    p[0].getRange(2, col('amount'), rows, 1).setNumberFormat('#,##0');
    p[0].setColumnWidth(col('date'), 165);
    p[0].setColumnWidth(col('note'), 240);
  });
  items.getRange(2, 3, rows, 1).setNumberFormat('#,##0');
  sales.setColumnWidth(2, 180); items.setColumnWidth(1, 200);

  var first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  ss.setActiveSheet(sales);

  var ui = SpreadsheetApp.getUi();
  if (sales.getLastRow() < 2) {
    var r = ui.alert('Setup done', 'The sheets are ready. Add about 4 months of sample sales and expenses so you can try the dashboard?\n\n(Everything is made up.)', ui.ButtonSet.YES_NO);
    if (r === ui.Button.YES) addSampleData_(); else showAppLink();
  } else {
    ui.alert('Setup done', 'All five sheets are in place. Your existing data was not changed.', ui.ButtonSet.OK);
  }
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  var have = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(normKey_) : [];
  var add = headers.filter(function (h) { return have.indexOf(normKey_(h)) < 0; });
  if (!have.filter(String).length) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  else if (add.length) sh.getRange(1, have.length + 1, 1, add.length).setValues([add]);
  var width = Math.max(sh.getLastColumn(), headers.length);
  sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#0A0A0A').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  return sh;
}

function addSampleData() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.alert('Add sample data?', 'This adds about 4 months of made-up sales, expenses and payments, ending today. Your own data stays as it is.', ui.ButtonSet.YES_NO);
  if (r === ui.Button.YES) addSampleData_();
}

/** About 120 days of made-up data for a bakery & café, ending today. */
function addSampleData_() {
  var tz = tz_();
  var now = new Date();
  var data = sampleData_(Utilities.formatDate(now, tz, 'yyyy-MM-dd'), 120,
    Number(Utilities.formatDate(now, tz, 'H')) * 60 + Number(Utilities.formatDate(now, tz, 'm')));
  var toDate = function (day, mins) {
    return Utilities.parseDate(day + ' ' + Math.floor(mins / 60) + ':' + ('0' + (mins % 60)).slice(-2), tz, 'yyyy-MM-dd H:mm');
  };
  var put = function (name, cols, rows) {
    if (!rows.length) return;
    var t = readTable_(name, cols);
    var width = Math.max(t.width, cols.length);
    var start = t.sheet.getLastRow() + 1;
    var vals = rows.map(function (r) {
      var v = new Array(width).fill('');
      Object.keys(r).forEach(function (k) { if (t.index[k] >= 0) v[t.index[k]] = k === 'date' ? toDate(r.day, r.mins) : r[k]; });
      if (t.index.date >= 0) v[t.index.date] = toDate(r.day, r.mins);
      return v;
    });
    t.sheet.getRange(start, 1, vals.length, width).setValues(vals);
  };
  var items = readTable_(BD.SHEETS.ITEMS, BD.ITEM_COLS);
  if (items.rows.filter(function (i) { return String(i.name).trim(); }).length === 0) {
    items.sheet.getRange(2, 1, data.items.length, 3).setValues(data.items.map(function (i) { return [i.name, i.category, i.price]; }));
  }
  put(BD.SHEETS.SALES, BD.SALE_COLS, data.sales);
  put(BD.SHEETS.EXPENSES, BD.EXPENSE_COLS, data.expenses);
  put(BD.SHEETS.PAYMENTS, BD.PAYMENT_COLS, data.payments);
  SpreadsheetApp.getUi().alert('Sample data added', data.sales.length + ' sales, ' + data.expenses.length + ' expenses and ' +
    data.payments.length + ' payments received were added. Open the dashboard to see them.', SpreadsheetApp.getUi().ButtonSet.OK);
}
