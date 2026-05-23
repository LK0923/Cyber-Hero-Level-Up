# 《我持續升級》Firebase 資料模型草案

更新日期：2026-05-23
負責範圍：Firebase資料 sub agent
狀態：本地草案，尚未連線上 Firebase、尚未部署

## 1. 設計結論

MVP 使用 Firebase 輕量組合：

- Firebase Hosting：部署 React / Phaser / PWA 前端。
- Cloud Firestore：儲存活動開關、遊玩紀錄、排行榜資料。
- Firebase Authentication：玩家第一版不登入；管理者若做後台檢視頁，建議使用 Google 登入或 Email 登入。
- Firebase Emulator Suite：本機審視與測試 rules。

題庫、Boss、技能卡、素材路徑第一版仍放在前端資料檔，不進 Firestore。這能降低讀取量、降低維護複雜度，也符合目前企劃「固定 10 題」與「一週活動」的 MVP 範圍。

## 2. Collection 總覽

| Collection / Document | 用途 | 玩家可讀 | 玩家可寫 | 管理者可讀寫 |
|---|---|---:|---:|---:|
| `appConfig/eventStatus` | 活動開關、活動期間、結束後排行榜策略 | 是 | 否 | 是 |
| `playerRuns/{runId}` | 每一次完整遊玩紀錄，含個資與答題明細 | 否 | 僅 create | 是 |
| `leaderboard/{employeeKey}` | 每位員工最佳成績的公開排行榜投影 | 是 | 僅 create / 更佳成績 update | 是 |
| `adminUsers/{uid}` | 後台管理者 allowlist | 否 | 否 | 是 |

## 3. `appConfig/eventStatus`

建議固定文件路徑：

```text
appConfig/eventStatus
```

欄位：

| 欄位 | 型別 | 範例 | 說明 |
|---|---|---|---|
| `isOpen` | boolean | `true` | 是否開放新遊玩紀錄寫入 |
| `startAt` | timestamp | `2026-06-01T00:00:00+08:00` | 活動開始時間 |
| `endAt` | timestamp | `2026-06-07T23:59:59+08:00` | 活動結束時間 |
| `mode` | string | `open` | `beforeOpen` / `open` / `closed` / `maintenance` |
| `message` | string | `活動開放中，準備升級！` | 前端顯示訊息 |
| `allowLeaderboardAfterClose` | boolean | `true` | 活動結束後是否仍允許看排行榜 |
| `updatedAt` | timestamp | server timestamp | 最後更新時間 |
| `updatedBy` | string | admin email or uid | 最後更新者 |

前端首頁先讀這份文件：

- `beforeOpen`：顯示尚未開始與開始時間。
- `open` 且目前時間在活動區間內：允許開始遊戲。
- `maintenance`：暫停遊玩，顯示維護訊息。
- `closed`：禁止新遊戲開始，依 `allowLeaderboardAfterClose` 決定是否顯示排行榜。

## 4. `playerRuns/{runId}`

用途：保存每次完整遊玩的原始紀錄，供後台檢視、CSV 匯出、成效分析使用。

`runId` 建議由前端產生隨機 UUID。玩家只能新增，不能修改或刪除。

欄位：

| 欄位 | 型別 | 說明 |
|---|---|---|
| `eventId` | string | 活動代號，例如 `2026-security-week` |
| `employeeNo` | string | 後台儲存員工編號，格式 `M0001`；前端玩家只輸入四位數字，例如 `0001`，寫入前組成 `M0001` |
| `employeeKey` | string | `employeeNo` 正規化後的 SHA-256 雜湊，用於排行榜文件 ID |
| `realName` | string | 真實姓名，僅後台使用 |
| `nickname` | string | 排行榜顯示暱稱，2 到 12 字 |
| `language` | string | `zh-TW`，預留 `en` / `th` / `id` |
| `difficulty` | string | `easy` / `normal` / `hard` |
| `characterType` | string | `male` / `female` |
| `consentAccepted` | boolean | 必須為 `true` |
| `consentAcceptedAt` | timestamp | 同意資料使用告知時間 |
| `score` | number | 0 到 100，每題 10 分 |
| `correctCount` | number | 0 到 10 |
| `wrongCount` | number | 0 到 10 |
| `durationSeconds` | number | 從第 1 關開始到第 10 關完成 |
| `damageLevel` | number | 0 到 4，對應裝備破損階段 |
| `skillCardKeys` | array | 答對取得的技能卡 key |
| `answers` | array | 10 題答題摘要 |
| `startedAt` | timestamp | 遊戲開始時間 |
| `completedAt` | timestamp | 遊戲完成時間 |
| `createdAt` | timestamp | 寫入時間，使用 server timestamp |
| `clientVersion` | string | 前端版本或 build id |

