/**
 * 契約書PDF自動転記システム — Gemini API連携
 */

/**
 * Gemini APIで契約書テキストを解析し、構造化JSONを返す
 * @param {string} text - OCRで抽出した契約書テキスト
 * @return {Object} 抽出された契約情報
 */
function analyzeContractWithGemini(text) {
  var systemPrompt = buildSystemPrompt();
  var userPrompt = buildUserPrompt(text);

  var result = callGeminiApi(systemPrompt, userPrompt);
  return parseAiResponse(result);
}

/**
 * Gemini generateContent APIを呼び出す（リトライ付き）
 * @param {string} systemPrompt - システムプロンプト
 * @param {string} userPrompt - ユーザープロンプト
 * @return {string} Geminiの応答テキスト
 */
function callGeminiApi(systemPrompt, userPrompt) {
  var maxRetries = 2;
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/'
    + CONFIG.GEMINI_MODEL + ':generateContent?key=' + CONFIG.GEMINI_API_KEY;

  for (var attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      var response = UrlFetchApp.fetch(url, {
        method: 'post',
        headers: {
          'Content-Type': 'application/json'
        },
        payload: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: [{
            parts: [{ text: userPrompt }]
          }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json'
          }
        }),
        muteHttpExceptions: true
      });

      var code = response.getResponseCode();
      var body = response.getContentText();

      if (code === 200) {
        var json = JSON.parse(body);
        return json.candidates[0].content.parts[0].text;
      }

      if (code === 400 || code === 403) {
        throw new Error('Gemini APIキーが無効です。Config.gsのGEMINI_API_KEYを確認してください（HTTP ' + code + '）');
      }

      if (code === 429 && attempt < maxRetries) {
        logInfo('Gemini API レート制限。5秒後にリトライ（' + (attempt + 1) + '/' + maxRetries + '）');
        Utilities.sleep(5000);
        continue;
      }

      throw new Error('Gemini APIエラー（HTTP ' + code + '）: ' + body);
    } catch (e) {
      if (attempt === maxRetries || e.message.indexOf('APIキーが無効') !== -1) {
        throw e;
      }
      logInfo('Gemini API呼び出しエラー。リトライします: ' + e.message);
      Utilities.sleep(5000);
    }
  }
}
