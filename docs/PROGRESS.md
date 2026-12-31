# 《我持續升級》開發進度紀錄

## 2027-01-01 · 0.2.1

[版本紀錄](RELEASE-0.2.1.md)　修正升級換關的角色顯示、桌面選項反白和答對卡片比例。試玩與對戰共用相同元件。

---

## 2026-12-31 · 0.2.0

[版本紀錄](RELEASE-0.2.0.md)　首頁動畫、技能卡放大、四語雙題庫、舊版資產清理與 Graphify 更新。64 項測試、500 人模擬、正式站 WebKit 雙題庫和 Chrome 離線十關通過。未做正式 500 人壓測或實機安裝。

---

## 2026-12-31 · battle-spaces-v1

[正式發布與驗收](RELEASE-battle-spaces-v1.md) · [對戰時空操作](03-BATTLE-SPACES-PLAN.md)

新版提供金邊盾圖示、獨立試玩與對戰入口、Google 管理員、限時配對、勇者榜與匯出。Firebase Hosting、Functions 與排程已發布。65 項測試、500 人模擬、正式站離線十關與未授權拒絕均通過。待實機與正式管理員登入演練。下方為歷史版本。

---

更新日期：2026-12-30
主控：AG
狀態：[2026.12.30-pulse 十關免填資料試玩版](RELEASE-2026-12-30-pulse.md)已推送 GitHub 並部署至[原正式站](https://cyber-hero-level-up.web.app/play?v=20261230-pulse)。六段原創配樂、全新音效、單畫面答題、換裝、魔王碎裂和十枚獎章已上線。正式站 77 項比對及 Chrome、WebKit 離線十關通過。待驗 iOS 和 Android 實體裝置。下方保留歷史紀錄。

---

## 1. 本階段目標

依老大核准，參考目錄下企劃與開發文件，並行啟動四條工作線：

- PM 規格
- Frontend 遊戲
- Firebase 資料
- Content / Art 整合

本階段以「可重新審視、可接續開發」為核心，先完成規格基線、可玩前端骨架、Firebase 本地草案、內容與美術 prompt bible。

---

## 2. 完成項目

### 2.1 PM 規格

完成文件：

- `docs/00-PM_SPEC.md`
- `docs/01-ROADMAP.md`

重點：

- 整理 MVP 使用者流程。
- 定義 10 關玩法規格。
- 建立 Phase 0 到 Phase 6 Roadmap。
- 補上第一階段驗收標準與需老大確認事項。

### 2.2 Frontend 遊戲

完成文件與程式：

- `package.json`
- `vite.config.js`
- `index.html`
- `src/App.jsx`
- `src/components/PhaserBattle.jsx`
- `src/data/gameContent.js`
- `src/styles.css`
- `public/manifest.webmanifest`
- `public/pwa-icon.svg`
- `public/sw.js`
- `docs/40-FRONTEND_NOTES.md`

重點：

- 建立 React + Vite + Phaser 前端骨架。
- 完成首頁、資料同意、玩家資料、角色選擇、劇情、第 1 到 10 關、技能卡、結算、排行榜假資料流程。
- 接入現有圖例素材。
- 第 2 到 10 關 Boss 先使用 placeholder。
- 主控補強戰鬥區 DOM 視覺層，避免 Phaser canvas 或素材載入不穩時畫面空白。

### 2.3 Firebase 資料

完成文件與設定：

- `firebase.json`
- `firestore.rules`
- `firestore.indexes.json`
- `.firebaserc.example`
- `docs/20-FIREBASE_SCHEMA.md`
- `docs/21-FIREBASE_OPERATIONS.md`

重點：

- 建立本地 Firebase Hosting / Firestore / Emulator 草案。
- 規劃 `appConfig/eventStatus`、`playerRuns`、`leaderboard`、`adminUsers`。
- 明確標示 MVP 前端直寫 Firestore 僅能做格式防護，第二階段若要提高可信度需 Cloud Functions + App Check。
- 本階段未部署、未連線上 Firebase、未建立真實 `.firebaserc`。

### 2.4 Content / Art 整合

完成文件與資料：

- `docs/30-CONTENT_ART_GUIDE.md`
- `src/data/content.zh-TW.json`
- `assets/prompts/image-prompt-bible.md`

重點：

- 整合三份企劃 / 規格 / 美術文件。
- 建立 10 關繁中題庫、Boss、技能卡、UI 文案、破損階段文案。
- 建立圖片生成 prompt bible，要求維持 Q 版日系 RPG + KUSO 資安教育一致風格。
- 本階段尚未實際生成正式圖片。

---

## 3. 驗證紀錄

已完成：

- `npm run lint`：通過。
- `npm run build`：通過。
- `python3 -m json.tool src/data/content.zh-TW.json`：通過。
- `curl -I http://127.0.0.1:5174/`：回應 `200 OK`。
- Chrome smoke test：
  - 首頁可開啟。
  - 玩家資料與同意流程可用。
  - 男勇者選擇可進入劇情。
  - 第 1 關戰鬥畫面可顯示勇者、Boss、題目與選項。
  - 答對可加分並顯示技能卡入口。

注意：

- `npm run build` 仍會提示 Phaser chunk 超過 500 kB；目前已拆成獨立 chunk，MVP 可接受，後續可再動態載入 Phaser。
- 目前開發伺服器在 `http://localhost:5174/`，因 `5173` 已被其他程序佔用。
- 歷史註記：本階段當時尚未初始化 git repo；後續已於 2026-05-20 完成 Git 初始化與 baseline commit。

---

## 4. 待老大確認

1. Boss 名稱搞笑尺度已由老大確認可接受，包含「密碼裸奔哥」。
2. 10 題資安題目先列入 `docs/10-QUESTION_REVIEW.md` 給老大審閱，暫不送 HR / 資安單位。
3. Firebase MVP 已由老大確認先採「玩家不登入、前端直寫 Firestore」低成本方案。
4. 美術正式生成改為先完成第一關，再往第 2 到 10 關展開。
5. 是否要現在初始化 git，建立第一個 baseline commit。

---

## 6. 2026-05-17 老大回饋修正

已完成：

- 遊戲畫面移除「KUSO」字樣，改為「搞怪」等玩家可見用語。
- 角色選擇、劇情、結算、技能卡與戰鬥區改用裁切顯示，不直接露出整張設定圖。
- 第一關戰鬥視覺仍先沿用既有參考圖，但以裁切主體方式顯示。
- 新增 10 題審閱文件：`docs/10-QUESTION_REVIEW.md`。

待下一步：

- 老大審閱 10 題題目與選項。
- 第一關正式素材若裁切仍不夠精緻，再使用 imagegen skill 生成主角、釣魚信件魔人與第一張技能卡的可用 PNG。

---

## 7. 2026-05-17 第二輪遊戲規則修正

老大回饋：

- 裝備破損只有文字看不出來，需要確認破損數字計算邏輯。
- 最終得分不到 70 分要顯示挑戰失敗與失敗圖；成功要顯示成功圖。
- 員工編號只要輸入數字，`M` 由後台結合。
- 技能卡要依男 / 女勇者顯示對應角色圖，不可混搭。

已完成：

- 破損計算改為明確函式：
  - 0 題錯：0 階，完整裝備
  - 1 到 2 題錯：1 階，輕微髒污
  - 3 到 4 題錯：2 階，武器裂痕
  - 5 到 6 題錯：3 階，裝備破損
  - 7 題以上錯：4 階，冒煙狼狽
- 戰鬥畫面新增破損視覺條、階段名稱與規則說明。
- 戰鬥角色依破損階段套用視覺濾鏡，讓破損狀態更容易被看見。
- 結算門檻設定為 `70` 分，低於 70 顯示挑戰失敗，高於或等於 70 顯示挑戰成功。
- 新增男女成功 / 失敗裁切圖。
- 員工編號輸入改為只收 4 位數字，畫面顯示固定 `M` 前綴，資料狀態只保存數字。
- 第一關技能卡新增男 / 女各自裁切圖，依角色顯示，不再混搭。

---

## 5. 下一階段建議

Phase 2 建議順序：

1. 將前端 `src/data/gameContent.js` 與 `src/data/content.zh-TW.json` 整併，避免題庫雙來源。
2. 生成 MVP 優先正式素材，並替換第 2 到 10 關 placeholder。
3. 建立 Firebase service 層，先支援 mock fallback，再接 Emulator。
4. 補手機 viewport 視覺測試與 10 關完整通關 smoke test。
5. 初始化 git 並建立 baseline commit，保留可回退點。

---

## 8. 2026-05-18 Firebase service 與資料來源整併

已完成：

- 安裝 Firebase Web SDK。
- 新增 `.env.example`，列出 Firebase、Emulator、event id、event salt 與 app version 設定。
- 新增 `src/services/firebaseClient.js`：
  - 有 `VITE_FIREBASE_*` 時初始化 Firestore。
  - `VITE_USE_FIREBASE_EMULATOR=true` 時連到本機 Firestore Emulator。
- 新增 `src/services/gameService.js`：
  - `getEventStatus()` 讀 `appConfig/eventStatus`。
  - `eventAllowsPlay()` 判斷活動是否可開始。
  - `saveCompletedRun()` 完成遊戲後建立 `playerRuns`，並更新 `leaderboard` 最佳成績。
  - `getTopLeaderboard()` 讀 Top 10 排行榜。
  - `getAdminRuns()` 與 `runsToCsv()` 支援管理匯出。
  - 無 Firebase 設定時使用 localStorage fallback，方便本機離線測試。
- 整併題庫來源：
  - `src/data/content.zh-TW.json` 成為角色、10 關題庫、Boss、技能卡文案主來源。
  - `src/data/gameContent.js` 改為內容 adapter 與素材綁定，不再維護另一份題庫。
- 前端新增：
  - 首頁活動狀態顯示與不可開始 gating。
  - 結算頁自動儲存成績，顯示 Firebase / 本機儲存狀態。
  - 排行榜改讀 service。
  - 輕量「管理匯出」頁，可讀紀錄、顯示摘要、匯出 CSV。

驗證：

- `npm run lint`：通過。
- `npm run build`：通過。
- `curl -I http://127.0.0.1:5175/`：回應 `200 OK`。

注意：

- 歷史註記：本階段當時尚未建立真實 `.env.local`、`.firebaserc` 或正式 Firebase 專案綁定；後續正式 Firebase 專案目標已切換為 `cyber-hero-level-up`。
- 歷史註記：本階段當時 Firebase 模式下的管理匯出仍需要補 Firebase Auth 管理者登入；後續已完成管理員登入、custom claim 與 `adminUsers/{uid}` 設定。
- build 通過，但主 bundle 因 Firebase SDK 約 509 kB，Phaser chunk 約 1.2 MB；後續可做 lazy loading。
- 本輪無法使用 in-app Browser 自動操作，因目前工具沒有可用的 Node browser runtime；已改用 build 與 localhost HTTP smoke test。

---

## 9. 2026-05-19 裝備破損正式視覺層

已完成：

- 新增男 / 女勇者各 5 階透明破損圖：
  - `assets/generated/characters/damage/hero_male_damage_stage_0_v1_alpha.png`
  - `assets/generated/characters/damage/hero_male_damage_stage_1_v1_alpha.png`
  - `assets/generated/characters/damage/hero_male_damage_stage_2_v1_alpha.png`
  - `assets/generated/characters/damage/hero_male_damage_stage_3_v1_alpha.png`
  - `assets/generated/characters/damage/hero_male_damage_stage_4_v1_alpha.png`
  - `assets/generated/characters/damage/hero_female_damage_stage_0_v1_alpha.png`
  - `assets/generated/characters/damage/hero_female_damage_stage_1_v1_alpha.png`
  - `assets/generated/characters/damage/hero_female_damage_stage_2_v1_alpha.png`
  - `assets/generated/characters/damage/hero_female_damage_stage_3_v1_alpha.png`
  - `assets/generated/characters/damage/hero_female_damage_stage_4_v1_alpha.png`
- 新增 `hero.damageArts[0-4]`，由資料層集中管理破損素材。
- `DamagePortrait` 改用正式破損 PNG，依破損階段顯示髒污、裂痕、焦黑、煙霧與失敗姿勢。
- 戰鬥區勇者圖改用當前破損階段 PNG，並新增局部破損 overlay 與 stage 4 煙霧層，不再只靠文字或單純濾鏡表示。
- 失敗結算改用第 4 階破損圖，與戰鬥破損狀態一致。
- `assets/generated/README.md` 已補上破損圖命名與階段定義。
  - 依 2026-05-19 實測截圖修正戰鬥頁：
  - Phaser 答題特效與角色 / Boss 貼圖在下一題會重設，不再殘留上一題攻擊狀態。
  - 戰鬥頁暫時隱藏破損狀態條與 DamagePortrait 兩個大區塊，避免佔用手機畫面。
  - 壓縮 HUD、Boss 台詞、題目、答案與回饋卡尺寸，讓手機解析度下盡量維持同頁操作、不必捲動。
  - 移除 Phaser 戰鬥區 DOM fallback 角色 / Boss 圖層，避免 canvas 與 fallback 疊圖造成攻擊殘影。
  - 移除 Phaser 戰鬥區 DOM fallback 光束 / 衝擊波 / 閃光特效節點，避免答題後白色斜向光影殘留。
  - 依 2026-05-19 再次實測截圖，完全移除全畫面 `battle-damage-overlay` 破損疊層；破損只保留在角色素材本身，避免白 / 紅斜線常駐。
  - 移除正式戰鬥畫面上方的 DOM aura 遮罩層，避免勇者被過度壓暗，也避免 Boss 反擊 FX 被覆蓋。
  - Boss 答錯反擊 FX 改為 Phaser 內的紅橘衝擊波、白色核心光、斬擊與命中圈，讓奇數 / 偶數關都能清楚看到反擊。
  - 勇者受擊透明度由 `0.45` 調整為 `0.78`，破損濾鏡也整體調淡，讓勇者更突出。
  - 進一步修正奇數關答錯反擊 FX 偶發不出現：Phaser 戰鬥場景不再因 `damageStage` 變化而重建，避免答錯瞬間破損階段更新吃掉反擊動畫。
  - 勇者受擊透明度再提高到 `0.92`，戰鬥中改用基礎勇者圖與輕量受擊閃爍，避免遮罩感過重。
  - 移除第 10 關 Phaser 背景金色警示橫線，避免穿過關卡標籤造成誤判。
  - 重新輸出男 / 女勇者第 4 階失敗破損圖，移除粗白裂痕與頂部黑影，改為柔和灰塵、髒污、短刮痕與低位煙塵。
- 重新設計首頁：
  - 新增 `public/home-key-art.png` 主視覺，使用男女勇者、各關 Boss、最終 Boss 壓迫感剪影與設計感標題合成。
  - 新增 `public/home-title-tech.png` 科技風透明標題素材，並合成進首頁主視覺。
  - 首頁移除原有說明文字、活動狀態、LV UP 圓章與音效控制，只保留主視覺與開始按鈕。
  - 依 2026-05-19 實測截圖重做英雄周圍特效：改用乾淨透明勇者圖與程式繪製光弧 / 粒子，避免成功圖母版特效造成硬邊切割感。

注意：

- 目前破損圖是前端可用的合成版素材，適合 MVP 實測；正式上線前仍可請美術依同名檔案精修替換。

---

## 9. 2026-05-18 第二輪體驗與效能優化

已完成：

- Lazy loading：
  - `src/App.jsx` 改用 `lazy()` / `Suspense` 載入 `PhaserBattle`。
  - `src/services/firebaseClient.js` 與 `src/services/gameService.js` 改用動態 import 載入 Firebase SDK。
  - Build 後首屏主 bundle 約 `249.60 kB`，比上一輪約 `508.79 kB` 明顯下降。
- 音效 / BGM：
  - 新增 `src/hooks/useGameAudio.js`。
  - 首頁與戰鬥頁新增音效 / BGM 開關。
  - 接上按鈕、答對、答錯、抽卡、Boss 壓迫與通關音效。
  - BGM 預設關閉，避免影響閱讀。
- 裝備破損正式視覺：
  - 新增 `DamagePortrait`，依破損階段切換正式視覺層。
  - 加入裂痕、髒污、焦黑、煙霧與高破損失敗圖顯示。
  - 戰鬥區加入破損 overlay，不再只是文字說明。
- 最終 Boss 壓軸：
  - 第 10 關加上 `isFinalBoss`。
  - 戰鬥頁顯示 FINAL BOSS banner。
  - Final Boss 戰鬥背景、Boss 尺寸、紅紫光暈與反擊 FX 已強化。

驗證：

- `npm run lint`：通過。
- `npm run build`：通過。

待下一輪：

- 用實際瀏覽器完成手機 10 關完整 smoke test。
- 建立 Firebase Emulator 測試資料並驗證 Firestore rules。
- 若要完全符合「正式破損圖」規格，仍建議產出男 / 女勇者各 5 階獨立 PNG，替換目前的 CSS 合成破損層。

---

## 10. 2026-05-20 Git 初始化與本機環境變數配置

已完成：

- **Git 版本控制初始化**：正式初始化本機 Git 儲存庫，並建立第一個完整 baseline commit (包含所有 MVP 設計程式、Phaser 特效、動態音效合成、破損圖片等)。
- **本機開發環境配置**：複製 `.env.example` 並建立 `.env.local`。預設開啟 Firebase Emulator 模式 (`VITE_USE_FIREBASE_EMULATOR=true`)，並填入 dummy 專案設定值，確保開發者在本機啟動專案時能自動偵測到 Firebase 連線，並直接連至本地 Emulator 進行模擬測試。
- **建置驗證**：執行 `npm run build` 通過，打包及 Chunk 拆分正常。

---

## 11. 2026-05-20 多語系整合與管理者後台登入權限防護 (完成階段)

本階段已成功完成 MVP 所有遺留任務，並達成了 10 關的閉環。

### 已完成項目：
1. **多語系 (EN, TH, ID) 翻譯檔與動態整合**：
   - 於 `src/data/` 提供完整的 [content.en.json](../src/data/content.en.json)、[content.th.json](../src/data/content.th.json)、[content.id.json](../src/data/content.id.json)。
   - 重構 `src/data/gameContent.js`，透過 `getGameContent(locale)` 動態載入語系內容與 uiCopy，在 `src/App.jsx` 透過 `useMemo` 進行快取。
   - 於**首頁**與**玩家資料設定頁**新增語系下拉選單，支援隨時切換。

2. **管理者後台安全登入與權限防護**：
   - 配置 Firebase Auth Emulator，並在 `src/services/firebaseClient.js` 正確串接本地模擬器。
   - 在 `src/services/gameService.js` 與 `src/App.jsx` 實作登入、註冊、登出等 Firebase Auth 邏輯。
   - 開發了漂亮的 **AdminPanel** 登入介面。在本地開發 / 模擬器模式下，新增了「自動註冊模擬器管理者帳號」的機制，透過 REST API (`Bearer owner`) 自動在 Firestore `adminUsers/{uid}` 寫入 admin 標記，成功繞過安全規則限制完成初始化。

3. **安全規則驗證與建置測試**：
   - 透過 Firebase Security Rules Validator 進行 Firestore rules 語法驗證，結果為：`OK: No errors detected.`。
   - 執行 `npm run lint` 與 `npm run build` 全數通過，無任何警告與錯誤。

---

## 12. 2026-05-21 技能卡修正、視聽效果優化與正式部署（Phase 3 完成）

更新日期：2026-12-29
狀態：**線上正式版已部署，可進行線上測試**

### 12.1 技能卡裁切與顯示優化

- 重新裁切男 / 女勇者各 10 張技能卡（`assets/generated/cards/card_01~10_{male,female}_v1.png`）。
- 使用 Python PIL 依真實座標精準裁切，並對四角背景 flood-fill 去背，確保透明底圖。
- CSS `.skill-card-art` 的 `background-size` 由預設值調整為 `142%`，去除透明邊距，放大卡面細節。

### 12.2 Phaser 視聽效果修正

- `src/components/PhaserBattle.jsx`：
  - 新增 `isPhaserReady` state，Phaser `create()` 完成前維持 DOM fallback，消除關卡切換時勇者 / 魔王短暫消失的閃爍問題。
  - Phaser config 新增 `sound: { noAudio: true }`，音效完全交由 React `useGameAudio.js` 管理，解決手機端背景音樂因 Phaser AudioContext 衝突而中斷的問題。

### 12.3 Firebase 正式專案

2026-05-23 更新：正式目標已改以 `cyber-hero-level-up` 為主，並完成新 Firebase project、Web App SDK 設定、Hosting、Firestore rules / indexes、Email/Password Auth provider 與主要資料遷移。舊專案 Auth 帳號已用原 hash 設定匯入新專案，保留 UID 與 custom claim；Firestore 已搬遷 `appConfig`、`adminUsers`、`leaderboard`、`playerRuns` 四個集合。

| 項目 | 內容 |
|---|---|
| Firebase Project ID | `cyber-hero-level-up` |
| **線上 Hosting URL** | **https://cyber-hero-level-up.web.app** |
| Firebase Console | https://console.firebase.google.com/project/cyber-hero-level-up/overview |
| Firestore | 預設資料庫建立，rules 與 indexes 已部署 |
| Authentication | Email/Password 已啟用 |
| 管理者權限 | 已搬遷 Auth 管理者聲明及對應的 Firestore 授權文件。帳號識別資料僅供授權人員於主控台查閱。 |
| 活動狀態 | `appConfig/eventStatus` 已搬遷（`isOpen: true`, `mode: "open"`, 2026-05-21 ~ 2026-06-07） |

### 12.4 GitHub 儲存庫

| 項目 | 內容 |
|---|---|
| Repository | https://github.com/LK0923/Cyber-Hero-Level-Up（現為公開儲存庫） |
| 分支 | `master` |
| 最新 Commit | `39176b1 docs: update DEV_LOG, PROGRESS, and FIREBASE_OPERATIONS with 2026-05-21 production deployment info` |

### 12.5 環境設定變更

- 新增 `.env.production`（已列入 `.gitignore`，正式目標已切至 `cyber-hero-level-up`；已補入新 Firebase Web App SDK 設定，`VITE_USE_FIREBASE_EMULATOR=false`）。
- 新增 `.firebaserc`（`default` alias → `cyber-hero-level-up`）。

### 12.6 驗證結果

- `npm run build`：通過（Vite 3.78s，80 個靜態資源成功上傳至 Firebase Hosting）。
- Firebase 部署：Firestore rules 編譯通過，indexes 部署成功，Hosting release complete。
- 管理員登入線上版：帳號建立、Auth claim 設定、Firestore adminUsers 文件寫入均已驗證。

---

## 13. 2026-05-23 Firebase 遷移、排行榜入口與多語系收尾

狀態：**已完成並部署至新正式網址**

### 13.1 Firebase 專案與資料遷移

- 正式 Firebase project 切換為 `cyber-hero-level-up`。
- Hosting URL 改為 https://cyber-hero-level-up.web.app。
- 已建立新 Firebase Web App，並在本機 `.env.production` 補入新 SDK config（該檔案仍由 `.gitignore` 排除）。
- 已部署 Firestore rules、Firestore indexes、Hosting 與 Email/Password Auth provider。
- 舊專案 Auth 帳號已匯入新專案，保留原 UID、密碼 hash 與 `admin:true` custom claim。
- 已搬遷 Firestore 主要集合：
  - `appConfig`：1 筆。
  - `adminUsers`：1 筆。
  - `leaderboard`：1 筆。
  - `playerRuns`：1 筆。

### 13.2 玩家體驗收尾

- 首頁新增「查看排行榜」按鈕，可直接進入排行榜。
- 排行榜頁新增「返回首頁」按鈕，避免玩家進入排行榜後無法離開。
- 結算頁成績儲存成功提示統一為「成績紀錄完成」，不再顯示 Firebase 或本機儲存等技術細節。
- PWA / iOS 安裝 meta 補齊，安裝名稱以「我持續升級」為準。
- Phaser 戰鬥動畫中的關卡標籤、選擇技能提示、答對 / 答錯提示已改用目前語系文案。

### 13.3 驗證結果

- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

---

## 18. 2026-06-02 結算存檔訊息精簡

狀態：**已完成本機驗證，待正式部署確認**

- 遠端寫入成功時顯示「成績已儲存。」。
- 待補記時顯示「成績已暫存，將自動補記。」。
- 結算頁不再顯示冗長同步說明，降低玩家閱讀負擔。

---

## 14. 2026-05-23 難度選擇與音效升級

狀態：**已完成並部署至正式 Firebase**

### 14.1 難度選擇

- 首頁新增難度選擇，預設為「普通」。
- 簡單模式：正確答案按鈕會發光提示。
- 普通模式：維持目前答題體驗。
- 困難模式：每次開始遊戲時，每一關選項會重新打亂位置。
- 答題結果改存 `selectedOptionId` / `correctOptionId`，確保困難模式打亂選項後資料仍正確。

### 14.2 Firebase 資料欄位

- `playerRuns` 新增 `difficulty`。
- `leaderboard` 新增 `difficulty`，代表該榜單最佳成績對應的難度。
- Firestore rules 新增 `difficulty` 驗證，允許 `easy`、`normal`、`hard`。
- 管理匯出 CSV 與排行榜 CSV 已加入 difficulty 欄位。

### 14.3 音效升級

- `useGameAudio.js` 保留 Web Audio 架構，但新增 master / SFX / BGM bus。
- 新增 dynamics compressor，降低爆音與刺耳感。
- SFX 加入 pitch 微變化、延遲尾音與 noise transient，使點擊、答對、答錯、抽卡、Boss、勝利音效更有層次。
- BGM 改接音樂專用 bus，保留破損狀態低通濾波效果。

### 14.4 驗證結果

- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting / Firestore rules 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

---

## 15. 2026-05-23 首頁難度列與排行榜修正

狀態：**已完成並部署至正式 Firebase**

### 15.1 首頁操作區

- 難度選擇改為精簡三段式按鈕，只顯示簡單、普通、困難。
- 難度選擇移到與排行榜入口同一排，降低首頁垂直空間占用。
- 中文排行榜入口改名為「勇者榜」，結算頁按鈕同步更新。

### 15.2 排行榜資料可靠性

- 進入排行榜前會重新讀取榜單。
- 2026-05-30 起，正式 Firebase 查詢成功時不再合併 localStorage 榜單，避免正式活動榜單被本機資料誤導；寫入失敗改走待補記佇列。
- 已用正式 Firebase 做匿名寫入測試，`playerRuns` 與 `leaderboard` 均可寫入；測試資料已清除。

### 15.3 驗證結果

- `npm run lint`：通過。
- `npm run build`：通過。
- 本機 Browser 檢查：首頁只顯示「簡單 / 普通 / 困難 / 勇者榜」，且位於同一排。
- Firebase Hosting 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

---

## 16. 2026-05-30 Firebase 存檔、首頁音效與動畫載入檢查

狀態：**已完成並部署至正式 Firebase**

### 16.1 成績存檔可靠性

- 正式 Firebase 啟用時，成績寫入失敗不再被視為「成績紀錄完成」。
- 寫入失敗會保留在 `cyberHero.pendingRuns.v1` 待補記佇列，結算頁顯示待補記訊息。
- 讀取排行榜前與瀏覽器恢復連線時會自動執行 `syncPendingRuns()`，成功寫回 Firestore 後才移除待補記資料。
- Firebase 榜單可讀時不合併 localStorage 榜單，避免玩家端本機資料污染正式榜單顯示。

### 16.2 首頁音效開關

- 首頁左上角新增喇叭圖示按鈕，可切換全域音效。
- 關閉音效會同步停止 BGM；再次開啟後沿用既有 Web Audio 設定。

### 16.3 動畫載入效能

- `PhaserBattle` dynamic import 改為可預載函式。
- 首頁 idle 時預載戰鬥動畫 chunk。
- 選角後預熱目前與下一關的勇者、破損勇者與 Boss 圖片，降低首次戰鬥與換關時等待。

### 16.4 驗證結果

- `npm run lint`：通過。
- `npm run build`：通過。
- 正式 Firestore 匿名寫入測試成功，可建立 `playerRuns` 與 `leaderboard`；測試資料已清除。
- Firebase Hosting 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

---

## 17. 2026-06-02 角色記錄與延遲寫入診斷

狀態：**已完成並部署至正式 Firebase**

### 17.1 診斷結論

- 女勇者新工號寫入正式 Firebase 時，`leaderboard.characterType` 正確為 `female`。
- Firebase 不會自行把 `female` 改成 `male`；若排行榜顯示男勇者，原因通常是同一工號目前最佳成績那筆是男勇者。
- 同一工號後續用女勇者但成績較差時，`playerRuns` 仍會保存女勇者該局，但 `leaderboard` 會保留較佳的男勇者紀錄。

### 17.2 修正

- 排行榜欄位由「角色」改為「最佳角色」，避免誤會為最近一次角色。
- 結算頁仍顯示「角色」，表示本次遊玩的角色。
- Firestore rules 改為用 `request.resource.data.completedAt` 是否落在活動期間判斷可否寫入，支援活動期間完成、稍後補記的成績。

### 17.3 驗證結果

- 正式 Firebase 角色診斷寫入測試完成，測試資料已刪除。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firestore rules 編譯與部署成功。
- Firebase Hosting 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。

---

## 18. 2026-06-02 本機多工號最佳成績回歸測試

狀態：**已完成**

### 18.1 完成內容

- 新增 `npm test`，以 Node 內建測試工具執行服務層回歸測試。
- 新增 `src/services/gameService.localLeaderboard.test.js`，用 mock localStorage 呼叫實際 `saveCompletedRun()`，不是只測單一排序函式。
- 測試覆蓋單機多工號情境：2 個不同工號、4 次遊玩紀錄，確認 `leaderboard` 依 `employeeKey` 保留 2 筆不同玩家最佳成績。
- 確認同工號較佳成績會覆蓋排行榜投影，較差或較慢紀錄不會覆蓋；角色欄位會保留最佳成績那一筆的 `characterType`。
- `firebaseClient` 與 `gameService` 改用 `env` 常數讀取 Vite 環境變數，讓服務層可在 Node 測試環境載入；瀏覽器行為不變。

### 18.2 驗證結果

- `npm test`：通過。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting 部署成功，`https://cyber-hero-level-up.web.app` 維持可用。

---

## 19. 2026-06-03 後台紀錄與 PWA 名稱驗收

狀態：**已完成並部署至正式 Firebase**

### 19.1 完成內容

- 排行榜讀取改用 `getLeaderboardSnapshot()`，可回傳資料來源，避免 Firebase 讀取失敗時本機暫存榜被誤認為正式榜。
- 管理員頁新增診斷欄位：排行榜筆數、待補記筆數、資料來源。
- 管理員頁會提示「排行榜有資料但遊玩紀錄為 0」的常見原因：本機暫存 fallback、不同 Firebase 專案、或舊資料只存在 `leaderboard`。
- 待補記佇列新增原因分類與中文說明，結果頁會顯示為何無法即時寫入。
- 補測 PWA 安裝名稱，確認 manifest、iOS title meta 與 HTML title 都是「我持續升級」。

### 19.2 驗證結果

- `npm test`：通過，3 個測試。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting / Firestore rules / Firestore indexes 已用 `--project cyber-hero-level-up` 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`。
- 線上 `manifest.webmanifest` 與 HTML meta/title 均確認為「我持續升級」。

### 19.3 iPhone PWA 測試注意事項

- iPhone 主畫面上的 PWA 是安裝時快取的 Web App；部署後若名稱沒有變，先刪除舊主畫面圖示，再從 Safari 重新加入。
- 若 Safari 仍讀到舊資源，先用 Safari 開啟 `https://cyber-hero-level-up.web.app` 並重新整理，再重新加入主畫面。
- 重裝後首次開啟請確認首頁、勇者榜、管理員頁診斷欄都有出現新版內容。

---

## 20. 2026-06-03 成績寫入 rules 拒絕修正

狀態：**已完成並部署至正式 Firebase**

### 20.1 診斷結論

- iPhone 滿分通關後仍顯示待補記，不是管理員帳號問題；管理頁可登入且資料來源為 `firebase`。
- 正式活動狀態仍開放，`endAt` 為 `2026-06-07T23:59:59Z`。
- 真正原因是程式送出的 `playerRuns.language` 可能為 `zh-Hant`，但 Firestore rules 原本只允許 `zh-TW`、`en`、`th`、`id`，導致匿名成績寫入被 rules 拒絕。

### 20.2 修正

- 前端預設語系改為 `zh-TW`。
- `saveCompletedRun()` 新成績寫入前會把 `zh-Hant` 正規化為 `zh-TW`。
- `syncPendingRuns()` 補登既有待補記資料時，也會修正舊 payload 的 `language`。
- Firestore rules 暫時允許 `zh-Hant`，避免舊 PWA 快取版本仍送出舊語系值時失敗。

### 20.3 驗證結果

- `npm test`：通過，4 個測試。
- `npm run lint`：通過。
- `npm run build`：通過。
- Firebase Hosting / Firestore rules 已用 `--project cyber-hero-level-up` 部署成功。
- `curl -I https://cyber-hero-level-up.web.app` 回 `HTTP/2 200`，線上首頁已更新至新版 bundle。