`answers` 建議格式：

```json
[
  {
    "stageNo": 1,
    "questionId": "q01_phishing",
    "bossKey": "phishing_demon",
    "topic": "Phishing",
    "selectedOption": "C",
    "correctOption": "C",
    "isCorrect": true,
    "answeredAtOffsetSeconds": 23
  }
]
```

Rules 目前只驗證 `answers` 是 10 筆陣列，細項格式建議由前端 service 與測試保證。若後續升級 Cloud Functions，可把答案判定與細項驗證移到可信後端。

## 5. `leaderboard/{employeeKey}`

用途：公開排行榜只顯示每位員工最佳紀錄，不公開員工編號、姓名或部門。

`employeeKey` 建議為 `SHA-256(normalizedEmployeeNo + eventSalt)`，避免排行榜文件 ID 直接暴露工號。`eventSalt` 不應寫在前端公開原始碼；若第一版完全無後端，則此遮蔽只能降低直覺辨識，不能視為強隱私保護。

欄位：

| 欄位 | 型別 | 說明 |
|---|---|---|
| `eventId` | string | 活動代號 |
| `employeeKey` | string | 與文件 ID 相同 |
| `bestRunId` | string | 對應最佳成績的 `playerRuns/{runId}` |
| `nickname` | string | 公開顯示 |
| `difficulty` | string | 目前最佳成績所屬難度 |
| `characterType` | string | `male` / `female` |
| `score` | number | 公開顯示 |
| `correctCount` | number | 內部排序 / 顯示可用 |
| `durationSeconds` | number | 同分排序，公開顯示 |
| `completedAt` | timestamp | 同分且同秒時，較早完成優先 |
| `updatedAt` | timestamp | 寫入時間 |

排行榜查詢：

```text
leaderboard
  orderBy score desc
  orderBy durationSeconds asc
  orderBy completedAt asc
  limit 10
```

排序規則符合企劃：

1. 分數高者優先。
2. 同分時通關時間短者優先。
3. 若仍相同，較早完成者優先。
4. 同一員工只保留最佳紀錄。

## 6. 後台檢視與 CSV 匯出

MVP 可有兩種實作：

| 方案 | 優點 | 限制 |
|---|---|---|
| Firebase Console | 不需額外開發，最快可用 | 不適合非技術管理者、CSV 整理較手動 |
| 前端管理檢視頁 | 可做儀表板與一鍵 CSV | 需要 Firebase Auth 與管理者權限設計 |

建議第一版管理檢視頁只做讀取與匯出，不做題庫 / Boss / 技能卡管理。

管理頁建議查詢：

- 總參與人數：依 `employeeKey` 去重。
- 總遊玩次數：`playerRuns` 筆數。
- 平均分數：`playerRuns.score` 平均。
- 平均通關時間：`playerRuns.durationSeconds` 平均。
- 最常答錯題目：統計 `answers[].isCorrect == false`。
- 排行榜 Top 10：讀 `leaderboard`。

CSV 匯出建議欄位：

```text
eventId,runId,employeeNo,realName,nickname,language,characterType,
score,correctCount,wrongCount,durationSeconds,damageLevel,
skillCardKeys,completedAt,clientVersion,
q01,q02,q03,q04,q05,q06,q07,q08,q09,q10
```

答題欄位可用 `selectedOption/isCorrect` 格式，例如 `C/true`，方便 Excel 篩選。

## 7. 防作弊與安全界線

目前企劃第一版玩家不登入，也不使用 Cloud Functions。這代表：

- Firestore Rules 可以限制欄位格式、分數範圍、排行榜只能更新成更佳成績。
- Rules 不能完全證明玩家真的照題目逐題作答。
- 前端直寫 Firestore 的排行榜資料有低成本 MVP 的便利性，但不是高強度防作弊架構。

若老大後續希望提高可信度，建議第二階段加 Cloud Functions：

- `submitRun` callable function：由後端依題庫計算分數。
- `updateLeaderboard` transaction：由後端保證同員工最佳成績。
- `exportRunsCsv` HTTPS function：只允許管理者下載。
- App Check：降低非正式前端濫用。

## 8. 圖像與多語系關聯

依美術文件，正式素材不應把大量文字烘焙在圖裡。Firebase 資料層也不存美術二進位檔：

- 角色、Boss、技能卡圖由前端 assets 或後續 Cloud Storage 管理。
- `playerRuns.characterType` 只記錄 `male` / `female`。
- `answers.questionId`、`bossKey`、`skillCardKeys` 對應前端資料檔。
- 後續多語系只換前端文字資料，不需要改已儲存的遊玩紀錄。
