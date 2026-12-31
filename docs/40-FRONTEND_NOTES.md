# Frontend 遊戲開發紀錄

## 2027-01-01 · 0.2.1

[版本紀錄](RELEASE-0.2.1.md)　待答角色使用與 720 × 460 畫布相同的置中比例。場景 create 早於首幀 render，不能以素材載入完成判定角色可見。測試需檢查實際畫面，底座也會產生非透明像素。卡片原圖有透明邊界，替換素材時需重新檢查寬高與星星位置。

---

## 2026-12-31 · 0.2.0

[版本紀錄](RELEASE-0.2.0.md)　首頁動畫只在首頁運作，預設遵守減少動畫偏好。卡片放大沿用 Sheet 和原圖。320 × 568 必須留出上排控制區，橫向時將法術效果限定在主視覺內。已移除 EventApp 與舊用戶端補傳程式。

---

## 2026.12.30-pulse

[十關試玩更新](RELEASE-2026-12-30-pulse.md)使用 `play.css` 管理動態視窗高度、瀏海與底部安全距離。小螢幕把解析、裝備破損及圖鑑收進對話框。四語題庫保留選項 ID 與詳解。戰鬥動畫用 Phaser 場景時鐘同步聲音與換裝。按重播只重建場景，沿用當題作答前後的裝備。獎章與音效都由 `rewards.js` 選出，補練全對和首輪全對分開判斷。

`useGameAudio.js` 負責第一次操作解鎖、背景暫停、恢復和偏好。音樂與音效的音量分開儲存。`gameMixer.js` 只長期保留目前的配樂及取樣庫，關卡切換會停止未播完的舊音效。調整 `public/audio/effects.wav` 需同步更新 `combatSounds.js` 的秒數表，並檢查重疊、尾音與升階時序。

## 2026.12.30-forge

[十關試玩版](RELEASE-2026-12-30.md)以 `App.jsx` 為公開入口，`EventApp.jsx` 只在活動模式使用。`useQuest` 共用答題、連勝、補練及資源預載。`equipment.js` 將等級和破損分開計算。戰鬥、裝備面板和結算使用相同姿勢映射。每關以 Phaser Canvas 2D 與 HTMLImageElement 載入圖集，降低長時間遊玩時的 WebGL 資源占用。歷史紀錄所述的舊角色與破損圖已由新圖集取代。

更新日期：2026-05-23
負責角色：AG / Frontend 遊戲

## 第一階段完成範圍

- 建立 React + Vite + Phaser 前端骨架。
- 建立手機優先的 PWA 基礎：`manifest.webmanifest`、`pwa-icon.svg`、`sw.js`。
- 建立完整流程：首頁、活動狀態、資料同意與玩家資料、角色選擇、劇情、10 關戰鬥題目、答對技能卡、結算、排行榜、管理匯出入口。
- 題庫主來源改為 `src/data/content.zh-TW.json`，`src/data/gameContent.js` 只負責把內容資料轉成前端可用結構並綁定素材。
- Phaser 目前用於戰鬥區域，提供角色待機浮動、答對攻擊、答錯震動與受傷演出。
- Generated MVP 素材已接入：
  - 男 / 女勇者 idle、attack、success、failure 透明圖。
  - 10 位 Boss idle、attack、defeated 透明圖。
  - 10 關男 / 女技能卡圖。

## 前端資料結構

- `src/data/content.zh-TW.json`：繁中內容主來源，包含角色、破損階段、10 關題庫、Boss、技能卡與文案。
- `src/data/gameContent.js`：素材與內容 adapter，輸出 `heroes`、`levels`、`storyBeats`。
- `src/services/gameService.js`：活動狀態、排行榜、完成紀錄、管理匯出與 mock fallback。
- `mockLeaderboard`：只在沒有 localStorage / Firebase 紀錄時作為初始展示資料。

## 尚待 Content / Art 補齊素材與視覺檢查

目前 10 關已改用 generated assets。下一步建議檢查：

| 類型 | 數量 | 用途 |
|---|---:|---|
| Boss idle / attack / defeated 圖 | 30 | 檢查手機裁切與風格一致性 |
| 男勇者戰鬥透明圖 | 4 | idle、attack、failure、success |
| 女勇者戰鬥透明圖 | 4 | idle、attack、failure、success |
| 裝備破損圖 | 每角色 5 | damage_0 到 damage_4 |
| 技能卡圖示 | 20 | 男 / 女勇者對應卡圖 |
| 戰鬥背景 | 2 到 3 | 一般關、Boss 關、Final Boss |
| 抽卡背景 | 1 | 技能卡取得畫面 |
| 音效 | 8 到 10 | 答對、答錯、攻擊、受傷、抽卡、通關等 |

## Firebase 對接狀態

- 已新增 `src/services/firebaseClient.js`，透過 `VITE_FIREBASE_*` 環境變數啟用 Firebase。
- 沒有 Firebase 環境變數時，服務層會使用 localStorage mock fallback，方便本機離線測試。
- 已接上：
  - `getEventStatus()`
  - `saveCompletedRun(...)`
  - `getTopLeaderboard(limit = 10)`
  - `getAdminRuns()`
  - `runsToCsv(runs)`
- 正式 Firebase 目標已切至 `cyber-hero-level-up`；Hosting、Firestore rules / indexes、Auth 與 `appConfig/eventStatus` 均已完成部署 / 遷移。本機開發仍可用 `.env.local` 指向 Emulator 或正式專案。

## 2026-05-18 第二輪體驗與效能優化

已完成：

