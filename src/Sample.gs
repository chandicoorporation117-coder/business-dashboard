/**
 * Business Dashboard — made-up sample data for a bakery & café (pure, tested).
 * Every name is invented. Same input always gives the same data.
 */
function sampleData_(todayKey, days, nowMins) {
  var seed = 20261203;
  var rand = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var pick = function (arr) { return arr[Math.floor(rand() * arr.length)]; };
  var weighted = function (pairs) { var r = rand(), a = 0; for (var i = 0; i < pairs.length; i++) { a += pairs[i][1]; if (r < a) return pairs[i][0]; } return pairs[pairs.length - 1][0]; };
  var parse = function (d) { var p = d.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
  var fmt = function (ms) { return new Date(ms).toISOString().slice(0, 10); };
  var addDays = function (d, n) { return fmt(parse(d) + n * 864e5); };
  if (nowMins == null) nowMins = 24 * 60;

  var items = [
    { name: 'Chicken Patty', category: 'Bakery', price: 120, w: 0.18, q: [1, 6] },
    { name: 'Bread Loaf', category: 'Bakery', price: 180, w: 0.10, q: [1, 2] },
    { name: 'Cookies Box', category: 'Bakery', price: 650, w: 0.08, q: [1, 2] },
    { name: 'Chocolate Cake 1 lb', category: 'Cakes', price: 1400, w: 0.07, q: [1, 1] },
    { name: 'Birthday Cake 2 lb', category: 'Cakes', price: 2800, w: 0.04, q: [1, 1] },
    { name: 'Chai', category: 'Café', price: 120, w: 0.16, q: [1, 4] },
    { name: 'Cappuccino', category: 'Café', price: 450, w: 0.10, q: [1, 2] },
    { name: 'Club Sandwich', category: 'Café', price: 550, w: 0.11, q: [1, 2] },
    { name: 'Pizza Slice', category: 'Café', price: 350, w: 0.09, q: [1, 3] },
    { name: 'Fresh Juice', category: 'Café', price: 300, w: 0.07, q: [1, 2] }
  ];
  var dueCustomers = ['Gulberg Traders (office)', 'Bilal Ahmed', 'Sana Tariq', 'Hamza Iqbal', 'Zainab Rehman',
                      'Kashif Javed', 'Mrs. Farooq', 'Model Town School canteen'];
  var methods = [['Cash', 0.52], ['Card', 0.14], ['JazzCash', 0.12], ['EasyPaisa', 0.09], ['Bank transfer', 0.08], ['Udhaar (due)', 0.05]];
  var staff = ['owner@yourbusiness.pk', 'sara@yourbusiness.pk', 'ali@yourbusiness.pk'];

  var sales = [], expenses = [], payments = [];
  var start = addDays(todayKey, -(days - 1));
  for (var i = 0; i < days; i++) {
    var day = addDays(start, i);
    var isToday = day === todayKey;
    var wd = new Date(parse(day)).getUTCDay();
    var growth = 0.85 + 0.3 * (i / days);
    var n = Math.round((20 + rand() * 14) * growth * (wd === 0 || wd === 6 ? 1.35 : 1));
    for (var k = 0; k < n; k++) {
      var it = weighted(items.map(function (x) { return [x, x.w]; }));
      var qty = it.q[0] + Math.floor(rand() * (it.q[1] - it.q[0] + 1));
      var pay = weighted(methods);
      var mins = 8 * 60 + Math.floor(rand() * 14 * 60);
      if (isToday && mins > nowMins) continue;
      var bulk = pay === 'Udhaar (due)' ? 1 + Math.floor(rand() * 3) : 1;
      sales.push({ day: day, mins: mins, item: it.name, category: it.category, qty: qty * bulk, amount: it.price * qty * bulk,
                   payment: pay, customer: pay === 'Udhaar (due)' ? pick(dueCustomers) : '', note: '', by: pick(staff) });
    }
    var dom = Number(day.slice(8));
    var exp = function (category, amount, payment, note, at) {
      if (isToday && at > nowMins) return;
      expenses.push({ day: day, mins: at, category: category, amount: amount, payment: payment, note: note, by: 'owner@yourbusiness.pk' });
    };
    if (dom === 1) { exp('Rent', 60000, 'Bank transfer', 'Shop rent', 10 * 60); exp('Salaries', 120000, 'Bank transfer', '4 staff', 11 * 60); }
    if (dom === 10) exp('Electricity & gas', 24000 + Math.round(rand() * 8) * 1000, 'JazzCash', 'Monthly bills', 12 * 60);
    if (dom === 15) exp('Marketing', 10000, 'Card', 'Facebook & Instagram ads', 13 * 60);
    if (wd === 1 || wd === 4) exp('Stock purchase', 18000 + Math.round(rand() * 6) * 1000, 'Cash', 'Flour, sugar, chicken, milk', 7 * 60 + 30);
    if (wd === 2 || wd === 5) exp('Transport', 2000 + Math.round(rand() * 20) * 100, 'Cash', 'Delivery bike fuel', 18 * 60);
    if (rand() < 0.04) exp('Maintenance', 3000 + Math.round(rand() * 12) * 500, 'Cash', pick(['Oven repair', 'AC service', 'Plumber', 'New display lights']), 15 * 60);
  }
  // About 85% of credit sales paid back, 3 to 20 days later (only payments up to today).
  sales.forEach(function (s) {
    if (s.payment !== 'Udhaar (due)' || rand() > 0.85) return;
    var day = addDays(s.day, 3 + Math.floor(rand() * 18));
    if (day > todayKey) return;
    var mins = 10 * 60 + Math.floor(rand() * 8 * 60);
    if (day === todayKey && mins > nowMins) return;
    payments.push({ day: day, mins: mins, customer: s.customer, amount: s.amount, payment: pick(['Cash', 'JazzCash', 'Bank transfer']), note: '', by: pick(staff) });
  });
  var byTime = function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.mins - b.mins; };
  sales.sort(byTime); expenses.sort(byTime); payments.sort(byTime);
  return { items: items.map(function (x) { return { name: x.name, category: x.category, price: x.price }; }), sales: sales, expenses: expenses, payments: payments };
}
