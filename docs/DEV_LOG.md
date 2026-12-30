# 開發紀錄

## 2026-05-17 第一階段

老大核准後，AG 以四個 sub agent 並行展開：

- PM 規格：建立 `docs/00-PM_SPEC.md`、`docs/01-ROADMAP.md`。
- Frontend 遊戲：建立 React + Vite + Phaser 可玩骨架與 PWA 基礎。
- Firebase 資料：建立 Firestore schema、rules、indexes 與操作文件草案。
- Content / Art：建立繁中內容 JSON 與 image prompt bible。

主控整合補充：

- 檢查所有工作線交付。
- 重跑 lint、build、JSON 格式檢查。
- 啟動本機 Vite dev server，Chrome smoke test 至第 1 關答題。
- 修正戰鬥動畫區可能空白的風險，在 `PhaserBattle` 補上 DOM 視覺層。
- 新增 `.gitignore`，避免後續版本控制收進 `node_modules/`、`dist/`、Firebase debug log 與本機環境檔。

本階段未做：

- 未部署 Firebase。
- 未連線線上 Firestore。
- 未生成正式圖片素材。
- 未初始化 git。

下一次接續時，優先查看：

- `docs/PROGRESS.md`
- `docs/01-ROADMAP.md`
- `docs/30-CONTENT_ART_GUIDE.md`
- `assets/prompts/image-prompt-bible.md`
- `docs/40-FRONTEND_NOTES.md`

## 2026-05-17 老大回饋修正

老大確認：

- Boss 名稱搞笑尺度可接受。
- 10 題先列出給老大審閱。
- Firebase 先走 MVP 低成本方案：玩家不登入、前端直寫 Firestore。
- 美術素材先完成第一關，再往後續關卡展開。

已修正：

- 遊戲 UI 內移除「KUSO」字樣。
- 角色選擇不再直接顯示完整設定圖，改為裁切主體。
- 技能卡圖也改為裁切式顯示。
- 戰鬥區勇者與第一關 Boss 使用裁切主體顯示。
- 新增 `docs/10-QUESTION_REVIEW.md`。

## 2026-05-17 第二輪遊戲規則修正

已修正：

- 裝備破損邏輯改為 `getDamageStage(wrongCount)`，階段對應為 0、1-2、3-4、5-6、7+。
- 戰鬥畫面加入破損視覺條與破損階段說明。
- 結算頁加入 70 分門檻，低於 70 顯示挑戰失敗與失敗圖，70 分以上顯示挑戰成功與成功圖。
- 員工編號輸入改為只收 4 位數字，`M` 由 UI/後台前綴處理，不再要求玩家輸入。
- 裁切新增：
  - `assets/cards/card_01_phishing_shield_female.png`
  - `assets/characters/hero_male_success.png`
  - `assets/characters/hero_female_success.png`
  - `assets/characters/hero_male_failure.png`
  - `assets/characters/hero_female_failure.png`
- 第一關技能卡依角色使用男 / 女對應圖。

## 2026-05-20 Git 初始化與環境配置

已完成：
- 初始化 Git 儲存庫並建立第一個 baseline commit，將目前的 MVP 程式、美術 Prompt Bible、生成圖片、雙角色 5 階破損透明圖、動態音效等全數納入版本控制中。
- 建立 `.env.local`，填入本機 Emulator 專屬之 dummy 變數，設定 `VITE_USE_FIREBASE_EMULATOR=true`，讓本機 dev 伺服器啟動時能即刻連入 Emulator，同時在沒有 Firebase 正式憑證時也可以提供穩定的本地測試通道。
- 執行 `npm run build` 成功建置。

## 2026-05-20 多語系整合與管理者後台權限防護 (Phase 2 完成)

已完成：
- **多語系支援**：
  - 新增印尼文 (`content.id.json`)、英文 (`content.en.json`) 與泰文 (`content.th.json`) 語系檔案至 `public/locales/`，與既有的 `content.zh-TW.json` 對齊。
  - 將題庫重構為動態加載的 `getGameContent(locale)`。
  - 在首頁與個人資料設置頁新增語系切換選單。
