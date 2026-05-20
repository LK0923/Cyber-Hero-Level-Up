# Content / Art 整合指南

版本：v0.1
日期：2026-05-17
角色：Content/Art 整合 sub agent
範圍：10 關內容、Boss、技能卡、遊戲文案、圖片生成 prompt bible

---

## 1. 本階段依據

已閱讀並整合以下文件：

- `我持續升級企劃書.md`
- `MVP_開發規格書.md`
- `美術風格指南.md`

已檢查圖例：

- `圖例/男勇者設定圖.png`
- `圖例/女勇者設定圖.png`
- `圖例/男勇者技能卡.png`
- `圖例/女勇者技能卡.png`
- `圖例/關主1設定圖.png`

---

## 2. 內容總方向

《我持續升級》不是考試系統，而是用 Q 版 RPG 戰鬥包裝的企業資安教育體驗。

本階段內容原則：

- 題目要像 Boss 發招，不像測驗卷。
- 選項要能轉化成技能按鈕或反擊選擇。
- 答對回饋要強化正確資安行為。
- 答錯回饋要好笑但不羞辱玩家。
- Boss 走 KUSO 路線，但避免恐怖、血腥或讓內訓壓力過高。
- 技能卡名稱要好記、誇張、有梗，同時對應清楚資安觀念。
- 圖像素材盡量不要烘焙大量文字，文字由前端 UI 呈現，利於多語系。

---

## 3. 圖例風格觀察

### 3.1 主角

- 三頭身 Q 版比例，頭大、眼大、輪廓清楚。
- 男勇者是深藍盔甲、紅披風、藍色能量斬擊，定位是近戰與防禦。
- 女勇者是紫色披風、金粉點綴、魔杖與紫粉魔法，定位是結界與淨化。
- 表情誇張但友善，適合手機小尺寸呈現。
- 破損階段以髒污、裂痕、破布、冒煙表現，不走血腥或痛苦路線。

### 3.2 Boss

- 已有「釣魚信件魔人」可作為所有 Boss 的敵方模板。
- 共同基底：黑紫斗篷、黃眼、邪笑、誇張表情、主題道具。
- 場景基底：深色科技空間、紫色漩渦、漂浮主題符號。
- Boss 要能「一眼看出資安風險」，每隻至少有一個強符號。

### 3.3 技能卡

- 卡面高彩度、高對比、明確稀有度。
- R 偏藍、SR 偏綠金、SSR 偏紫金。
- 圖示大於文字；正式遊戲建議將卡名與說明交給前端 UI。
- 男/女勇者可以共用技能概念，但人物姿態與能量顏色需分性別版本。

---

## 4. 10 關內容規劃

完整資料已放入 `src/data/content.zh-TW.json`，以下為摘要。

| 關卡 | Boss | 主題 | 技能卡 | 稀有度 |
|---:|---|---|---|---|
| 1 | 釣魚信件魔人 | Phishing | 釣魚雷達鍋蓋盾 | R |
| 2 | 密碼裸奔哥 | 弱密碼 | 密碼穿褲褲腰帶 | R |
| 3 | USB 鬼王 | 不明裝置 | USB 不插神指 | R |
| 4 | 假 IT 工程師 | 社交工程 | 驗證碼守口如瓶術 | SR |
| 5 | 勒索病毒王 | Ransomware | 斷網拔刀防擴散 | SSR |
| 6 | 假 QR 商人 | QR 詐騙 | QR 照妖放大鏡 | SR |
| 7 | 更新拖延獸 | Patch | 更新不拖延火箭炮 | R |
| 8 | 權限濫用魔導士 | 權限管理 | 權限瘦身緊身衣 | SR |
| 9 | 雲端洩密龍 | 資料外洩 | 分享權限安全鎖 | SSR |
| 10 | 暗黑勒索魔王 | 綜合題 | 零信任不要亂信聖印 | SSR |

---

## 5. 內容資料檔

已建立：

