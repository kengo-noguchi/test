/**
 * 契約書PDF自動転記システム — Claude API連携
 */

/**
 * Claude APIで契約書テキストを解析し、構造化JSONを返す
 * @param {string} text - OCRで抽出した契約書テキスト
 * @return {Object} 抽出された契約情報
 */
function analyzeContractWithClaude(text) {
  var systemPrompt = buildSystemPrompt();
  var userPrompt = buildUserPrompt(text);

  var result = callClaudeApi(systemPrompt, userPrompt);
  return parseClaudeResponse(result);
}

/**
 * システムプロンプトを構築
 */
function buildSystemPrompt() {
  var ownCompanies = CONFIG.OWN_COMPANY_NAMES.join('、');
  var contractTypes = CONFIG.CONTRACT_TYPES.join(' / ');
  var contractStatuses = CONFIG.CONTRACT_STATUSES.join(' / ');
  var today = formatDate(new Date());

  return 'あなたは日本語の契約書を分析するアシスタントです。'
    + '契約書のテキストから情報を抽出し、JSON形式のみで回答してください。'
    + 'JSON以外のテキスト（説明文やコードフェンス```など）は一切出力しないでください。\n\n'
    + '【自社グループ】\n'
    + '以下は自社グループの会社名です。契約相手にはこれらを含めず、相手方の会社名のみを抽出してください: '
    + ownCompanies + '\n\n'
    + '【契約相手の表記ルール】\n'
    + '契約相手の会社名は、法人格（株式会社、合同会社、一般社団法人、有限会社など）を除いた名前のみを出力してください。\n'
    + '例: 「株式会社未病マーカー研究所」→「未病マーカー研究所」\n\n'
    + '【契約書種類の選択肢】\n'
    + '以下の中から最も適切なものを1つ選んでください: ' + contractTypes + '\n\n'
    + '【契約状態の選択肢】\n'
    + '以下の中から最も適切なものを1つ選んでください: ' + contractStatuses + '\n'
    + '本日の日付は ' + today + ' です。契約終了日と比較して判断してください。\n'
    + '自動更新条項がある場合は、終了日を過ぎていても「契約中」と判断してください。';
}

/**
 * ユーザープロンプトを構築
 */
function buildUserPrompt(text) {
  return '以下の契約書テキストから情報を抽出し、JSONで回答してください。\n\n'
    + '出力するJSONのフィールド:\n'
    + '- contract_counterparty: 契約相手の会社名（法人格を除く）\n'
    + '- contract_type: 契約書種類（選択肢から選択）\n'
    + '- amount: 金額（数値。不明またはなければnull）\n'
    + '- start_date: 契約開始日（YYYY/MM/DD形式）\n'
    + '- end_date_initial: 契約終了日・初回（YYYY/MM/DD形式）\n'
    + '- end_date_renewed: 契約終了日・更新後（YYYY/MM/DD形式。なければnull）\n'
    + '- auto_renewal: 自動更新文言の有無（"有" または "無"）\n'
    + '- auto_renewal_period: 自動更新期間（例: "1年"。なければnull）\n'
    + '- anti_social_clause: 反社条項の有無（"有" または "無"）\n'
    + '- contract_status: 契約状態（選択肢から選択）\n\n'
    + '【契約書テキスト】\n' + text;
}

/**
 * Claude Messages APIを呼び出す（リトライ付き）
 * @param {string} systemPrompt - システムプロンプト
 * @param {string} userPrompt - ユーザープロンプト
 * @return {string} Claudeの応答テキスト
 */
function callClaudeApi(systemPrompt, userPrompt) {
  var maxRetries = 2;

  for (var attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      var response = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
        method: 'post',
        headers: {
          'x-api-key': CONFIG.CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        },
        payload: JSON.stringify({
          model: CONFIG.CLAUDE_MODEL,
          max_tokens: 2048,
          temperature: 0,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }]
        }),
        muteHttpExceptions: true
      });

      var code = response.getResponseCode();
      var body = response.getContentText();

      if (code === 200) {
        var json = JSON.parse(body);
        return json.content[0].text;
      }

      if (code === 401) {
        throw new Error('Claude APIキーが無効です。Config.gsのCLAUDE_API_KEYを確認してください');
      }

      if (code === 429 && attempt < maxRetries) {
        logInfo('Claude API レート制限。5秒後にリトライ（' + (attempt + 1) + '/' + maxRetries + '）');
        Utilities.sleep(5000);
        continue;
      }

      throw new Error('Claude APIエラー（HTTP ' + code + '）: ' + body);
    } catch (e) {
      if (attempt === maxRetries || e.message.indexOf('APIキーが無効') !== -1) {
        throw e;
      }
      logInfo('Claude API呼び出しエラー。リトライします: ' + e.message);
      Utilities.sleep(5000);
    }
  }
}

/**
 * Claudeの応答テキストをJSONとしてパース
 * @param {string} responseText - Claudeの応答テキスト
 * @return {Object} パースされたJSON
 */
function parseClaudeResponse(responseText) {
  // まずそのままパースを試みる
  try {
    return JSON.parse(responseText);
  } catch (e) {
    // コードフェンス（```json ... ```）を除去してリトライ
    var cleaned = responseText.replace(/```(?:json)?\s*/g, '').replace(/```\s*/g, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch (e2) {
      throw new Error('Claudeの応答をJSONとして解析できませんでした: ' + responseText.substring(0, 200));
    }
  }
}
