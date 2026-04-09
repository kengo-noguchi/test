/**
 * 契約書PDF自動転記システム — 設定ファイル
 *
 * 【重要】下記の設定値をご自身の環境に合わせて入力してください。
 * 設定方法の詳細は SETUP.md を参照してください。
 */

var CONFIG = {

  // ========== Google Drive ==========
  // 契約書PDFをアップロードするフォルダのID
  // フォルダURLの末尾の文字列: https://drive.google.com/drive/folders/【ここがID】
  DRIVE_FOLDER_ID: 'ここにフォルダIDを入力',

  // 処理済みPDFの移動先フォルダのID
  PROCESSED_FOLDER_ID: 'ここに処理済みフォルダIDを入力',

  // ========== AI プロバイダー選択 ==========
  // 'claude' または 'gemini' を指定
  AI_PROVIDER: 'claude',

  // ========== Claude API（AI_PROVIDER が 'claude' の場合）==========
  // Anthropic APIキー（sk-ant-で始まる文字列）
  CLAUDE_API_KEY: 'ここにClaude APIキーを入力',

  // 使用するClaudeモデル
  CLAUDE_MODEL: 'claude-sonnet-4-20250514',

  // ========== Gemini API（AI_PROVIDER が 'gemini' の場合）==========
  // Google AI Studio APIキー（AIzaで始まる文字列）
  GEMINI_API_KEY: 'ここにGemini APIキーを入力',

  // 使用するGeminiモデル
  GEMINI_MODEL: 'gemini-2.5-flash',

  // ========== Airtable ==========
  // Airtable Personal Access Token（patで始まる文字列）
  AIRTABLE_PAT: 'ここにAirtable PATを入力',

  // AirtableベースID（appで始まる文字列）
  // AirtableのURL: https://airtable.com/【ここがベースID】/...
  AIRTABLE_BASE_ID: 'ここにベースIDを入力',

  // Airtableテーブル名
  AIRTABLE_TABLE_NAME: '契約書管理',

  // ========== 通知 ==========
  // エラー発生時の通知先メールアドレス
  NOTIFICATION_EMAIL: 'ここにメールアドレスを入力',

  // ========== 自社グループ ==========
  // 自社グループの会社名（法人格を除く）
  // AIが契約相手を特定する際、ここに含まれる会社は除外されます
  OWN_COMPANY_NAMES: [
    'HundReds',
    'クロスクルーシブパートナーズ'
  ],

  // ========== 契約書種類の選択肢 ==========
  CONTRACT_TYPES: [
    '秘密保持契約',
    '業務委託契約',
    '売買契約',
    'ライセンス契約',
    '賃貸借契約',
    '雇用契約',
    'その他'
  ],

  // ========== 契約状態の選択肢 ==========
  CONTRACT_STATUSES: [
    '契約中',
    '終了',
    '更新待ち',
    '解約済み'
  ],

  // ========== 処理設定 ==========
  // 1回の実行で処理する最大ファイル数（GAS 6分制限対策）
  MAX_FILES_PER_RUN: 3,

  // PDFの最大サイズ（バイト）— 10MB
  MAX_PDF_SIZE: 10 * 1024 * 1024
};
