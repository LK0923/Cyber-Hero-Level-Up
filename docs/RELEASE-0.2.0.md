# 我持續升級 0.2.0 · 事件題庫

2026-12-31　[遊戲首頁](https://cyber-hero-level-up.web.app/play?v=incident-0.2.0)　[加入對戰](https://cyber-hero-level-up.web.app/online/)　[建立場次](https://cyber-hero-level-up.web.app/admin)

## 給玩家和主辦人

- 首頁有藍紫法術軌跡、光點和匯聚的電弧。左上角的暫停鍵只控制首頁特效。裝置設定「減少動態效果」時預設暫停。
- 試玩預設「事件題庫」，可切換「經典題庫」。各十題，支援繁中、英文、泰文、印尼文。首次離線使用前，先連線點試玩，回首頁確認「十關可離線玩」。
- 答對後點放大鏡或整張縮圖查看卡面和安全建議。點 ×、背景或按 Esc 返回原題。十關戰報的已獲得卡片也可放大。
- 正式對戰由管理員開場時選題庫。已建立的場次維持原題庫，所有語言共用同一答案順序。匯出加上題庫欄，方便區分不同版本的成績。若舊頁面不支援新題庫，先重新載入再加入。

## 事件取材

以下為公開通報的手法，已改寫成虛構辦公室情境。遊戲內沒有列出涉事公司或真實人物。題目用於安全決策練習，不重現事件細節。

|關卡|練習重點|教材依據|
|---|---|---|
|1、5、9|假帳單誘導回電、冒充技術支援、遠端存取與資料保護|[2026-05-26 遠端支援冒名通報](https://www.ic3.gov/CSA/2026/260526.pdf)|
|2、3|外洩密碼重用、未預期的 USB 裝置|經典題延伸情境，並非特定事件|
|4|在真正的登入入口輸入別人提供的裝置碼，仍可能授權陌生裝置|[2026-05-21 裝置碼釣魚通報](https://www.ic3.gov/PSA/2026/PSA260521)|
|6|掃碼後從電腦轉到手機的假登入頁|[2026-01-08 QR 釣魚通報](https://www.ic3.gov/CSA/2026/260108.pdf)|
|7|假驗證和假更新誘導執行指令|[2026-07-30 TWCERT/CC 警訊](https://www.twcert.org.tw/newepaper/cp-146-11067-5d2f9-3.html)|
|8|會議工具要求過多信箱權限|[2026-09-01 授權釣魚通報](https://www.ic3.gov/PSA/2026/PSA260901)|
|10|仿冒語音提出緊急付款要求|[2026-10-15 AI 語音仿冒通報](https://www.ic3.gov/PSA/2026/PSA261015-3)與[匯款資料獨立覆核建議](https://www.ic3.gov/CrimeInfo/BEC)|

## 工程紀錄

1. 先查圖譜，再從現行入口追蹤。前版圖譜指向已退役的 EventApp，正式對戰實際使用 Spaces。已移除舊活動表單、前端計分與補傳服務、假排行榜、舊入口專用測試、廢棄文案與衍生切圖。共刪除 98 個受版本控制的檔案，約 21 MiB。這是工作樹減量，舊素材原本就沒有進正式下載包。母版、現用圖集、卡面及歷史雲端資料均保留。要查舊補傳格式可讀取 Git 版本 337d8bb。不要在正式站重啟舊版補傳。
2. 題庫配對以不可變版本識別碼為準。新場保存 bank 與 key，無 bank 的舊場按 classic 處理。新增題庫或更動答案排列時要另建版本，保留已開場的題目。升版先部署相容後端，再部署前端。新舊版本不符時拒絕入場或送答，避免錯計。
3. 首頁特效以 Canvas 繪製，限制約 30 fps 和兩倍像素密度，離開頁面即釋放動畫和尺寸監聽。短螢幕須保留控制列高度。用 320 × 568 和橫向 667 × 375 檢查碰撞，不能只看桌面。
4. 放大視窗使用原卡圖和原生 dialog。關卡答案和進度留在 useQuest，點卡不會送答或觸發下一關。
5. 本機 Graphify 的 HTML、JSON 和分析報告位於 graphify-out。此目錄含本機索引，維持排除 Git 與 Hosting。下方關係圖可由 GitHub 直接查看。

```mermaid
flowchart LR
  Main[main.jsx] --> App[App.jsx]
  Main --> Spaces[Spaces.jsx]
  App --> Magic[HomeMagic]
  App --> Quest[useQuest]
  Spaces --> Quest
  Quest --> Content[gameContent]
  Content --> Classic[四語經典題]
  Content --> Cases[incidents.js]
  Cases --> Banks[banks.mjs]
  Spaces --> API[battleApi]
  API --> Battle[functions/index.mjs]
  Battle --> Banks
  Battle --> DB[(場次與成績)]
  App --> Zoom[SkillCard]
  Zoom --> Sheet[Sheet]
  Report[PracticeReport] --> Sheet
```

## 驗證範圍

本機 lint、64 項測試、雙建置與 73 個離線項目檢查通過。Chrome 和 WebKit 驗證兩套題庫各十關、卡片放大與返回、戰報複習和首頁動態。Chrome 另驗四語、減少動畫和斷網十關。Firebase 模擬器驗證 500 位玩家與 5,000 次作答、同場隔離、版本不符、事件題庫滿分與續玩、管理員開場及兩種匯出。這不是正式環境 500 人負載測試，WebKit 模擬也不涵蓋實機安裝。

## 正式站

已更新 battle 與 Hosting。快取版本為 `a019177ccea4bf89`。七項入口與資產和本機產物一致，未登入管理清單、匯出均回傳 401，錯誤配對格式回傳 400。正式站 WebKit 完成兩套題庫、二十次放大、戰報與首頁動畫驗證，Chrome 從 9 個快取項目補到 73 個並離線完成事件題庫。未用正式員工資料開場。
