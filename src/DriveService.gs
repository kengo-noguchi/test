/**
 * 契約書PDF自動転記システム — Google Drive操作
 */

/**
 * 監視フォルダ内の未処理PDFファイル一覧を取得
 * @return {GoogleAppsScript.Drive.File[]} PDFファイルの配列
 */
function getUnprocessedPdfs() {
  var folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
  var files = folder.getFilesByType(MimeType.PDF);
  var pdfList = [];
  while (files.hasNext()) {
    pdfList.push(files.next());
  }
  return pdfList;
}

/**
 * PDFからテキストを抽出（Google Drive OCR使用）
 * @param {string} fileId - PDFのファイルID
 * @return {string} 抽出されたテキスト
 */
function extractTextFromPdf(fileId) {
  var tempDoc = null;
  try {
    // Drive API Advanced ServiceでPDFをGoogle Docsに変換（OCR）
    var resource = {
      title: '_temp_ocr_' + new Date().getTime(),
      mimeType: MimeType.GOOGLE_DOCS
    };
    var option = {
      ocr: true,
      ocrLanguage: 'ja'
    };
    tempDoc = Drive.Files.copy(resource, fileId, option);

    // 変換されたGoogle Docsからテキストを取得
    var doc = DocumentApp.openById(tempDoc.id);
    var text = doc.getBody().getText();

    if (!text || text.trim().length === 0) {
      throw new Error('OCRでテキストを抽出できませんでした');
    }

    logInfo('テキスト抽出完了: ' + text.length + '文字');
    return text;
  } finally {
    // 一時的に作成したGoogle Docsを削除
    if (tempDoc && tempDoc.id) {
      try {
        DriveApp.getFileById(tempDoc.id).setTrashed(true);
      } catch (e) {
        logError('一時ファイルの削除に失敗', e);
      }
    }
  }
}

/**
 * ファイルをリネーム
 * @param {string} fileId - ファイルID
 * @param {string} newName - 新しいファイル名（拡張子含む）
 */
function renameFile(fileId, newName) {
  var file = DriveApp.getFileById(fileId);
  file.setName(newName);
  logInfo('ファイルリネーム完了: ' + newName);
}

/**
 * ファイルを処理済みフォルダへ移動
 * @param {string} fileId - ファイルID
 */
function moveToProcessedFolder(fileId) {
  var file = DriveApp.getFileById(fileId);
  var processedFolder = DriveApp.getFolderById(CONFIG.PROCESSED_FOLDER_ID);
  var currentParents = file.getParents();

  // 処理済みフォルダに追加
  processedFolder.addFile(file);

  // 元のフォルダから削除
  while (currentParents.hasNext()) {
    var parent = currentParents.next();
    parent.removeFile(file);
  }

  logInfo('処理済みフォルダへ移動完了: ' + file.getName());
}
