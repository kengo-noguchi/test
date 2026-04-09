/**
 * 契約書PDF自動転記システム — ユーティリティ
 */

/**
 * 情報ログを出力
 */
function logInfo(message) {
  console.log('[INFO] ' + new Date().toISOString() + ' ' + message);
}

/**
 * エラーログを出力
 */
function logError(message, error) {
  var errorDetail = error ? (' | ' + error.toString()) : '';
  console.error('[ERROR] ' + new Date().toISOString() + ' ' + message + errorDetail);
}

/**
 * エラー通知メールを送信
 */
function sendErrorNotification(fileName, errorMessage) {
  try {
    if (!CONFIG.NOTIFICATION_EMAIL || CONFIG.NOTIFICATION_EMAIL === 'ここにメールアドレスを入力') {
      logError('通知先メールアドレスが未設定です');
      return;
    }
    MailApp.sendEmail({
      to: CONFIG.NOTIFICATION_EMAIL,
      subject: '【契約書自動転記】エラー通知: ' + fileName,
      body: '契約書PDF自動転記システムでエラーが発生しました。\n\n'
        + 'ファイル名: ' + fileName + '\n'
        + 'エラー内容: ' + errorMessage + '\n'
        + '発生日時: ' + new Date().toLocaleString('ja-JP') + '\n\n'
        + 'Google Apps Scriptのログも確認してください。'
    });
    logInfo('エラー通知メール送信完了: ' + fileName);
  } catch (e) {
    logError('メール送信に失敗', e);
  }
}

/**
 * 日付を YYYY/MM/DD 形式にフォーマット
 */
function formatDate(date) {
  var d = new Date(date);
  var year = d.getFullYear();
  var month = ('0' + (d.getMonth() + 1)).slice(-2);
  var day = ('0' + d.getDate()).slice(-2);
  return year + '/' + month + '/' + day;
}

/**
 * 日付を YYYYMMDD 形式にフォーマット（ファイル名用）
 */
function formatDateCompact(date) {
  var d = new Date(date);
  var year = d.getFullYear();
  var month = ('0' + (d.getMonth() + 1)).slice(-2);
  var day = ('0' + d.getDate()).slice(-2);
  return year + month + day;
}

/**
 * 設定値のテスト — セットアップ後に手動で実行してください
 */
function testConfiguration() {
  var results = [];
  var allPassed = true;

  // --- 設定値の存在チェック ---
  results.push('AI_PROVIDER: ' + CONFIG.AI_PROVIDER);

  var checks = [
    { key: 'DRIVE_FOLDER_ID', placeholder: 'ここにフォルダIDを入力' },
    { key: 'PROCESSED_FOLDER_ID', placeholder: 'ここに処理済みフォルダIDを入力' },
    { key: 'AIRTABLE_PAT', placeholder: 'ここにAirtable PATを入力' },
    { key: 'AIRTABLE_BASE_ID', placeholder: 'ここにベースIDを入力' },
    { key: 'NOTIFICATION_EMAIL', placeholder: 'ここにメールアドレスを入力' }
  ];

  // 選択されたAIプロバイダーのAPIキーをチェック
  if (CONFIG.AI_PROVIDER === 'gemini') {
    checks.push({ key: 'GEMINI_API_KEY', placeholder: 'ここにGemini APIキーを入力' });
  } else {
    checks.push({ key: 'CLAUDE_API_KEY', placeholder: 'ここにClaude APIキーを入力' });
  }

  checks.forEach(function(check) {
    var value = CONFIG[check.key];
    if (!value || value === check.placeholder) {
      results.push('FAIL: ' + check.key + ' が未設定です');
      allPassed = false;
    } else {
      results.push('PASS: ' + check.key + ' が設定済みです');
    }
  });

  // --- Google Drive接続テスト ---
  try {
    var folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
    results.push('PASS: アップロードフォルダにアクセスできました（' + folder.getName() + '）');
  } catch (e) {
    results.push('FAIL: アップロードフォルダにアクセスできません — ' + e.message);
    allPassed = false;
  }

  try {
    var processedFolder = DriveApp.getFolderById(CONFIG.PROCESSED_FOLDER_ID);
    results.push('PASS: 処理済みフォルダにアクセスできました（' + processedFolder.getName() + '）');
  } catch (e) {
    results.push('FAIL: 処理済みフォルダにアクセスできません — ' + e.message);
    allPassed = false;
  }

  // --- Drive API Advanced Service テスト ---
  try {
    Drive.Files.list({ maxResults: 1 });
    results.push('PASS: Drive API Advanced Serviceが有効です');
  } catch (e) {
    results.push('FAIL: Drive API Advanced Serviceが無効です。SETUP.mdの手順6を確認してください — ' + e.message);
    allPassed = false;
  }

  // --- AI API接続テスト ---
  if (CONFIG.AI_PROVIDER === 'gemini') {
    try {
      var geminiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/'
        + CONFIG.GEMINI_MODEL + ':generateContent?key=' + CONFIG.GEMINI_API_KEY;
      var response = UrlFetchApp.fetch(geminiUrl, {
        method: 'post',
        headers: { 'Content-Type': 'application/json' },
        payload: JSON.stringify({
          contents: [{ parts: [{ text: 'こんにちは' }] }],
          generationConfig: { maxOutputTokens: 16 }
        }),
        muteHttpExceptions: true
      });
      var code = response.getResponseCode();
      if (code === 200) {
        results.push('PASS: Gemini APIに接続できました');
      } else {
        results.push('FAIL: Gemini APIエラー（HTTP ' + code + '）— APIキーを確認してください');
        allPassed = false;
      }
    } catch (e) {
      results.push('FAIL: Gemini APIに接続できません — ' + e.message);
      allPassed = false;
    }
  } else {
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
          max_tokens: 16,
          messages: [{ role: 'user', content: 'こんにちは' }]
        }),
        muteHttpExceptions: true
      });
      var code = response.getResponseCode();
      if (code === 200) {
        results.push('PASS: Claude APIに接続できました');
      } else {
        results.push('FAIL: Claude APIエラー（HTTP ' + code + '）— APIキーを確認してください');
        allPassed = false;
      }
    } catch (e) {
      results.push('FAIL: Claude APIに接続できません — ' + e.message);
      allPassed = false;
    }
  }

  // --- Airtable接続テスト ---
  try {
    var url = 'https://api.airtable.com/v0/' + CONFIG.AIRTABLE_BASE_ID + '/' + encodeURIComponent(CONFIG.AIRTABLE_TABLE_NAME) + '?maxRecords=1';
    var response = UrlFetchApp.fetch(url, {
      headers: {
        'Authorization': 'Bearer ' + CONFIG.AIRTABLE_PAT
      },
      muteHttpExceptions: true
    });
    var code = response.getResponseCode();
    if (code === 200) {
      results.push('PASS: Airtableに接続できました');
    } else {
      results.push('FAIL: Airtableエラー（HTTP ' + code + '）— PAT・ベースID・テーブル名を確認してください');
      allPassed = false;
    }
  } catch (e) {
    results.push('FAIL: Airtableに接続できません — ' + e.message);
    allPassed = false;
  }

  // --- 結果出力 ---
  var summary = allPassed ? '全テストPASS — セットアップ完了です！' : '一部テストが失敗しています。上記のFAIL項目を修正してください。';
  results.push('');
  results.push('===== ' + summary + ' =====');

  var output = results.join('\n');
  console.log(output);
  return output;
}
