# CLAUDE.md

給在這個 repo 工作的 Claude Code 看的說明。

## 工作慣例

- **一律用繁體中文（台灣用語）回覆使用者**，commit message 和程式註解也是。
- 使用者是台灣學生、非工程背景：不熟命令列和 git。教步驟要寫到「點哪個按鈕、畫面會出現什麼字」。範例值要明顯是佔位符，並註明「這裡要換成你的」。
- 同一位使用者的參考實作：`D:\Projects\每日任務`（GitHub Pages＋主畫面＋Supabase 同步都已上線），做法盡量一致。
- 改版計畫在 `改版需求_GitHub版.md`，**一次只做一個階段**，使用者說 OK 才進下一階段。原始規格：`程式需求.md`、`動詞變化練習_需求.md`，改版不能破壞既有功能。

## 這是什麼

日文單字選擇題 App：單一 `index.html`（CSS＋JS 都在裡面），沒有 build、沒有框架、沒有 npm。功能：CSV 匯入（選檔＋貼上）、四種單字題型、動詞變化、自他動詞、自訂練習題、匯出／匯入備份（JSON 檔＋複製文字）、日文語音。

## 兩個發布位置（過渡期兩邊都要能用）

1. **GitHub Pages**（新，2026-12 起）：`https://xindong-13.github.io/jp-vocab-quiz/`，資料存在 localStorage（`jpq-cache-v1`、`jpq-ext-v1`、`jpq-theme`）。可加到手機主畫面、可離線。
2. **Claude artifact**（舊）：slug `2f0bbc53-6d83-4fd0-ae89-dd5e9983bb12`。`inClaude = !!(window.claude && window.claude.use)` 為真時用 `window.claude.use('db')` 存雲端（`words`、`days`、`meta/settings`、`conj`／`pairs`／`cards`、`meta/ext`），另有 `jpq-pending-v1` 暫存待上傳。**不要改 `words` 的資料結構。** 要重新發布 artifact 前，先比對線上版和 git，避免蓋掉只在 artifact 上的修改。

`inClaude` 時不註冊 service worker；`<head>` 裡的 manifest／icon 連結在 artifact 裡只是 404，沒有影響。

## PWA 檔案

- `manifest.json`、`icons/`（`icon-192/512/1024`、`maskable-192/512`、`apple-touch-icon`、`favicon-64`，藍底「単」字，由 Yu Mincho Demibold 畫的）、`.nojekyll`。
- `sw.js`：network-first（先抓網路，失敗才用快取），快取名稱 `jq-vNN`。安裝後等使用者按「✨ 有新版本可以更新 → 立即更新」（`#updBar`）才接手。`file://` 開啟時不註冊。
- **注意：同一個 GitHub 帳號的所有 Pages App（每日任務、コトバ、Echo 英語…）在同一個網域 `xindong-13.github.io`，共用 localStorage 和 Cache Storage。** 所以：
  - `sw.js` 的 activate 只能刪 `jq-` 開頭的快取，不能刪別人的。
  - localStorage 的 key 一律用 `jpq-` 開頭，不能和其他 App 撞名。
- 所有路徑都要相對（`./xxx`），因為網站在子目錄 `/jp-vocab-quiz/`。

## 指令

- `bump-version.ps1`：`sw.js` 的 `jq-vNN` ＋1，同步 `index.html` 的 `APPVER`（設定頁最下面會顯示版本）。**每次改 `index.html`／`sw.js` 之後都要跑**，不然手機拿不到新版。
- `update.bat`：一鍵發布＝bump 版本 → `git add -A` → commit → push。
- `.bat`／`.ps1` 只能有 ASCII（中文會在 cmd 裡變亂碼被當指令執行）。檢查：`python -c "import io,glob; [print(f, 'ok' if not any(ord(c)>127 for c in io.open(f,encoding='utf-8').read()) else 'has non-ascii') for f in glob.glob('*.bat')+glob.glob('*.ps1')]"`

## 測試方式（沒有測試框架）

1. 把 `index.html` 裡的 `<script>` 抽出來 `node --check`；`node --check sw.js`。
2. `python -m http.server 8765 --bind 127.0.0.1` 起本機伺服器，用瀏覽器開：確認 service worker 啟用、快取有 `jq-vNN`、`manifest.json` 和 icon 都 200。
3. 用使用者的備份檔走一次「備份 → 貼上 → 檢查備份 → 確認還原」，重新整理後資料還在。
4. 關掉伺服器（curl 確認連不到）再重新整理：頁面要能打開、能作答。
5. 再 bump 一次版本、重新整理：要出現更新提示列，按「立即更新」後版本號變新、舊 `jq-` 快取被刪、其他 App 的快取還在。
6. 測完清掉 `127.0.0.1:8765` 上的 `jpq-*` localStorage 和 service worker。

## 不能進 repo 的東西（repo 會是 public）

- 使用者的備份 JSON（例如 `日文單字備份_*.json`）：`.gitignore` 擋 `*.json` 和 `backups/`，例外只有 `manifest.json`、`單字檔/index.json`。
- 之後階段 2 的 Supabase URL、anon key、配對碼：一律由使用者在 App 設定頁輸入、存在 localStorage。commit 前檢查：
  `git grep -nE "eyJhbGciOiJIUzI1NiI|https://[a-z0-9]{8,}\.supabase\.co|JQ-[A-Z2-9]{4}-" -- . ':!CLAUDE.md' ':!改版需求_GitHub版.md'`

## 已知的坑

- iPhone 下載檔案不可靠：備份請用「複製備份文字」，還原用貼上。
- localStorage 綁網域：從 artifact 換到 GitHub Pages 是全新空白的 App，資料要靠備份搬家；確認新版資料都在之後，才叫使用者刪舊的。
