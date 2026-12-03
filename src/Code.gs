/**
 * Business Dashboard by Chandi Systems — the web dashboard and the sheet menu.
 */

function doGet() {
  var t = HtmlService.createTemplateFromFile('App');
  var name = 'Business Dashboard';
  try { name = settings_().businessName + ' · Dashboard'; } catch (e) { /* not set up yet: the page shows the error */ }
  return t.evaluate()
    .setTitle(name)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Lets App.html pull in Styles.html, Calc.html and Script.html. */
function include_(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }

function onOpen() {
  SpreadsheetApp.getUi().createMenu('📊 Dashboard')
    .addItem('🖥️ Open the dashboard', 'showAppLink')
    .addItem('✨ Set Gemini API key (AI summary)', 'setApiKey')
    .addSeparator()
    .addItem('🧪 Add sample data', 'addSampleData')
    .addItem('⚙️ Set up sheets', 'setupAll')
    .addToUi();
}

function showAppLink() {
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { url = ''; }
  var html;
  if (!url) {
    html = '<p style="font-family:Arial;font-size:14px;line-height:1.5">The dashboard is not published yet.<br><br>' +
      'In <b>Extensions → Apps Script</b>, click <b>Deploy → New deployment</b>, choose <b>Web app</b>, set ' +
      '<b>Execute as: User accessing the web app</b> and <b>Who has access: Anyone with a Google account</b>, then Deploy.</p>';
  } else {
    var safe = url.replace(/"/g, '&quot;');
    html = '<div style="font-family:Arial;font-size:14px;line-height:1.5">' +
      '<p><a href="' + safe + '" target="_blank" style="font-size:16px;font-weight:bold;color:#0F766E">Open the dashboard ↗</a></p>' +
      '<p>Works on a laptop, computer or phone. On a phone, add it to the home screen (Chrome menu → Add to Home screen).</p>' +
      '<p style="word-break:break-all;color:#555">' + safe + '</p>' +
      '<p style="color:#555">Staff can add sales and expenses too: share this Google Sheet with them as <b>Editor</b>. ' +
      'People the sheet is not shared with cannot see anything.</p></div>';
  }
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(440).setHeight(270), '📊 Business Dashboard');
}