- **管理者後台權限防護**：
  - 在 `firebase.json` 中配置 Auth 本地模擬器 (`9099`)。
  - 於 `firebaseClient.js` 正確接入 Auth 模組，並在 `gameService.js` 中實作註冊、登入與登出管理者功能。
  - 設計漂亮的 Admin 登入與註冊頁面，在 Emulator 模式下支援一鍵註冊本地管理者，並透過 REST API (`Bearer owner` 模擬 admin 權限) 寫入 Firestore `adminUsers`，解決安全規則下的初始管理帳戶引導問題。
- **建置與規則檢驗**：
  - 使用 Firebase 規則驗證工具成功檢驗 `firestore.rules` 語法 (結果為 OK)。
  - 執行 `npm run lint` 與 `npm run build` 均以 0 錯誤 0 警告通過。

## 2026-05-21 技能卡修正、視聽效果優化與正式部署

### 技能卡裁切修正

- 重新裁切男 / 女勇者各 10 張技能卡圖片（`assets/generated/cards/card_01~10_{male,female}_v1.png`）。
  - 使用 Python PIL，依真實卡牌座標精準裁切，並對四角背景進行 flood-fill 去背，確保透明底圖與遊戲深色背景融合。
  - CSS `.skill-card-art` 的 `background-size` 調整為 `142%`，有效裁切透明邊距並放大卡面細節。

### 音效 / 畫面修正

- `src/components/PhaserBattle.jsx`：
  - 新增 `isPhaserReady` state，於 Phaser `create()` 完成前維持 HTML DOM fallback，避免關卡載入瞬間勇者 / 魔王短暫消失。
  - Phaser config 加入 `sound: { noAudio: true }`，所有音效改由 React `useGameAudio.js` 統一管理，避免 Phaser SoundManager 建立第二個 AudioContext，導致手機端背景音樂中斷。

### Firebase 正式專案部署

2026-05-23 更新：正式目標已改以 `cyber-hero-level-up` 為主，並完成新 Firebase project、Web App SDK 設定、Hosting、Firestore rules / indexes、Email/Password Auth provider 與主要資料遷移。舊專案 Auth 帳號已用原 hash 設定匯入新專案，保留 UID 與 custom claim；Firestore 已搬遷 `appConfig`、`adminUsers`、`leaderboard`、`playerRuns` 四個集合。

| 項目 | 內容 |
|---|---|
| Firebase Project ID | `cyber-hero-level-up` |
| Hosting URL | https://cyber-hero-level-up.web.app |
| Firebase Console | https://console.firebase.google.com/project/cyber-hero-level-up/overview |
| Firestore | 預設資料庫建立，rules（`firestore.rules`）與 indexes（`firestore.indexes.json`）已部署 |
| Auth | Email/Password 已啟用 |
| 管理者權限 | 已搬遷 Auth 管理者聲明及對應的 Firestore 授權文件。帳號識別資料僅供授權人員於主控台查閱。 |
| 活動狀態 | `appConfig/eventStatus` 已搬遷（`isOpen: true`，`mode: "open"`，2026-05-21 至 2026-06-07） |

### GitHub 儲存庫

| 項目 | 內容 |
|---|---|
| Repository URL | https://github.com/LK0923/Cyber-Hero-Level-Up（現為公開儲存庫） |
| 分支 | `master` |
| 部署功能 Commit | `742c031 feat: configure production Firebase deployment, process skill cards, and fix audio/visual issues` |
| 最新文件 Commit | `39176b1 docs: update DEV_LOG, PROGRESS, and FIREBASE_OPERATIONS with 2026-05-21 production deployment info` |

### 環境設定

- 新增 `.env.production`（已加入 `.gitignore`，不納入版本控制）：正式目標已切至 `cyber-hero-level-up`，並已補入新 Firebase Web App SDK 設定，`VITE_USE_FIREBASE_EMULATOR=false`。
- 新增 `.firebaserc`：`default` alias 指向 `cyber-hero-level-up`。
- 執行 `npm run build` 成功；已部署至 Firebase Hosting `https://cyber-hero-level-up.web.app`。

## 2026-05-21 文件與 Firebase 設定整理

已完成：

