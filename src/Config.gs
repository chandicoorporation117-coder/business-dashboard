/**
 * Business Dashboard by Chandi Systems — settings and sheet layout.
 *
 * The data lives in five sheets. Columns are found by their header name,
 * so the owner can move columns around or add their own.
 */
var BD = {
  SHEETS: {
    SALES: 'Sales',
    EXPENSES: 'Expenses',
    PAYMENTS: 'Payments Received',
    ITEMS: 'Items',
    SETTINGS: 'Settings'
  },

  // [Header in the sheet, key used in code]
  SALE_COLS: [['Date', 'date'], ['Item', 'item'], ['Category', 'category'], ['Qty', 'qty'], ['Amount', 'amount'],
              ['Payment', 'payment'], ['Customer', 'customer'], ['Note', 'note'], ['By', 'by']],
  EXPENSE_COLS: [['Date', 'date'], ['Category', 'category'], ['Amount', 'amount'], ['Payment', 'payment'],
                 ['Note', 'note'], ['By', 'by']],
  PAYMENT_COLS: [['Date', 'date'], ['Customer', 'customer'], ['Amount', 'amount'], ['Payment', 'payment'],
                 ['Note', 'note'], ['By', 'by']],
  ITEM_COLS: [['Item', 'name'], ['Category', 'category'], ['Price', 'price']],

  // Settings sheet: [Setting, Value, What it does]
  SETTINGS: [
    ['Business Name', 'Your Business', 'Shown at the top of the dashboard.'],
    ['Currency', 'Rs', 'Shown before every amount.'],
    ['Payment Methods', 'Cash, Card, JazzCash, EasyPaisa, Bank transfer, Udhaar (due)',
     'Comma-separated. The ones staff can pick when adding a sale or expense.'],
    ['Due Method', 'Udhaar (due)',
     'The payment method that means "customer will pay later". These sales show in Money owed to you.'],
    ['Expense Categories', 'Stock purchase, Rent, Salaries, Electricity & gas, Transport, Marketing, Maintenance, Other',
     'Comma-separated.'],
    ['AI Model', 'gemini-3.5-flash',
     'Gemini model for the AI summary. If it stops working, the dashboard picks another free "flash" model by itself.']
  ],

  AI: {
    API_BASE: 'https://generativelanguage.googleapis.com/v1beta',
    MAX_RETRIES: 2,
    MAX_MODEL_SWITCHES: 4,
    CACHE_SECONDS: 6 * 60 * 60   // the same numbers are not sent to Gemini twice within 6 hours
  },

  MAX_TEXT: 200,       // longest item, customer or note text accepted from the app
  MAX_AMOUNT: 1e9      // biggest single amount accepted (Rs 1 billion)
};

var PROP_KEYS = { SPREADSHEET_ID: 'SPREADSHEET_ID', API_KEY: 'GEMINI_API_KEY', MODEL: 'GEMINI_MODEL' };

function headersOf_(cols) { return cols.map(function (c) { return c[0]; }); }
