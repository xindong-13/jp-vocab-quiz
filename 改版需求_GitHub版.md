# 日文單字選擇題 App：改版成 GitHub Pages 版（2026/12/7）

> 給 Claude Code：請依這份文件改版這個資料夾的 App（`index.html`）。
> 使用者是台灣學生，介面和說明一律用**繁體中文（台灣用語）**。
> **一次只做一個階段**：做完 → 自己測試 → commit → 一步一步教使用者在手機／平板上確認 → 使用者說 OK 才進下一階段。
> 有不清楚的地方先問使用者，不要自己加大功能。原本的規格在 `程式需求.md`、`動詞變化練習_需求.md`，改版不能破壞既有功能。

---

## 0. 現況（先讀懂再動手）

- `index.html` 單一檔案（約 2300 行），目前發布成 **Claude artifact** 使用。
- 儲存層 `Store`：`inClaude = !!(window.claude && window.claude.use)`；在 Claude 裡用 `window.claude.use('db')` 存雲端（單字、作答紀錄 days、settings，以及 ext 集合 conj／pairs／cards），另外用 localStorage（`jpq-cache-v1`、`jpq-pending-v1`、`jpq-ext-v1`）當快取。不在 Claude 裡就只有 localStorage，**裝置之間不會同步**。
- 已有：CSV 匯入（選檔＋貼上）、四種題型、動詞變化、自他動詞、自訂練習題、匯出／匯入備份（JSON）、日文語音（`speechSynthesis`）。
- Git remote：`https://github.com/xindong-13/jp-vocab-quiz.git`（**public repo**），GitHub Pages **還沒開**。
- 資料夾裡有 `日文單字備份_2026-11-02.json`（使用者真實資料，未追蹤）→ **不能 commit**。

**參考實作：`D:\Projects\每日任務`**（同一位使用者的 App，已經在 GitHub Pages＋手機主畫面＋Supabase 同步上線）。先讀它的 `CLAUDE.md`，以下這些照它的做法：
- `manifest.json`、`sw.js`（cache-then-network，用版本號清快取）、`bump-version.ps1`、`.nojekyll`、`icons/`（含 apple-touch-icon、maskable）
- 雲端同步：`sbFetch`／`pushNow`／`mergeStates`／`syncSql()`，用 PostgREST HTTP API（不用 Supabase client library），兩台裝置用**配對碼**配對（不是登入）
- `.gitignore`：擋 `*.json`（`!manifest.json` 例外）和 `backups/`
- **金鑰規則**：Supabase URL、anon key、配對碼都由使用者在 App 的設定頁輸入，存在 localStorage，**絕對不能寫進 repo**。commit 前用 grep 檢查（見每日任務 CLAUDE.md 的指令）。

---

## 階段 1：GitHub Pages＋可加到主畫面

1. 加 `manifest.json`、`sw.js`、`.nojekyll`、icon（可沿用現有 `app-icon.png` 產生各尺寸）、版本號腳本（照每日任務的 `bump-version.ps1`）。`file://` 開啟時不註冊 service worker。
2. `.gitignore` 加 `*.json`（`!manifest.json`、`!單字檔/index.json` 例外）。
3. 不在 Claude 裡時照樣用 localStorage 正常運作；**在 Claude artifact 裡的行為不要改壞**（過渡期兩邊都要能用）。
4. push 後，一步一步教使用者開 GitHub Pages，給網址：預計 `https://xindong-13.github.io/jp-vocab-quiz/`
5. 教使用者在 iPhone／iPad（Safari → 分享 → 加入主畫面）和 Android（Chrome → 安裝）加到主畫面。
6. **資料搬家**：教使用者在 Claude artifact 版按「💾 備份 → 下載備份檔／複製備份文字」，再到新網址「匯入備份」。確認單字數、作答紀錄、動詞變化等都在。

**過關**：手機和平板都能從主畫面打開，飛航模式下還能練習；舊資料都搬過來了。

## 階段 2：Supabase 雲端同步（手機、平板、電腦共用一份資料）

1. 用每日任務**已經在用的 Supabase 專案**，新開一張表（例如 `jpq_sync`，結構參考每日任務的 `daily_sync`）。在設定頁顯示要貼到 SQL editor 的 SQL（照 `syncSql()` 的做法）。
2. 設定頁：輸入 Supabase URL＋anon key → 產生配對碼（例如 `JQ-XXXX-XXXX-XXXX`）→ 第二台裝置輸入同一組配對碼。
3. **合併規則**（兩台裝置離線各練各的，合併後兩邊的作答都要留住）：
   - 單字身分＝「日文＋讀音」；每個字以最後修改時間為準（要在單字上記 `updatedAt`），作答次數不能因為合併而被舊資料蓋掉。
   - `days`（每天的作答紀錄）依日期合併。
   - ext（conj／pairs／cards）同樣規則。
   - 刪除用軟刪除（`archived`），避免舊裝置把刪掉的字又同步回來。
