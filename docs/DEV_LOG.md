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