- `src/data/content.zh-TW.json`

資料包含：

- `meta`：版本、語系、內容說明
- `heroes`：男勇者 / 女勇者定位與 UI 文案
- `stages`：10 關題庫、Boss 台詞、答案、解說、技能卡
- `uiCopy`：首頁、資料告知、表單、結算、排行榜、錯誤提示
- `damageStates`：裝備破損階段文案

前端可先以此檔作為固定題庫來源，後續若要多語系，可複製為：

- `content.en.json`
- `content.th.json`
- `content.id.json`

---

## 6. 圖片生成 Prompt Bible

已建立：

- `assets/prompts/image-prompt-bible.md`

內容包含：

- 全域一致性規範
- 負面提示詞
- 主角一致性提示
- 10 位 Boss 設計提示
- 10 張技能卡圖示提示
- 場景背景提示
- 角色破損階段提示
- 輸出尺寸與命名建議

---

## 7. 建議主控 agent 後續生成資產清單

本 sub agent 依指示不直接呼叫 imagegen。建議主控 agent 用 imagegen skill 依 `assets/prompts/image-prompt-bible.md` 生成以下資產。

### 7.1 MVP 優先素材

1. `hero_male_idle.png`
2. `hero_male_attack.png`
3. `hero_male_hurt.png`
4. `hero_male_victory.png`
5. `hero_female_idle.png`
6. `hero_female_attack.png`
7. `hero_female_hurt.png`
8. `hero_female_victory.png`
9. `boss_01_phishing_idle.png` 到 `boss_10_final_idle.png`
10. `skill_01_phishing_shield.png` 到 `skill_10_zero_trust_seal.png`
11. `bg_battle_cyber_arena.png`
12. `bg_gacha_stage.png`
13. `bg_victory_result.png`

### 7.2 第二優先素材

1. 每位 Boss 的 `attack`、`hurt`、`defeated`
2. 男女主角各 5 階破損狀態
3. Boss portrait 頭像
4. PWA icon
5. 首頁主視覺

---

## 8. 一致性提示

圖片生成時請固定使用以下描述作為所有 prompt 的共同前綴：

```text
Q版日系RPG手機遊戲美術，3頭身 chibi，清楚黑色外輪廓，大眼睛，誇張表情，高彩度但乾淨，企業資訊安全教育主題，KUSO comedy，fantasy cyber security，mobile game asset，no heavy text in image，transparent background for characters and icons，consistent with existing male hero, female hero and phishing boss reference sheets
```

共同負面提示：

```text
realistic horror, gore, blood, scary corpse, sexualized outfit, revealing clothing, tiny unreadable text, corporate slide style, photo realistic, dark muddy colors, complex background behind character, inconsistent character design, extra fingers, deformed hands, watermark, logo, random text
```

---

## 9. 待主控確認事項

- 10 題題目是否需要資安單位或 HR 審稿。
- Boss 名稱是否維持目前 KUSO 強度，尤其「密碼裸奔哥」是否符合企業內部語氣。
- 技能卡稀有度分配是否要與答題難度或關卡後段強度綁定。
- MVP 是否先只產出 idle/attack/hurt/victory 4 動作，其他用前端動畫補足。

---

## 10. 階段紀錄

### 2026-05-17 Content/Art 第一階段

已完成：

- 整合三份企劃、規格、美術文件。
- 檢查 5 張圖例並抽出一致風格規範。
- 建立 10 關繁中題庫與 Boss / 技能卡資料。
- 建立 UI 文案、破損階段文案、角色定位文案。
- 建立圖片生成 prompt bible。

未執行：

- 未實際生成圖片。
- 未修改前端遊戲程式。
- 未修改 Firebase 規格或資料庫設定。

下一階段建議：

- 主控 agent 審核題庫與 Boss 名稱。
- 主控 agent 用 imagegen skill 產生 MVP 優先素材。
- Frontend agent 將 `src/data/content.zh-TW.json` 串入遊戲流程。
