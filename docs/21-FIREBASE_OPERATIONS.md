# 《我持續升級》Firebase 操作說明

## 2026-12-31 · 0.2.0

[版本紀錄](RELEASE-0.2.0.md)　先更新 battle，再發布 Hosting。無 bank 的活動視為 classic，事件題庫需要支援版本的客戶端。保留原有 Firebase 資料及清理排程。遇到舊快取請重開，勿更換瀏覽器以免遺失續玩憑證。

---

## 2026-12-31 · battle-spaces-v1

[正式發布與驗收](RELEASE-battle-spaces-v1.md) · [對戰時空操作](03-BATTLE-SPACES-PLAN.md)

新版提供金邊盾圖示、獨立試玩與對戰入口、Google 管理員、限時配對、勇者榜與匯出。Firebase Hosting、Functions 與排程已發布。65 項測試、500 人模擬、正式站離線十關與未授權拒絕均通過。待實機與正式管理員登入演練。下方為歷史版本。

---

## 2026.12.30-pulse 公開試玩

[發布與驗收紀錄](RELEASE-2026-12-30-pulse.md)使用原站的 [手機入口](https://cyber-hero-level-up.web.app/play?v=20261230-pulse)。首次載入請連線，等到「十關可離線玩」再切換離線。新入口避開前一版攔截首頁導覽的快取，根網址仍可使用。`/play`、首頁與 `sw.js` 需要重新驗證快取。

只部署 `npm run build` 產生的 `dist` 到 Firebase Hosting。檢查 `scripts/check-public.mjs` 的清單、音訊和雜湊，再比對正式站檔案及離線重開。請保留裝置上既有的待同步成績。活動表單、後台與排行榜維持關閉，Firestore 和 Auth 不在本次發布範圍。

## 2026.12.30-forge 公開試玩

[前一版發布紀錄](RELEASE-2026-12-30.md)。執行 `npm run build` 後只部署 `dist` 至 Hosting。建置和部署前均執行 `scripts/check-public.mjs`。預設不連線至 Firestore 或 Auth，保留既有雲端資料。舊活動流程僅供本機開發，可用 `npm run dev:event`。下列活動營運內容屬歷史參考。

更新日期：2026-05-23
負責範圍：AG / Firebase 資料
狀態：**新正式專案已部署** — Firebase 專案 `cyber-hero-level-up` 已上線

## 1. 本次已建立的 Firebase 檔案

| 檔案 | 用途 |
|---|---|
| `firebase.json` | Hosting、Firestore rules、indexes、Emulator 本地設定 |
| `firestore.rules` | Security Rules 草案 |
| `firestore.indexes.json` | 排行榜與後台查詢需要的複合索引草案 |
| `.firebaserc` | 正式專案 alias，`default` 指向 `cyber-hero-level-up` |
| `.firebaserc.example` | 專案別名範例，供其他環境參考 |
| `.env.example` | 前端 Firebase / Emulator 環境變數範例 |
| `src/services/firebaseClient.js` | Firebase SDK 初始化與 Emulator 連線切換 |
| `src/services/gameService.js` | 活動狀態、完成紀錄、排行榜與管理匯出 service |
| `docs/20-FIREBASE_SCHEMA.md` | 資料模型、權限與 CSV 匯出建議 |
| `docs/21-FIREBASE_OPERATIONS.md` | 本地操作、審視流程與後續注意事項 |

目前已建立 `.firebaserc` 並綁定正式 Firebase 專案 `cyber-hero-level-up`。若在其他機器或其他 Firebase 專案操作，請先確認 `.firebaserc` 的 `projects.default`，避免部署到錯誤專案。

2026-05-23 已將本地正式目標由舊專案切換為 `cyber-hero-level-up`，並完成新 Firebase project、Web App SDK 設定、Hosting、Firestore rules / indexes、Email/Password Auth provider 與主要資料遷移。舊專案的 Auth 帳號已用原 hash 設定匯入新專案，保留 UID 與 custom claim；Firestore 已搬遷 `appConfig`、`adminUsers`、`leaderboard`、`playerRuns` 四個集合。

## 1.1 前端環境變數

正式或 Emulator 模式請先複製：

```bash
cp .env.example .env.local
```

必要欄位：

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

Emulator 模式：

```text
VITE_USE_FIREBASE_EMULATOR=true
VITE_FIRESTORE_EMULATOR_HOST=127.0.0.1
VITE_FIRESTORE_EMULATOR_PORT=8080
```

若沒有設定 `VITE_FIREBASE_*`，前端會自動改用 localStorage fallback，可測完整遊戲、排行榜與 CSV 匯出，但不會寫入 Firestore。

## 2. 本地 Emulator 建議流程

前置條件：

- 安裝 Node.js。
- **安裝 Java Runtime (JRE)**：Firestore 模擬器需要 Java 環境才能啟動。若 Mac 未安裝，可使用 Homebrew 安裝：
  ```bash
  brew install openjdk
  ```
- 不需要登入 Firebase，也不需要連正式專案即可本機跑 Emulator。

💡 **常見問題與排除方式**：
1. **macOS 連接埠 5000 衝突**：
   macOS 的「控制中心 (AirPlay 接收器)」預設會佔用 port `5000`，導致 Hosting 模擬器啟動失敗。因為開發時主要使用 Vite (`localhost:5173`) 運作前端，因此**可以直接排除 hosting 模擬器**，只啟動資料庫與驗證服務：
   ```bash
   npx firebase-tools emulators:start --only firestore,auth
   ```
2. **註冊管理者帳號失敗 / 權限不足**：
   * 註冊模擬器帳號時，必須確保 **Firestore 與 Auth 兩者皆為啟動狀態**。
   * 若在 Firestore 離線時點擊註冊，只會在 Auth 中產生帳號，而無法在 Firestore 中寫入 `adminUsers` 的管理權限文檔，這會導致登入成功但無法讀取數據或清除排行。
   * **修復方式**：在模擬器全開狀態下，使用另一個**全新信箱**重新點選「註冊模擬器帳號」；或至 Emulator UI 的 Firestore 頁面手動新增 `adminUsers/{UID}` 文件，並設定欄位 `email` (string) 與 `isAdmin` (boolean: `true`)。

建議指令：

```bash
# 最推薦：只啟動有使用到的資料庫與驗證服務，避免 port 5000 衝突
npx firebase-tools emulators:start --only firestore,auth
```
或啟動所有設定的模擬器（可能需關閉 AirPlay 接收器釋放 port 5000）：
```bash
npx firebase-tools emulators:start
```

Emulator UI：

```text
http://127.0.0.1:4000
```

Firestore Emulator：

```text
127.0.0.1:8080
```

Hosting Emulator：

```text
http://127.0.0.1:5000
```

## 3. 初始測試資料

在 Emulator UI 手動新增：

```text
appConfig/eventStatus
```

範例欄位：

```json
{
  "isOpen": true,
  "startAt": "2026-06-01T00:00:00+08:00",
  "endAt": "2026-06-07T23:59:59+08:00",
  "mode": "open",
  "message": "活動開放中，準備升級！",
  "allowLeaderboardAfterClose": true,
  "updatedAt": "serverTimestamp",
  "updatedBy": "local-admin"
}
```

正式程式寫入時，`updatedAt`、`createdAt`、`updatedAt` 類欄位需使用 Firebase `serverTimestamp()`。

## 4. 前端 service 實作約定

玩家完成遊戲時現在由 `saveCompletedRun(...)` 透過 transaction 做兩件事：

1. 新增 `playerRuns/{runId}`。
2. 新增或更新 `leaderboard/{employeeKey}`。

建議流程：

```text
read appConfig/eventStatus
validate event is open
build run payload
create playerRuns/{runId}
read leaderboard/{employeeKey}
if no entry or this run is better:
  set leaderboard/{employeeKey}
```

排行榜查詢：

```text
leaderboard
  orderBy("score", "desc")
  orderBy("durationSeconds", "asc")
  orderBy("completedAt", "asc")
  limit(10)
```

管理頁查詢：

```text
playerRuns
  orderBy("completedAt", "desc")
```

目前前端已提供「管理匯出」頁：

- localStorage fallback：可直接讀本機測試紀錄並匯出 CSV。
- Firebase 模式：管理者登入後會讀 `playerRuns`。正式專案目前已完成 Email/Password Auth、custom claim `admin:true` 與 `adminUsers/{uid}` 文件設定；一般未登入使用者仍不可讀取個資紀錄。

員工單人歷史查詢：

```text
playerRuns
  where("employeeNo", "==", "M0001")
  orderBy("score", "desc")
  orderBy("durationSeconds", "asc")
```

## 5. Security Rules 審視重點

目前 rules 採 MVP 權限策略：

- `appConfig/eventStatus`：所有人可讀，只有管理者可寫。
- `playerRuns`：活動開放期間，未登入玩家可新增格式正確的紀錄；不可讀、不可改、不可刪。
- `leaderboard`：所有人可讀；活動開放期間，未登入玩家可建立或更新自己的最佳成績投影。
- `adminUsers`：只允許管理者管理。

管理者判斷：

```text
request.auth.token.admin == true
或
adminUsers/{uid} 文件存在
```

管理者須有 Auth 的 `admin:true` 聲明和對應的 `adminUsers/{uid}` 文件。請由授權人員在主控台確認。

## 6. 後台與 CSV 匯出建議

MVP 後台建議使用「管理檢視頁 + Firebase Auth」：

- 管理者登入後讀 `playerRuns`。
- 前端把資料轉成 CSV 並下載。
- 不在 Firestore 另存匯出檔，避免個資副本增加。

CSV 內容應包含：

- `employeeNo`，由前端輸入的四位數字加上 `M` 前綴後寫入，例如玩家輸入 `0001`，後台儲存 `M0001`
- `realName`
- `nickname`
- `score`
- `correctCount`
- `wrongCount`
- `durationSeconds`
- `completedAt`
- 10 題選項與正誤

排行榜公開頁只能讀 `leaderboard`，不得查 `playerRuns`，避免公開個資。

## 7. 上線前檢查清單

- 確認活動開始 / 結束時間。
- 確認是否限制同一員工每日遊玩次數。
- 確認管理者 Auth 方式：Google 登入、Email 登入或 custom claims。
- 確認 `eventId` 命名。
- 確認 `employeeKey` 產生方式。
- 確認是否要加入 App Check。
- 用 Emulator 測試以下案例：
  - 活動未開始時不能寫 `playerRuns`。
  - 活動結束時不能寫 `playerRuns`。
  - 寫入 Firestore 的工號不是 `M0001` 格式時被拒絕；玩家端只輸入四位數字，送出前由程式組成完整工號。
  - 分數不是 `correctCount * 10` 時被拒絕。
  - 排行榜較差成績不能覆蓋較佳成績。
  - 未登入使用者不能讀 `playerRuns`。
  - 一般使用者不能改 `appConfig/eventStatus`。

## 8. 後續第二階段建議

若活動重要性提高，建議升級：

- Cloud Functions 負責計分與排行榜 transaction。
- App Check 限制來源。
- 管理者 CSV 匯出改由 Cloud Functions 產生。
- BigQuery 或 Looker Studio 做活動成效分析。
- Firestore TTL 或保留政策，依公司個資治理規則清理資料。

---

## 9. 正式部署資訊（2026-05-23）

### 9.1 Firebase 正式專案

| 項目 | 內容 |
|---|---|
| Project ID | `cyber-hero-level-up` |
| Hosting URL | https://cyber-hero-level-up.web.app |
| Firebase Console | https://console.firebase.google.com/project/cyber-hero-level-up/overview |
| Firestore Database | `(default)` — rules 與 indexes 已部署 |
| Authentication | Email/Password 已啟用 |

### 9.2 管理者權限

請在 Firebase Console 核對管理者聲明與 `adminUsers/{uid}` 文件。用戶識別資料不存入公開文件。

### 9.3 活動狀態初始設定

`appConfig/eventStatus` 文件已搬遷至新專案，目前值如下：

```json
{
  "isOpen": true,
  "mode": "open",
  "startAt": "2026-05-21T00:00:00Z",
  "endAt": "2026-06-07T23:59:59Z",
  "message": "活動開放中，準備升級！",
  "allowLeaderboardAfterClose": true,
  "updatedBy": "admin"
}
```

> [!NOTE]
> `updatedAt` 欄位在正式寫入時需使用 `serverTimestamp()`。初始文件由舊專案資料搬遷而來，不含此欄位，不影響讀取功能；若需更新請透過 Firebase Console、Admin SDK 或已授權管理介面補充。

### 9.4 本地開發 vs 線上環境切換

| 環境 | 設定檔 | Emulator |
|---|---|---|
| 本地開發 | `.env.local` | `VITE_USE_FIREBASE_EMULATOR=true` |
| 線上正式 | `.env.production` | `VITE_USE_FIREBASE_EMULATOR=false` |

> [!IMPORTANT]
> `.env.production` 已加入 `.gitignore`，不會被推送至 GitHub。如需在其他機器部署，請參考 `.env.example` 並填入正式 Firebase SDK 設定。

### 9.5 版本控制中的 Firebase 設定

- `.firebaserc`：保留正式專案 alias，以及 Firebase CLI 產生的 `targets`、`etags` 欄位。
- `firebase.json`：保留 Hosting、Firestore、Emulator 設定，並加入 `auth.providers.emailPassword=true` 作為目前正式 Auth provider 已啟用的專案註記。
- 實際 Auth provider 啟用狀態仍以 Firebase Console 為準；`firebase.json` 不應取代正式環境檢查。

### 9.6 難度欄位

2026-05-23 新增 `difficulty` 欄位：

- `playerRuns.difficulty`：記錄該次遊玩難度。
- `leaderboard.difficulty`：記錄目前最佳成績所屬難度。
- 允許值：`easy`、`normal`、`hard`。
- 若調整 Firestore rules，需與前端部署同步，避免新舊欄位不一致造成寫入失敗。
- 舊遷移榜單資料可能沒有 `difficulty` 欄位；前端讀取公開排行榜時會以 `normal` 相容處理。

### 9.7 排行榜讀寫檢查

2026-05-23 針對玩家回報「不同工號完成遊戲後排行榜未出現」進行檢查：

- 正式 `appConfig/eventStatus` 仍為 open，活動期間涵蓋目前日期。
- 正式 Firestore 匿名寫入測試成功，可建立 `playerRuns/{runId}` 與 `leaderboard/{employeeKey}`；測試資料已刪除。
- 2026-05-30 後，正式 Firebase 查詢成功時不再合併 localStorage 榜單，避免正式活動榜單被本機資料誤導。
- 進入排行榜前會重新讀取資料，降低玩家剛完成結算後看到舊榜單的機率。

### 9.8 待補記佇列

2026-05-30 起，正式 Firebase 啟用時改用待補記策略：

- `saveCompletedRun()` 遠端寫入成功時才顯示「成績紀錄完成」。
- 若遠端寫入失敗，資料會寫入瀏覽器 `cyberHero.pendingRuns.v1` 待補記佇列，結算頁顯示待補記訊息，不把本機暫存偽裝成正式完成。
- `syncPendingRuns()` 會在排行榜讀取前與瀏覽器恢復連線時自動重試，把待補記資料寫回 `playerRuns` 與 `leaderboard` transaction。
- 成功補記後才會從待補記佇列移除；仍失敗則保留 attempts、lastError、lastAttemptAt 供後續重試。
- 未啟用 Firebase 的本機 / Emulator 測試模式仍可使用 localStorage fallback。

### 9.9 角色欄位與延遲寫入規則

2026-06-02 針對「女勇者看起來記成男勇者」與延遲補記進行檢查：

- 正式 Firebase 診斷寫入確認：女勇者新工號寫入後，`leaderboard.characterType` 為 `female`。
- Firebase rules 只驗證 `characterType in ["male", "female"]`，不會轉換角色值。
- `leaderboard` 是每位員工最佳成績投影；若同工號先以男勇者取得較佳成績，後續女勇者較差成績只會新增 `playerRuns`，不會覆蓋 `leaderboard`。
- Firestore rules 已由 `request.time` 活動期間判斷改為 `request.resource.data.completedAt` 活動期間判斷，支援活動期間完成、稍後由待補記佇列同步的成績。
- 這個調整會讓補記依「完成時間」判斷，不因同步時間較晚而被拒絕；排行榜仍保留「更高分、同分更短時間、同分同時間更早完成」的最佳成績規則。

### 9.10 本機多工號最佳成績測試

2026-06-02 新增服務層回歸測試，確保未啟用 Firebase 的單機 localStorage fallback 符合正式規則：

- 測試命令：`npm test`。
- 測試檔案：`src/services/gameService.localLeaderboard.test.js`。
- 測試直接呼叫 `saveCompletedRun()`，並以 mock localStorage 驗證 `cyberHero.playerRuns.v1` 與 `cyberHero.leaderboard.v1`。
- 單機同時測試多個不同工號時，排行榜以 `employeeKey` 分開保存，每個工號只保留最佳成績投影。
- 同一工號較佳成績會更新 `score`、`durationSeconds`、`nickname`、`characterType`；較差或同分較慢成績不會覆蓋原本最佳角色。
