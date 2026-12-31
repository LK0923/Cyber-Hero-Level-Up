# 對戰時空與 PWA 圖示實作計畫

battle-spaces-v1 單場規劃 500 人，使用金邊盾圖示。發布狀態見 [版本紀錄](RELEASE-battle-spaces-v1.md)。範圍為非同步闖關、同場排名與成績管理，未包含即時玩家對打。

## 現況與相容性

- src/main.jsx 以 event 模式分隔舊活動入口。src/hooks/useQuest.js 依答對題數計分，支援錯題重練。新流程沿用目前遊戲體驗。
- firestore.rules 使用單一 appConfig/eventStatus，依傳入的 completedAt 判斷時段。src/services/gameService.js 有全域成績、離線補傳及 CSV。新場次另建集合，不自動匯入舊成績或補傳佇列。
- firebase.json 允許同源 API 與 Google 登入所需網域，scripts/check-public.mjs 防止公開包混入活動內容。維持試玩隔離，為對戰與管理入口各設建置檢查，保留舊入口與舊資料存取規則。

## 核定流程

1. 首頁顯示「試玩」和「加入對戰時空」。試玩免登入、離線可玩、不上榜。正式場需連線。管理入口另設 /admin。
2. 管理員以 Google 登入。首位管理員由後端核對已驗證的 Google 電子郵件，其他管理員可用 Firebase UID 授權。禁止自行註冊升權。部署帳號與遊戲權限分開管理。
3. 建立場次時輸入名稱、開始及結束時間，預設 Asia/Taipei，儲存 UTC。可同時開多場。提供複製配對碼與 QR，掃碼僅預填配對碼。手動停場立即停止新加入。
4. 系統隨機產生 6 位數字，例如 123456，接受貼上、全形數字和前導零。後端以交易保留唯一碼，衝突重試，失敗不建場。封存後保留碼的占用紀錄。上限一百萬組，接近上限前擴至 8 位。限制錯誤嘗試頻率，未通過驗證不顯示場次名單。
5. 玩家輸入配對碼、代號、暱稱。代號當文字，去首尾空白並保留大小寫和前導零。同場同代號僅一筆，以原瀏覽器的 HttpOnly 參賽憑證續玩，不支援跨裝置續玩。暱稱可重複，以隨機識別碼區別。代號不出現在榜單、網址、分析紀錄或其他玩家可讀資料。
6. 伺服器在加入交易確認場次開放且開始時間 ≤ 現在 < 結束時間。不得以手機時間、預先開啟表單或舊連結繞過。已加入者可在截止後 10 分鐘內完成原局，不得另開局。斷線重送仍檢查期限，畫面明示尚未送達。
7. 正式局保存當場的答案鍵與順序，逐題由後端驗證、記錄首次答案並計分。10 題每題 10 分，重送不得重計，錯題練習不改正式分數。試玩題庫可離線取得，如需正式考核另設未公開題庫。
8. 勇者榜只讓同場成員查看，顯示名次、暱稱、分數與耗時。依分數降序、耗時升序，同分同耗時並列。管理員可按場查看已加入、進行中、已完成和逾時名單，搜尋代號並匯出全場或篩選結果。
9. 匯出優先 XLSX，代號及暱稱明確寫為文字，避免公式執行與前導零遺失。欄位含場次 ID、名稱、代號、暱稱、狀態、答對數、分數、名次、加入與完成時間、耗時及時區。未完賽分數留空。無預載名冊時無法列出未加入者。

## 本機驗證

1. 執行 `npm ci`、`npm ci --prefix functions`、`npm run lint`、`npm test`、`npm run build`。Node 22 是雲端目標，本機驗證使用 Node 26。
2. 執行 `node scripts/local-spaces.mjs` 產生只供本機使用的設定，再啟動 `npx firebase-tools emulators:start --config firebase.local.json --project demo-battle --only hosting,functions,auth,firestore`。不要改成正式專案。
3. 另開終端執行 `node functions/seed-demo.mjs`，取得一小時示範場次。前往 [本機管理](http://127.0.0.1:5050/admin) 使用模擬 Google 帳號 manager@example.test，從 [首頁](http://127.0.0.1:5050/) 加入。模擬器重啟後須重新建立資料。使用虛構工號。
4. `node functions/emulate.mjs` 對本機 Firestore 執行 500 人、5,000 答案測試，包含代號競爭、跨場隔離、關場、七天截止和匯出結果。這項測試直接呼叫處理函式，不包含正式 HTTP、冷啟動和網路負載。
5. 此版已用 Chrome 驗證後台開場、QR 顯示、下載 XLSX 與 CSV、前導零、兩題後重載續玩、十題結算、榜單與離線試玩進入第一關。未實測實機安裝升級或正式管理員完成 Google 登入。

## 資料與權限

- 管理員使用 Google 登入。後端要求經驗證的 Google 身分，首位帳號設定在未納入 Git 的 functions/.env.cyber-hero-level-up 的 BATTLE_OWNER_EMAIL。其他授權可由受信任的管理端設定 battleAdmins/{uid} 或 battleAdmin claim。前端無自行升權入口。
- 玩家以同源 HttpOnly、SameSite=Strict 的 __session 隨機憑證識別，正式環境要求 HTTPS。避免同公司出口 IP 觸及 [Firebase Auth 每 IP 開戶限制](https://firebase.google.com/docs/auth/limits)。[Hosting 僅轉送 __session](https://firebase.google.com/docs/hosting/manage-cache)。同場每瀏覽器一人，清除網站資料將失去續玩權。工號為自報，不能證明本人。
- reservedCodes 永久保留配對碼。battleSpaces/{code} 保存時段與題組答案，members 保存代號、暱稱與作答，identities 交易鎖定代號。後端按需投影榜單，只回傳暱稱、隨機識別碼、分數、耗時和排名。禁止用戶端直接存取新集合。每個憑證每分鐘最多十次加入、續玩及查榜請求。
- 每日排程清理截止超過 90 天的場次及子集合、超過 90 天的操作紀錄與超過一天的嘗試計數。模擬器未驗證雲端排程。正式上線前要檢查排程、備份政策和清理告警。
- 試玩與 online 分開建置。Service Worker 只快取試玩資源。活動 API 禁止快取，與舊活動資料及待補傳佇列隔離。

## 上線設定

- 已採用 Blaze。對戰服務位於 us-central1，Firestore 為 nam5。全專案預算僅通知，兩個運算服務的支出上限分別計算。支出上限不涵蓋 Hosting 和 Firestore。
- 先發布 Google 登入及 battle、expireSpaces，再上傳 Hosting。正式站執行 `node scripts/verify-spaces.mjs` 核對入口、靜態資源與拒絕未授權要求。異常時可回復 Hosting 的前次版本，保留成績。
- 試玩按下後下載完整離線資源。正式場次不預載試玩全包。榜單每個後端實例最多快取 15 秒。每次查榜仍驗證場次成員資格，自己的成績立即顯示。