- 對齊 `docs/PROGRESS.md`、`docs/DEV_LOG.md` 與 `docs/21-FIREBASE_OPERATIONS.md` 的目前狀態，將早期「尚未部署 / 尚未初始化 / 尚未補 Auth」改為歷史註記，避免後續接手時誤判。
- 保留 `.firebaserc` 中 Firebase CLI 產生的 `targets`、`etags` 空物件，與正式專案 alias 一起維持目前專案設定。
- 保留 `firebase.json` 中 `auth.providers.emailPassword=true`，作為本專案正式 Auth provider 已啟用的設定註記；實際線上啟用狀態仍以 Firebase Console/Auth 後台為準。
- 管理入口移到首頁主視覺標題區，連點 5 次進入管理登入頁；排行榜頁不再顯示明顯的管理按鈕。此入口只降低玩家誤觸，真正權限仍由 Firebase Auth、custom claim 與 Firestore rules 控制。

## 2026-05-23 Firebase 專案遷移與 UI 收尾

已完成：

- 正式 Firebase 目標由 `cyber-hero-level-up-lk0923` 切換為 `cyber-hero-level-up`。
- 建立新 Firebase project、Web App SDK config、Firestore `(default)` database，並部署 Hosting、Firestore rules / indexes、Email/Password Auth provider。
- 已完成管理員帳號遷移，保留原有權限。
- 搬遷 Firestore 主要資料：`appConfig` 1 筆、`adminUsers` 1 筆、`leaderboard` 1 筆、`playerRuns` 1 筆。
- 首頁新增「查看排行榜」入口，排行榜頁新增「返回首頁」按鈕。
- 結算儲存成功提示統一為「成績紀錄完成」，不再對玩家顯示 Firebase / localStorage 等技術字樣。
- 補齊 PWA / iOS 安裝名稱 meta，預設顯示名稱維持「我持續升級」。
- `src/components/PhaserBattle.jsx` 戰鬥動畫內的關卡標籤、選擇技能提示、答對 / 答錯演出提示改為依目前語系顯示，不再硬編繁中。

驗證：

- `npm run lint`：通過。
- `npm run build`：通過。
- 正式 Firestore 匿名寫入測試成功，可建立 `playerRuns` 與 `leaderboard`；測試資料已刪除。
- Firebase Hosting 部署成功，`curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

## 2026-06-02 結算存檔訊息精簡

已完成：

- 結算頁遠端寫入成功訊息改為「成績已儲存。」。
- 待補記訊息改為「成績已暫存，將自動補記。」。
- 移除玩家可見的長段同步說明，讓使用者只需知道成績已保存或正在自動補記。
- Firebase Hosting 部署成功，Hosting URL：https://cyber-hero-level-up.web.app。
- 線上 HTTP 檢查回 `HTTP/2 200`。

## 2026-05-23 難度選擇與音效升級

已完成：

- 首頁新增難度選擇，預設為「普通」。
- 難度規則：
  - 簡單：正確答案按鈕會發光提示。
  - 普通：維持原本選項順序與答題體驗。
  - 困難：每次開始遊戲時，每一關選項會重新打亂位置。
- 困難模式答題紀錄改用 option id 保存，不再依賴畫面 index，避免選項打亂後 Firestore 紀錄錯誤。
- `playerRuns` 與 `leaderboard` 寫入新增 `difficulty` 欄位，管理匯出 CSV 與排行榜 CSV 也包含難度。
- Firestore rules 新增 `difficulty` 驗證，允許值為 `easy`、`normal`、`hard`。
- `useGameAudio.js` 新增 master / SFX / BGM bus 與 compressor / limiter；SFX 加入 pitch 微變化、延遲尾音與噪音衝擊層，提升整體聲音質感。

驗證：

- `npm run lint`：通過。
- `npm run build`：通過。

## 2026-05-23 首頁難度列與排行榜讀取修正

已完成：

- 首頁難度選擇改為精簡三段式按鈕，移到與排行榜入口同一排，並移除難度說明文字。
- 首頁與結算頁排行榜入口中文改名為「勇者榜」，其他語系同步改為對應的 Hero Board 文案。
- 進入排行榜前會重新讀取榜單資料。
- `getTopLeaderboard()` 曾短暫支援 Firebase 可讀時合併本機排行榜紀錄；2026-05-30 已改為正式 Firebase 可讀時不合併 localStorage 榜單，避免正式榜單被本機資料誤導。
- 實測正式 Firestore 匿名寫入 `playerRuns` 與 `leaderboard` 成功；測試資料已刪除。正式榜單目前保留既有 `LK` 一筆舊資料，該筆舊資料沒有 `difficulty` 欄位，前端讀取時會以 `normal` 相容處理。

驗證：

- `npm run lint`：通過。
- `npm run build`：通過。

## 2026-06-02 角色記錄與延遲寫入診斷

已完成：

- 正式 Firebase 診斷確認：新工號以女勇者寫入時，`leaderboard.characterType` 正確為 `female`，Firebase 不會自動把女勇者改成男勇者。
- 重現「看起來女勇者被記成男勇者」的原因：同一工號排行榜只保留最佳成績。若先用男勇者取得較佳成績，再用女勇者取得較差成績，`leaderboard` 仍保留男勇者最佳成績；女勇者該次仍會寫入 `playerRuns`。
- 排行榜欄位文案由「角色」改為「最佳角色」，結果頁仍維持「角色」，降低誤會。
- 修正 Firestore rules 延遲補記問題：`playerRuns` / `leaderboard` 寫入允許條件改用該筆成績的 `completedAt` 是否落在活動期間，而不是用 `request.time`。活動期間完成但稍後補記的紀錄不會因補記時間較晚而被 rules 擋掉。

驗證：

- 正式 Firebase 角色診斷寫入測試完成，測試資料已刪除。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firestore rules 編譯與部署成功。
- Firebase Hosting 部署成功，`curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。
- 本機 Browser 檢查：首頁顯示「簡單 / 普通 / 困難 / 勇者榜」，且難度列與勇者榜位於同一排。
- Firebase Hosting 部署成功，`curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

## 2026-06-02 本機多工號最佳成績回歸測試

已完成：

- 新增 `npm test`，使用 Node 內建測試執行服務層回歸測試。
- 新增 `src/services/gameService.localLeaderboard.test.js`，直接透過 `saveCompletedRun()` 寫入 mock localStorage，驗證同一台單機測試多個不同工號時，`leaderboard` 會以 `employeeKey` 區隔不同工號。
- 測試情境包含 2 個不同工號、4 次遊玩紀錄：同一工號較佳成績會覆蓋排行榜投影，較差或較慢紀錄不會覆蓋；排行榜角色會保留最佳成績那一筆的 `characterType`。
- `firebaseClient` 與 `gameService` 改用共用 `env` 讀取 Vite 環境變數，使服務層可在 Node 測試環境載入；瀏覽器執行行為不變。

驗證：

- `npm test`：通過。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting 部署成功，`https://cyber-hero-level-up.web.app` 維持可用。

