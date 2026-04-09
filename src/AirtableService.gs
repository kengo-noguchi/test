/**
 * 契約書PDF自動転記システム — Airtable連携
 */

/**
 * Airtableの既存レコードから次の管理No（YYYY-NNNNN）を取得
 * @return {string} 次の管理No（例: "2026-00001"）
 */
function getNextManagementNumber() {
  var fieldName = '契約書管理No（ユニークNo）';
  var url = 'https://api.airtable.com/v0/' + CONFIG.AIRTABLE_BASE_ID + '/'
    + encodeURIComponent(CONFIG.AIRTABLE_TABLE_NAME)
    + '?fields%5B%5D=' + encodeURIComponent(fieldName)
    + '&sort%5B0%5D%5Bfield%5D=' + encodeURIComponent(fieldName)
    + '&sort%5B0%5D%5Bdirection%5D=desc'
    + '&maxRecords=1';

  var response = UrlFetchApp.fetch(url, {
    headers: { 'Authorization': 'Bearer ' + CONFIG.AIRTABLE_PAT },
    muteHttpExceptions: true
  });

  if (response.getResponseCode() !== 200) {
    throw new Error('Airtable管理No取得エラー（HTTP ' + response.getResponseCode() + '）: ' + response.getContentText());
  }

  var data = JSON.parse(response.getContentText());
  var currentYear = new Date().getFullYear().toString();

  if (data.records && data.records.length > 0) {
    var lastNo = data.records[0].fields[fieldName];
    if (lastNo) {
      // "YYYY-NNNNN" 形式からパース
      var parts = lastNo.split('-');
      var year = parts[0];
      var seq = parseInt(parts[1], 10);

      if (year === currentYear) {
        // 同じ年なら連番を+1
        var nextSeq = ('00000' + (seq + 1)).slice(-5);
        return currentYear + '-' + nextSeq;
      }
    }
  }

  // レコードなし or 年が変わった場合
  return currentYear + '-00001';
}

/**
 * Airtableにレコードを作成
 * @param {Object} fields - フィールド名と値のマッピング
 * @return {Object} 作成されたレコード
 */
function createAirtableRecord(fields) {
  var url = 'https://api.airtable.com/v0/' + CONFIG.AIRTABLE_BASE_ID + '/'
    + encodeURIComponent(CONFIG.AIRTABLE_TABLE_NAME);

  var response = UrlFetchApp.fetch(url, {
    method: 'post',
    headers: {
      'Authorization': 'Bearer ' + CONFIG.AIRTABLE_PAT,
      'Content-Type': 'application/json'
    },
    payload: JSON.stringify({
      records: [{ fields: fields }]
    }),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  if (code !== 200) {
    throw new Error('Airtableレコード作成エラー（HTTP ' + code + '）: ' + response.getContentText());
  }

  var result = JSON.parse(response.getContentText());
  logInfo('Airtableレコード作成完了: ' + fields['契約書管理No（ユニークNo）']);
  return result.records[0];
}

/**
 * Claude解析結果からAirtableのフィールドマッピングを構築
 * @param {string} managementNo - 管理No
 * @param {string} contractDocName - 契約書名
 * @param {Object} claudeResult - Claude解析結果
 * @param {string} driveUrl - Google DriveのファイルURL
 * @return {Object} Airtableフィールド
 */
function buildAirtableFields(managementNo, contractDocName, claudeResult, driveUrl) {
  var now = new Date().toISOString();

  var fields = {
    '契約書管理No（ユニークNo）': managementNo,
    '契約書名': contractDocName,
    '契約相手': claudeResult.contract_counterparty || '',
    '契約書種類': claudeResult.contract_type || '',
    '契約開始日': claudeResult.start_date || '',
    '契約終了日（初回）': claudeResult.end_date_initial || '',
    '自動更新文言の有無': claudeResult.auto_renewal || '',
    '反社条項': claudeResult.anti_social_clause || '',
    '契約状態': claudeResult.contract_status || '',
    '契約書URL（Google Drive）': driveUrl,
    '登録日時': now,
    '更新日時': now
  };

  // null でないフィールドのみ追加
  if (claudeResult.amount != null) {
    fields['金額'] = claudeResult.amount;
  }
  if (claudeResult.end_date_renewed) {
    fields['契約終了日（更新後）'] = claudeResult.end_date_renewed;
  }
  if (claudeResult.auto_renewal_period) {
    fields['自動更新期間（有る場合）'] = claudeResult.auto_renewal_period;
  }

  return fields;
}
