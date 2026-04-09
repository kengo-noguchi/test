# 契約書PDF自動転記システム — セットアップ手順

このシステムは、Google Driveにアップロードした契約書PDFを自動的に解析し、Airtableに転記します。

## 前提条件

- Googleアカウント
- Airtableアカウント（テーブル作成済み）
- 以下のいずれか:
  - **Claude を使う場合:** Anthropicアカウント（有料APIキーが必要）
  - **Gemini を使う場合:** Google AI Studioアカウント（無料枠あり）

---

## 手順1: Google Driveにフォルダを作成

1. [Google Drive](https://drive.google.com) を開く
2. 「契約書アップロード」フォルダを新規作成
3. 「処理済み」フォルダを新規作成
4. 各フォルダのIDをメモする

**フォルダIDの確認方法:**
フォルダを開いた状態で、ブラウザのURLバーを確認します。
```
https://drive.google.com/drive/folders/XXXXXXXXXXXXXXXXXXXXX
                                       ↑ この部分がフォルダID
```

---

## 手順2: AIのAPIキーを取得

Claude と Gemini のどちらか一方を選んでください。

### 選択肢A: Claude を使う場合

1. [Anthropic Console](https://console.anthropic.com) にアクセス
2. アカウントを作成またはログイン
3. 左メニューの「API Keys」をクリック
4. 「Create Key」をクリックしてAPIキーを作成
5. 表示されたキー（`sk-ant-...` で始まる文字列）をコピーして安全な場所に保存

**注意:** APIキーは1度しか表示されません。忘れた場合は新しく作成してください。

### 選択肢B: Gemini を使う場合（無料枠あり）

1. [Google AI Studio](https://aistudio.google.com) にアクセス
2. Googleアカウントでログイン
3. 左メニューの「APIキー」または画面上部の「Get API key」をクリック
4. 「APIキーを作成」をクリック
5. 表示されたキー（`AIza...` で始まる文字列）をコピーして安全な場所に保存

---

## 手順3: Airtable Personal Access Tokenを取得

1. [Airtable Token作成ページ](https://airtable.com/create/tokens) にアクセス
2. 「Create new token」をクリック
3. 以下の設定で作成:
   - **Name:** 契約書自動転記（任意の名前）
   - **Scopes:** `data.records:read` と `data.records:write` を選択
   - **Access:** 契約書管理のベースを選択
4. 「Create token」をクリック
5. 表示されたトークン（`pat...` で始まる文字列）をコピーして保存

**AirtableベースIDの確認方法:**
Airtableでテーブルを開いた状態で、URLを確認します。
```
https://airtable.com/appXXXXXXXXXXXXXX/tblYYYYYYYY/...
                      ↑ この部分がベースID（appで始まる）
```

---

## 手順4: Google Apps Scriptプロジェクトを作成

1. [Google Apps Script](https://script.google.com) にアクセス
2. 「新しいプロジェクト」をクリック
3. プロジェクト名を「契約書自動転記」に変更（左上のタイトルをクリック）

---

## 手順5: コードをコピー

GASエディタには最初から `コード.gs` というファイルがあります。以下の手順でファイルを作成します。

### 5-1. 既存ファイルの編集
1. `コード.gs` の中身をすべて削除
2. `src/Config.gs` の内容を貼り付け
3. ファイル名を `Config` に変更（`コード.gs` を右クリック → 「名前を変更」）

### 5-2. 新しいファイルの追加
「+」ボタン（ファイル追加）→「スクリプト」を選択して、以下のファイルを作成:

| 作成するファイル名 | コピー元 |
|---|---|
| `Utils` | `src/Utils.gs` |
| `DriveService` | `src/DriveService.gs` |
| `ClaudeService` | `src/ClaudeService.gs` |
| `GeminiService` | `src/GeminiService.gs` |
| `AirtableService` | `src/AirtableService.gs` |
| `Main` | `src/Main.gs` |

※ GASエディタでは `.gs` 拡張子は自動的に付くため、ファイル名には含めないでください。

### 5-3. appsscript.jsonの編集
1. 左メニューの歯車アイコン（プロジェクトの設定）をクリック
2. 「"appsscript.json" マニフェスト ファイルをエディタで表示する」にチェックを入れる
3. エディタに戻ると `appsscript.json` が表示される
4. 内容を `src/appsscript.json` で上書き

---

## 手順6: Drive API Advanced Serviceを有効化

1. GASエディタの左メニューで「サービス」の横の「+」をクリック
2. 一覧から「Drive API」を探して選択
3. バージョンが「v2」になっていることを確認
4. 「追加」をクリック

---

## 手順7: Config.gsに設定値を入力

`Config.gs` を開いて、以下の値を入力してください:

| 設定項目 | 入力する値 |
|---|---|
| `AI_PROVIDER` | `'claude'` または `'gemini'`（使いたい方を指定） |
| `DRIVE_FOLDER_ID` | 手順1でメモした「契約書アップロード」フォルダのID |
| `PROCESSED_FOLDER_ID` | 手順1でメモした「処理済み」フォルダのID |
| `CLAUDE_API_KEY` | 手順2Aで取得したAPIキー（Claudeの場合） |
| `GEMINI_API_KEY` | 手順2Bで取得したAPIキー（Geminiの場合） |
| `AIRTABLE_PAT` | 手順3で取得したToken |
| `AIRTABLE_BASE_ID` | 手順3で確認したベースID |
| `AIRTABLE_TABLE_NAME` | Airtableのテーブル名（デフォルト: `契約書管理`） |
| `NOTIFICATION_EMAIL` | エラー通知を受け取るメールアドレス |

**注意:** `AI_PROVIDER` で選択した方のAPIキーだけ入力すればOKです。もう一方は空のままで構いません。

---

## 手順8: 設定テストを実行

1. GASエディタ上部の関数選択ドロップダウンで `testConfiguration` を選択
2. 「実行」ボタンをクリック
3. 初回は権限の承認が求められます → 「権限を確認」→ アカウントを選択 → 「許可」
4. 実行ログに結果が表示されます
5. すべて「PASS」になっていることを確認

**FAILが出た場合:**
表示されたメッセージに従って設定を修正し、再度テストしてください。

---

## 手順9: 動作確認（手動実行）

1. テスト用の契約書PDFを「契約書アップロード」フォルダにアップロード
2. 関数選択ドロップダウンで `processNewContracts` を選択
3. 「実行」をクリック
4. 以下を確認:
   - Airtableにレコードが作成されている
   - PDFがリネームされている（`管理No_相手方御中_契約種別_日付.pdf`）
   - PDFが「処理済み」フォルダに移動している

---

## 手順10: 自動実行を有効化

1. 関数選択ドロップダウンで `setupTrigger` を選択
2. 「実行」をクリック
3. これで10分おきに自動実行されます

**自動実行を停止したい場合:**
`removeTrigger` を実行してください。

---

## Airtableのカラム設定

Airtableのテーブルには以下のカラムが必要です。既存のテーブルのカラム名が一致していることを確認してください。

| カラム名 | フィールドタイプ | 備考 |
|---|---|---|
| 契約書管理No（ユニークNo） | Single line text | 自動入力 |
| 契約書名 | Single line text | 自動入力 |
| 契約相手 | Single line text | 自動入力 |
| 契約書種類 | Single select | 選択肢: 秘密保持契約, 業務委託契約, 売買契約, ライセンス契約, 賃貸借契約, 雇用契約, その他 |
| 金額 | Number | 自動入力（あれば） |
| 契約開始日 | Single line text | 自動入力 |
| 契約終了日（初回） | Single line text | 自動入力 |
| 契約終了日（更新後） | Single line text | 自動入力（あれば） |
| 自動更新文言の有無 | Single select | 選択肢: 有, 無 |
| 自動更新期間（有る場合） | Single line text | 自動入力（あれば） |
| 反社条項 | Single select | 選択肢: 有, 無 |
| 契約書（ファイル） | — | このシステムでは使用しません |
| 契約状態 | Single select | 選択肢: 契約中, 終了, 更新待ち, 解約済み |
| ステータス更新期日 | — | 手動管理 |
| 契約書URL（Google Drive） | URL | 自動入力 |
| 登録日時 | Single line text | 自動入力 |
| 更新日時 | Single line text | 自動入力 |

---

## トラブルシューティング

### よくあるエラー

**「Drive API Advanced Serviceが無効です」**
→ 手順6を再確認してください。

**「Claude APIキーが無効です」**
→ Config.gsの `CLAUDE_API_KEY` が正しいか確認してください。APIキーは `sk-ant-` で始まります。

**「Gemini APIキーが無効です」**
→ Config.gsの `GEMINI_API_KEY` が正しいか確認してください。APIキーは `AIza` で始まります。

**「Airtableエラー（HTTP 422）」**
→ Airtableのカラム名がこのドキュメントの表と完全に一致しているか確認してください。特に括弧の全角/半角に注意。

**「OCRでテキストを抽出できませんでした」**
→ PDFがスキャン画像のみの場合、OCR品質が低い可能性があります。PDFの品質を確認してください。

**メール通知が届かない**
→ 迷惑メールフォルダを確認してください。