- Lazy loading：
  - `PhaserBattle` 改用 React `lazy()` / `Suspense`，戰鬥場景進入前不載入 Phaser component。
  - Firebase SDK 改成動態 `import()`，沒有實際讀寫 Firebase 前不進首屏主 bundle。
  - Build 後主 bundle 約 `249.60 kB gzip 80.85 kB`；Phaser 仍為獨立 chunk 約 `1.2 MB gzip 332 kB`。
- 音效與 BGM：
  - 新增 `src/hooks/useGameAudio.js`。
  - 首頁與戰鬥頁加入音效 / BGM 開關。
  - 已接按鈕、答對、答錯、抽卡、Boss 壓迫、通關音效。
  - BGM 使用 Web Audio 低音量循環，預設關閉，避免干擾答題。
- 裝備破損正式視覺：
  - 新增 `DamagePortrait`，依破損階段顯示角色正式破損視覺層。
  - 破損階段加入髒污、裂痕、焦黑、煙霧與失敗圖切換。
  - Phaser fallback / 戰鬥區也加入破損 overlay，不再只有文字與濾鏡。
- 最終 Boss 壓軸感：
  - 第 10 關新增 `isFinalBoss` 標記。
  - 戰鬥頁加入 FINAL BOSS banner。
  - 最終 Boss 使用更暗的戰鬥背景、紅紫光暈、較大 Boss 尺寸與更強反擊演出。

## 下一階段建議

1. 建立 `.env.local` 並連接 Firebase Emulator / 測試專案。
2. 用 Emulator 驗證 `playerRuns`、`leaderboard`、`appConfig/eventStatus` rules。
3. 使用 Browser / Playwright 做手機 viewport 視覺檢查，確認文字不溢出。
4. 產出真正的男 / 女勇者 5 階破損 PNG，替換目前 CSS 破損視覺層。
5. 補正式音效檔授權來源，取代 Web Audio 合成音。

## 2026-05-23 UI / PWA / 多語系收尾

已完成：

- 首頁新增「查看排行榜」入口。
- 排行榜頁新增返回首頁按鈕。
- 結算成功提示改為面向玩家的「成績紀錄完成」，隱藏 Firebase / localStorage 等技術來源文字。
- `index.html` 補齊 `application-name`、`apple-mobile-web-app-title`、`apple-mobile-web-app-capable` 與 status bar meta，PWA 安裝名稱維持「我持續升級」。
- `src/components/PhaserBattle.jsx` 改吃 `uiCopy.battle` 與玩家語系，讓 Phaser 內文字跟隨 EN / TH / ID / zh-TW 切換。

## 2026-05-23 難度與音效升級

已完成：

- 首頁新增三段式難度控制，預設「普通」。
- 簡單模式在正確答案按鈕加發光提示；普通模式維持既有體驗；困難模式每局重新打亂各關選項。
- 答題判斷與紀錄改以 option id 為準，避免選項位置打亂造成資料錯位。
- `useGameAudio.js` 新增 master / SFX / BGM bus、compressor、SFX pitch drift、delay tail 與 noise transient。
- 本版先不修改 UI 主題風格，辦公室 RPG / 像素風保留為後續視覺升級議題。

## 2026-05-23 首頁操作區與排行榜回補

已完成：

- 首頁操作區改為主按鈕「開始升級」加次要列；次要列左側是三段式難度，右側是「勇者榜」。
- 難度控制不再顯示說明文字，只保留簡單、普通、困難三個選項。
- 結算頁排行榜按鈕同步改為「勇者榜」。
- 進入排行榜時會重新讀取資料。

## 2026-05-30 存檔提示、首頁音效與動畫預載

已完成：

- 正式 Firebase 啟用時，成績寫入失敗不再顯示成「成績紀錄完成」，改為待補記訊息，避免玩家誤以為已入榜。
- 新增待補記佇列與自動重試；排行榜讀取前會先嘗試補記。
- Firebase 榜單可讀時不再合併本機榜單，避免本機暫存污染正式排行榜。
- 首頁左上角新增喇叭圖示按鈕，可切換全域音效；關閉時會停止 BGM。
- `PhaserBattle` chunk 會在首頁 idle 時預載；選角後會預熱目前與下一關的勇者、破損勇者與 Boss 圖片。

## 2026-06-02 角色顯示與延遲補記

已完成：

- 正式 Firebase 診斷確認女勇者寫入時 `characterType` 會保持 `female`。
- 排行榜顯示的是同工號最佳成績；若最佳成績是男勇者，後續女勇者較差成績不會改動排行榜角色。
- 排行榜欄位文案改為「最佳角色」；結算頁仍顯示「角色」，代表本次遊玩角色。
- Firestore rules 已改為用 `completedAt` 是否在活動期間來允許補記，避免玩家活動期間完成但晚些同步時被 rules 擋掉。

## 2026-06-03 後台診斷與 iPhone PWA 驗收

已完成：

- 排行榜讀取會標記資料來源，Firebase 讀取失敗時會明確顯示目前是本機暫存榜。
- 管理員頁新增排行榜筆數、待補記筆數與資料來源，協助診斷「勇者榜有資料但管理員沒有遊玩紀錄」。
- 成績暫存會記錄原因，結果頁提示會說明無法即時寫入的類型。
- PWA 安裝名稱維持「我持續升級」，並以測試覆蓋 `manifest.webmanifest`、iOS title meta 與 HTML title。

iPhone 測試注意：

- iOS 主畫面 PWA 可能保留舊名稱與舊資源；部署後請刪除舊主畫面圖示，再用 Safari 重新加入。
- 如果重新加入後仍像舊版，先在 Safari 重新整理正式網址，再重開 PWA。