4. 沒網路時照常練，有網路時自動同步；設定頁顯示「上次同步時間」和錯誤訊息。
5. 錯誤訊息出現 `Backend error` 之類的，提示使用者：「Supabase 免費專案一週沒用會暫停，到 Dashboard 按 Restore project」。
6. 用 Node 或瀏覽器模擬兩台裝置各改不同的東西，確認合併後兩邊都留住。

**過關**：手機練 5 題、平板練 5 題，兩邊重新整理後作答紀錄都是 10 題。

## 階段 3：每天的單字檔自動匯入

使用者的日文導師（另一個 Claude Code，在 `C:\Users\User\Desktop\日文學習`）每天下課會產生 `YYYY-MM-DD_新增與錯題.csv`（格式見 `程式需求.md` 第 3 節，UTF-8 BOM，儲存格內不會有換行）。現在使用者要手動貼到手機上，改成自動：

1. repo 裡的 `單字檔/` 放 CSV，另有 `單字檔/index.json`：
   ```json
   { "files": ["2026-12-08_新增與錯題.csv", "2026-12-09_新增與錯題.csv"] }
   ```
   （GitHub Pages 不能列資料夾，所以要這個清單）
2. App 開啟時（有網路）抓 `index.json`（不要被 service worker 快取住，用 network-first 或加 `?t=時間`），把**還沒匯入過的檔案**依序匯入，套用原本的匯入規則（新字、更新、標記錯 → 熟練度歸 0）。
3. 「已匯入過的檔名」要存進同步資料，**避免平板又匯入一次**，把已經練回來的熟練度又歸 0。
4. 匯入後跳提示：「已自動匯入 2026-12-08_新增與錯題.csv：新增 12 個、標記錯 5 個」。
5. 每個字記下來源檔名（`src`），給階段 4 選範圍用。
6. 寫一個腳本 `publish-csv.ps1 <CSV路徑>`：把 CSV 複製到 `單字檔/` → 更新 `index.json` → `git add`、`commit`、`push`。導師那邊之後會用這個腳本上傳。
7. 原本的手動匯入（選檔、貼上）保留。

**過關**：在電腦執行 `publish-csv.ps1` 上傳一個測試 CSV，手機打開 App 就自動匯入，平板打開不會重複歸 0。

## 階段 4：聽寫模式（新題型）

用途：學校日文課的小考是「老師念單字，學生寫假名＋漢字」；使用者另一個弱點是「聽到／看到讀音，想不出漢字」。

1. 首頁加「🎧 聽寫」模式。範圍可選：全部／某一個匯入檔（`src`）／只練標記錯的。題數可選（10／20／全部）。
2. 每題流程：自動用日文語音念**讀音**（不顯示任何文字）→ 按鈕「再聽一次」「慢速」→ 使用者在紙上寫 → 按「看答案」顯示 讀音、日文（漢字）、中文 → 使用者自己按「⭕ 寫對」或「❌ 寫錯」。
3. 寫錯的字照原本的熟練度規則降級（同一套 level），之後選擇題也會多出。
4. 結束顯示錯的字清單，可以「只重考錯的」。
5. iOS 的語音要在使用者點擊後才能播放：第一題要有「開始」按鈕；裝置沒有日文語音時顯示提示，教使用者去設定裡下載日文語音。

**過關**：在 iPhone 上選第 8 課的檔案，10 題都能聽到正確讀音。

## 階段 5（先問使用者要不要做）：句尾開關練習

使用者讀句子時常跳過句尾（〜ません、〜たい、〜なければなりません…），導致看不懂整句。做一個四選一模式：題目是「動詞＋句尾」（例如 行かなければなりません），選項是中文意思（必須去／不想去／沒去／可以不去）。句尾清單和動詞先寫在程式內建資料裡（N5～N4 常見約 15 種句尾），動詞從題庫中詞性＝動詞的字取。**開始做之前先跟使用者確認句尾清單。**

---

## 每個階段完成後

- 執行版本號腳本（讓手機拿到新版）。
- commit 前檢查：沒有 Supabase URL／key／配對碼、沒有使用者備份 JSON。
- 更新 `CLAUDE.md`（如果還沒有，就照每日任務的格式建一份），寫上架構、同步規則、`publish-csv.ps1` 用法。
