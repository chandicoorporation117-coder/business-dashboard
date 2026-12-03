# Business Dashboard

**By [Chandi Systems](https://chandisystems.com).** Sales, expenses, profit and money owed, live on a laptop, computer or phone. Everything is saved in the business's own Google Sheet.

Staff add sales and expenses through simple forms. The owner sees everything update straight away. Pick any dates, and an AI summary (Google Gemini, free tier) explains the numbers in plain English.

## What it does

- **Any dates:** a From/To date picker, plus shortcuts for Today, Yesterday, Last 7 days, Last 30 days, This month and Last month. Every figure is compared with the same number of days just before.
- **Headline numbers:** Sales, Expenses, **Profit** (and the profit margin), and **Money owed to you**.
- **Chart:** sales and expenses per day, per week or per month, depending on how long a period you pick. A very large expense day, such as rent or salaries, is drawn clipped at the top with its amount, so the sales bars stay readable.
- **Best sellers and categories:** the items and categories that brought in the most money.
- **Where the money went:** expenses by category.
- **How customers paid:** the split between Cash, Card, JazzCash, EasyPaisa, Bank transfer and credit.
- **Money owed (udhaar):** who owes how much, with a **Received** button for full or part payments. The dashboard won't record more than the customer owes.
- **Summary:** an automatic summary is worked out from the numbers. With a Gemini key, **Ask AI** writes 3–5 points and one suggestion.

## The Google Sheet

| Sheet | What goes in it |
|---|---|
| **Sales** | Date, Item, Category, Qty, Amount, Payment, Customer, Note, By |
| **Expenses** | Date, Category, Amount, Payment, Note, By |
| **Payments Received** | Money customers pay back against credit sales |
| **Items** | Product list with prices, so a sale is a quick pick |
| **Settings** | Business name, currency, payment methods, which method means "pay later", expense categories, AI model |

- **Columns are found by their header name,** so you can move them or add your own.
- **Every entry records who made it** (the "By" column).
- **Entries can also be typed straight into the sheet.** The dashboard reads them on the next refresh.

## Set it up

1. Create a new Google Sheet and open **Extensions → Apps Script**.
2. Add the files from `src/` with the same names. `.gs` files are *Script* files and `.html` files are *HTML* files. Replace `appsscript.json`: turn on "Show appsscript.json" in Project Settings first.
3. Save, reload the sheet, and run **📊 Dashboard → Set up sheets**. Google asks you to allow the script the first time. Say **Yes** when it offers about 4 months of sample data.
4. **Deploy → New deployment → Web app**:
   - Execute as: **User accessing the web app**
   - Who has access: **Anyone with a Google account**
5. **📊 Dashboard → Open the dashboard** shows the link.

### Who can see it

The dashboard runs as the person opening it. Only people you share the **Google Sheet** with (as **Editor**) can see or add anything. Everyone else gets a Google "no access" message.

### AI summary (Gemini free tier)

1. Get a free API key at [aistudio.google.com](https://aistudio.google.com) → **Get API key**.
2. In the sheet: **📊 Dashboard → Set Gemini API key**. The key is stored in the script's private properties, not in the sheet.
3. On the dashboard, press **Ask AI** on the summary card.

**What the AI receives:**
- **Only totals:** sales, expenses, profit, top items, categories and payment methods.
- **Dues as two numbers:** how much is owed in total and by how many customers. **Customer names are never sent.**

**Before you rely on it:**
- On Google's free tier, Google may use what is sent to improve its products. Don't use the free tier if the business's totals must stay fully private; use a paid key instead.
- If the chosen model is retired or has no free quota, the dashboard tries the next available Gemini "flash" model by itself.
- The same figures are not sent twice within 6 hours.

### Opening it from your own website

Google shows a grey "created by a Google Apps Script user" banner on Apps Script web apps. The dashboard allows itself to be opened inside a page on your own domain, where that banner does not appear. When it loads, it tells `chandisystems.com` and `dashboard.chandisystems.com`, so the page can hide its loading screen.

## Safety

- **Formula protection:** anything typed through the dashboard that starts with `=`, `+`, `-` or `@` is stored as plain text, never run as a formula.
- **Checked twice:** amounts, quantities, dates and payment methods are checked in the browser and again on the server.
- **One save at a time:** saves are locked, so two people adding at the same moment can't overwrite each other.

## Tests

```
node test/run-tests.js
```

The tests cover:
- the date ranges and shortcuts,
- totals and the previous period,
- chart buckets (and that they add up),
- dues and part payments,
- the checks on new entries,
- what is sent to the AI,
- the sample data,
- that every file parses.

## Files

| File | What it does |
|---|---|
| `src/Code.gs` | Web page and sheet menu |
| `src/Data.gs` | Reads and writes the sheet; everything the dashboard calls |
| `src/Ai.gs` | Gemini summary with automatic model fallback |
| `src/Helpers.gs` | Checks and small helpers (tested) |
| `src/Sample.gs` | Made-up sample data for a bakery & café (tested) |
| `src/Setup.gs` | Creates the sheets |
| `src/Config.gs` | Sheet layout and default settings |
| `src/App.html`, `Styles.html`, `Script.html` | The dashboard |
| `src/Calc.html` | All the sums, worked out in the browser so changing dates is instant (tested) |