## 2026-06-03 後台紀錄、暫存原因與 PWA 名稱驗收

已完成：

- `getLeaderboardSnapshot()` 新增排行榜資料來源標記，可分辨 `firebase`、`local`、`local-fallback`。
- 結算頁待補記提示會顯示原因，例如裝置離線、Firebase 連線不可用、Firestore rules / 活動時間限制拒絕寫入。
- 管理員頁新增診斷資訊：排行榜筆數、待補記筆數、排行榜資料來源；若排行榜有資料但 `playerRuns` 為 0，會提示可能是本機暫存榜、不同 Firebase 專案或歷史資料只搬了 `leaderboard`。
- 保留同工號最高分邏輯：排行榜仍以 `employeeKey` 區隔工號，每個工號只保留最佳成績；同設備不同工號會分成不同榜單紀錄。
- PWA 名稱驗收納入測試：`manifest.webmanifest`、`application-name`、`apple-mobile-web-app-title`、`title` 均為「我持續升級」。

驗證：

- `npm test`：通過，3 個測試。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting / Firestore rules / Firestore indexes 已部署至正式專案 `cyber-hero-level-up`。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。
- 線上 `manifest.webmanifest` 與 HTML meta/title 均確認為「我持續升級」。

iPhone PWA 更新注意事項：

- iOS 加入主畫面後，名稱與圖示可能沿用舊的 Web App 快取；部署後建議先刪除舊主畫面圖示，再用 Safari 重新加入主畫面。
- 若 Safari 還看到舊名稱，先關閉已加入主畫面的 PWA，回 Safari 重新載入正式網址，再重新加入。
- Service Worker 可能保留上一版資源；若畫面沒有更新，先在 Safari 開正式網址重新整理一次，再重開 PWA。

## 2026-06-03 成績寫入 rules 拒絕修正

已完成：

