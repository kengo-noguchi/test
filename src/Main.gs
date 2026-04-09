/**
 * 契約書PDF自動転記システム — メイン処理
 */

/**
 * メイン処理: 未処理の契約書PDFを検出し、解析・転記する
 * 10分間隔のトリガーから呼び出される
 */
function processNewContracts() {
  logInfo('===== 契約書自動転記 開始 =====');

  var pdfs;
  try {
    pdfs = getUnprocessedPdfs();
  } catch (e) {
    logError('PDFファイル取得に失敗', e);
    sendErrorNotification('(フォルダアクセス)', e.message);
    return;
  }

  if (pdfs.length === 0) {
    logInfo('未処理のPDFはありません');
    return;
  }

  logInfo('未処理PDF: ' + pdfs.length + '件（最大' + CONFIG.MAX_FILES_PER_RUN + '件処理）');
  var processCount = Math.min(pdfs.length, CONFIG.MAX_FILES_PER_RUN);

  for (var i = 0; i < processCount; i++) {
    var file = pdfs[i];
    var fileName = file.getName();
    logInfo('--- 処理開始 (' + (i + 1) + '/' + processCount + '): ' + fileName + ' ---');

    try {
      processSingleContract(file);
    } catch (e) {
      logError('処理失敗: ' + fileName, e);
      sendErrorNotification(fileName, e.message);
      // 失敗したファイルはスキップして次へ（次回再試行される）
    }
  }

  logInfo('===== 契約書自動転記 完了 =====');
}

/**
 * 1件の契約書PDFを処理
 * @param {GoogleAppsScript.Drive.File} file - PDFファイル
 */
function processSingleContract(file) {
  var fileId = file.getId();
  var fileName = file.getName();

  // --- サイズチェック ---
  if (file.getSize() > CONFIG.MAX_PDF_SIZE) {
    throw new Error('ファイルサイズが上限（10MB）を超えています: ' + Math.round(file.getSize() / 1024 / 1024) + 'MB');
  }

  // --- Step 1: テキスト抽出 ---
  logInfo('Step 1: テキスト抽出中...');
  var text = extractTextFromPdf(fileId);

  // --- Step 2: AI解析 ---
  logInfo('Step 2: ' + CONFIG.AI_PROVIDER.toUpperCase() + ' APIで契約内容を解析中...');
  var claudeResult = analyzeContract(text);
  logInfo('AI解析結果: ' + JSON.stringify(claudeResult));

  // --- Step 3: 管理No採番 ---
  logInfo('Step 3: 管理No採番中...');
  var managementNo = getNextManagementNumber();
  logInfo('管理No: ' + managementNo);

  // --- Step 4: 契約書名を生成 ---
  var startDate = claudeResult.start_date ? formatDateCompact(claudeResult.start_date) : formatDateCompact(new Date());
  var counterparty = claudeResult.contract_counterparty || '不明';
  var contractType = claudeResult.contract_type || 'その他';
  // 契約種別に「契約」がついていない場合は「契約書」を、ついている場合は「書」を付加
  var contractTypeSuffix = contractType.indexOf('契約') !== -1 ? '書' : '契約書';
  var contractDocName = managementNo + '_' + counterparty + '御中_' + contractType + contractTypeSuffix + '_' + startDate;
  logInfo('契約書名: ' + contractDocName);

  // --- Step 5: Airtable書き込み ---
  logInfo('Step 5: Airtableにレコード作成中...');
  var driveUrl = 'https://drive.google.com/file/d/' + fileId + '/view';
  var fields = buildAirtableFields(managementNo, contractDocName, claudeResult, driveUrl);
  createAirtableRecord(fields);

  // --- Step 6: PDFリネーム（Airtable成功後のみ実行） ---
  logInfo('Step 6: PDFリネーム中...');
  renameFile(fileId, contractDocName + '.pdf');

  // --- Step 7: 処理済みフォルダへ移動 ---
  logInfo('Step 7: 処理済みフォルダへ移動中...');
  moveToProcessedFolder(fileId);

  logInfo('処理完了: ' + contractDocName);
}

/**
 * 10分間隔のタイマートリガーを設定
 * 初回セットアップ時に1回だけ手動実行してください
 */
function setupTrigger() {
  // 既存のトリガーを確認
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processNewContracts') {
      logInfo('既存のトリガーを削除します');
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  // 新しいトリガーを作成
  ScriptApp.newTrigger('processNewContracts')
    .timeBased()
    .everyMinutes(10)
    .create();

  logInfo('10分間隔のトリガーを設定しました');
}

/**
 * トリガーを削除（一時停止したい場合に実行）
 */
function removeTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  var removed = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processNewContracts') {
      ScriptApp.deleteTrigger(triggers[i]);
      removed++;
    }
  }
  logInfo('トリガーを' + removed + '件削除しました');
}

/**
 * AIプロバイダーに応じて契約書を解析する
 * CONFIG.AI_PROVIDER の値で Claude / Gemini を切り替え
 * @param {string} text - OCRで抽出した契約書テキスト
 * @return {Object} 抽出された契約情報
 */
function analyzeContract(text) {
  if (CONFIG.AI_PROVIDER === 'gemini') {
    return analyzeContractWithGemini(text);
  }
  return analyzeContractWithClaude(text);
}
