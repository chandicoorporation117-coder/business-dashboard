/**
 * Business Dashboard — the AI summary, using Google Gemini's free tier.
 *
 * The key is stored in Script Properties (never in the sheet), set from the
 * sheet menu. If the chosen model is retired or has no free quota, the next
 * available "flash" model on the key is tried, and the one that works is remembered.
 */

function getApiKey_() {
  var key = PropertiesService.getScriptProperties().getProperty(PROP_KEYS.API_KEY);
  if (!key) throw new Error('NO_KEY');
  return key;
}

function workingModel_(fromSettings) {
  var saved = PropertiesService.getScriptProperties().getProperty(PROP_KEYS.MODEL);
  if (saved && isUsableModelName_(saved)) return saved;
  return isUsableModelName_(fromSettings) ? fromSettings : BD.SETTINGS[5][1];
}

/** @return {{text: string, model: string}} */
function callGemini_(prompt, schema, settingsModel) {
  var payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.3, responseMimeType: 'application/json', responseSchema: schema }
  };
  var model = workingModel_(settingsModel);
  var tried = [model], candidates = null, lastCode = 0, lastBody = '';

  for (var attempt = 0; attempt <= BD.AI.MAX_RETRIES; attempt++) {
    var res = UrlFetchApp.fetch(BD.AI.API_BASE + '/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': getApiKey_() },
      payload: JSON.stringify(payload), muteHttpExceptions: true
    });
    var code = res.getResponseCode(), body = res.getContentText();
    lastCode = code; lastBody = body;

    if (code === 200) {
      PropertiesService.getScriptProperties().setProperty(PROP_KEYS.MODEL, model);
      return { text: extractText_(body), model: model };
    }
    if (code === 404 || code === 503 || isNoQuota_(code, body)) {
      if (candidates === null) candidates = listFlashModels_();
      var next = candidates.filter(function (m) { return tried.indexOf(m) === -1; })[0];
      if (next && tried.length <= BD.AI.MAX_MODEL_SWITCHES) { model = next; tried.push(model); attempt--; continue; }
      throw new Error(describeApiError_(code, body));
    }
    if ((code === 429 || code >= 500) && attempt < BD.AI.MAX_RETRIES) { Utilities.sleep(Math.pow(2, attempt + 1) * 3000); continue; }
    throw new Error(describeApiError_(code, body));
  }
  throw new Error(describeApiError_(lastCode, lastBody));
}

function extractText_(body) {
  var data = JSON.parse(body);
  var cand = data.candidates && data.candidates[0];
  if (!cand || !cand.content || !cand.content.parts) {
    var reason = (data.promptFeedback && data.promptFeedback.blockReason) || (cand && cand.finishReason) || 'empty answer';
    throw new Error('Gemini returned no result (' + reason + '). Please try again.');
  }
  return cand.content.parts.map(function (p) { return p.text || ''; }).join('');
}

function listFlashModels_() {
  var res = UrlFetchApp.fetch(BD.AI.API_BASE + '/models?pageSize=200', {
    headers: { 'x-goog-api-key': getApiKey_() }, muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error(describeApiError_(res.getResponseCode(), res.getContentText()));
  var names = (JSON.parse(res.getContentText()).models || [])
    .filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') !== -1; })
    .map(function (m) { return String(m.name || '').replace(/^models\//, ''); });
  var ranked = rankModels_(names);
  if (!ranked.length) throw new Error('No Gemini "flash" model is available for this API key.');
  return ranked;
}

// ---------------------------------------------------------------- sheet menu

function setApiKey() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Gemini API key',
    'Paste your free Gemini API key (from aistudio.google.com → Get API key).\n' +
    'It is stored privately in this script, not in the sheet. Leave empty and press OK to remove it.',
    ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var key = r.getResponseText().replace(/\s+/g, '').replace(/^["']+|["']+$/g, '');
  var props = PropertiesService.getScriptProperties();
  if (!key) { props.deleteProperty(PROP_KEYS.API_KEY); ui.alert('The key was removed. The dashboard will show the automatic summary only.'); return; }
  if (!/^[A-Za-z0-9_.\-]{20,}$/.test(key)) { ui.alert('That does not look like an API key. Nothing was saved.'); return; }
  props.setProperty(PROP_KEYS.API_KEY, key);
  props.deleteProperty(PROP_KEYS.MODEL);
  ui.alert('Saved. Open the dashboard and press "Ask AI" on the summary card.');
}