- 診斷 iPhone 滿分通關後仍進待補記的原因：玩家語系預設值為 `zh-Hant`，但 Firestore rules 當時只允許 `zh-TW`、`en`、`th`、`id`，因此 `playerRuns.language` 不合規被 rules 拒絕。
- 活動狀態已確認仍開放：正式 `appConfig/eventStatus` 為 `isOpen=true`、`mode=open`，活動結束時間為 `2026-06-07T23:59:59Z`。
- 前端初始語系改為 `zh-TW`。
- `saveCompletedRun()` 寫入前會把舊值 `zh-Hant` 正規化成 `zh-TW`。
- `syncPendingRuns()` 補登既有 localStorage 待補記資料時，也會把舊待補記 payload 的 `language: zh-Hant` 轉為 `zh-TW` 再送出。
- Firestore rules 暫時放行 `zh-Hant`，降低舊 PWA 快取版本尚未更新時的寫入風險。

驗證：

- `npm test`：通過，4 個測試。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting / Firestore rules 已部署至正式專案 `cyber-hero-level-up`。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`，線上首頁已更新至新版 bundle。

## 2026-05-30 Firebase 存檔、首頁音效與動畫載入檢查

已完成：

- 正式 Firebase 啟用時，`saveCompletedRun()` 不再把寫入失敗靜默當成本機完成紀錄；若遠端寫入失敗，會進入 `cyberHero.pendingRuns.v1` 待補記佇列，並顯示「成績已暫存，連線恢復會自動補記」類型訊息。
- `syncPendingRuns()` 會在讀取排行榜前與瀏覽器恢復連線時自動重試待補記紀錄，成功後才從待補記佇列移除。
- Firebase 可讀時，排行榜不再合併 localStorage 榜單，避免正式活動榜單被本機資料誤導；只有 Firebase 查詢失敗或未啟用 Firebase 的開發環境才使用本機 fallback。
- 首頁新增左上角喇叭圖示按鈕，可直接切換全域音效開關；關閉後會停止 BGM。
- `PhaserBattle` 改用可重用的 `preloadPhaserBattle()`，首頁 idle 時預載戰鬥 chunk；選角後會預熱目前與下一關的勇者 / Boss 圖片，降低首次進戰鬥與換關卡時的載入等待。

驗證：

- `npm run lint`：通過。
- `npm run build`：通過。

## 2026-12-29 · 2026.12.29-night-10

[十關版已發布至 Firebase Hosting](https://cyber-hero-level-up.web.app/)。四語離線試玩、同頁收卡、錯題補練與六景十關已完成。45 項測試通過。正式站 Chromium 與 WebKit 斷網後完成十關。真機安裝、音訊中斷與效能待驗。[發布紀錄](RELEASE-2026-12-29.md)

## 2026-12-30 · 2026.12.30-forge

[公開十關試玩版](RELEASE-2026-12-30.md)使用雙勇者四階換裝與十位關主專屬招式，修正戰鬥與結算破損狀態。試玩程式與活動入口分開建置。預設不載入 Firebase SDK、玩家資料表單或排行榜。53 項測試及兩種瀏覽器引擎的四語離線流程通過。真機安裝與音訊中斷待驗。

已推送程式版本 `15cb107`，只更新原站的 Firebase Hosting。正式站 66 個檔案加兩個首頁網址全部比對一致。Chrome 與 WebKit 均完成線上答題、離線十關及補練，未觀察到跨站請求或玩家資料上傳。本機模擬換版保留待同步資料。舊活動正式重開前仍需處理伺服器端識別與舊榜相容性。

## 2026-12-30 · 2026.12.30-pulse

[十關試玩更新](RELEASE-2026-12-30-pulse.md)重新製作配樂與音效。四語題幹、選項縮至單行，完整解析改為按需展開。每三連勝播放裝備重組，第十關可先擊破魔王再升階。結算以勇者、答題和補練結果選擇獎章及音效，重播不會重複計分。

60 項測試通過。Chrome、WebKit 的行動版檢查涵蓋 2,944 個主畫面狀態、360 個彈窗狀態、兩位勇者各五種獎章、離線聲音、音量記憶及從上一版更新。待驗 iOS 與 Android 實機安裝、音訊中斷和長時間遊玩。

已推送 `7c7fb2a` 至 GitHub，僅更新 Firebase Hosting。正式站 74 個檔案及三個入口共 77 項核對通過。兩種瀏覽器引擎都從正式站連線進入、離線重開、完成十關並輸出聲音。WebKit 另完成帶傷升階及補練。未觀察到跨站請求或玩家資料上傳。
