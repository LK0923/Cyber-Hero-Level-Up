# Image Prompt Bible

版本：v0.1
日期：2026-05-17
用途：供主控 agent 使用 imagegen skill 產生一致風格素材。

---

## 1. 全域一致性規範

所有正式素材共用前綴：

```text
Q版日系RPG手機遊戲美術，3頭身 chibi，清楚黑色外輪廓，大眼睛，誇張表情，高彩度但乾淨，企業資訊安全教育主題，KUSO comedy，fantasy cyber security，mobile game asset，no heavy text in image，transparent background for characters and icons，consistent with existing male hero, female hero and phishing boss reference sheets
```

共同負面提示：

```text
realistic horror, gore, blood, scary corpse, sexualized outfit, revealing clothing, tiny unreadable text, corporate slide style, photo realistic, dark muddy colors, complex background behind character, inconsistent character design, extra fingers, deformed hands, watermark, logo, random text
```

輸出原則：

- 角色、Boss、技能圖示：透明背景 PNG 優先。
- 背景圖：16:9 橫圖，避免中央放太多細字。
- 正式圖像不要放大量文字，文字由前端 UI 顯示。
- 每批同角色圖都要帶相同髮型、服裝、武器、主色。

---

## 2. 主角一致性提示

### 2.1 男勇者

```text
Q版男勇者，資安戰士，深藍盔甲，紅色披風，黑棕色短髮，藍色大眼睛，巨劍，防火牆與鎖頭元素，熱血表情，藍色能量斬擊，企業資訊安全守護者，可愛搞笑RPG風格，乾淨清楚輪廓，適合手機遊戲，transparent background
```

動作變體：

- idle：站姿穩定，巨劍斜放，紅披風微飄。
- attack：向前揮劍，藍色弧形斬擊。
- hurt：皺眉後退，裝備有小火花，非血腥。
- victory：舉拳或舉劍歡呼，彩帶星星。

### 2.2 女勇者

```text
Q版女勇者，資安魔法師，紫色披風，棕色高馬尾，大紫蝴蝶結，紫粉大眼睛，金紫魔杖，魔法結界，鎖頭與星光元素，活潑可愛但企業友善，紫粉色魔法特效，防禦與淨化技能，日系RPG手機遊戲風格，清楚輪廓，誇張表情，transparent background
```

動作變體：

- idle：魔杖前持，紫色小星光環繞。
- attack：魔杖發射紫粉淨化光束。
- hurt：驚訝後退，結界出現裂痕，非血腥。
- victory：眨眼舉魔杖，星星與彩帶。

---

## 3. Boss Prompt

共同 Boss 前綴：

```text
Q版RPG資安Boss，黑紫色邪惡但搞笑，不恐怖，誇張表情，黃色發光眼睛，明確資安主題符號，手機遊戲怪物設計，chibi villain，清楚輪廓，黑紫光效，KUSO風格，適合企業資訊安全教育遊戲，transparent background
```

### 3.1 釣魚信件魔人

```text
黑色斗篷，紫色邪惡光效，釣魚竿，鉤子掛著信封，假登入頁小道具，邪笑表情，漂浮信封，延續既有關主1設定圖風格
```

### 3.2 密碼裸奔哥

```text
搞笑弱密碼Boss，破掉的密碼牌，開鎖圖示，遮羞牌寫著星號密碼但不要放可讀小字，紅色警示線，驚慌又得意的表情，黑紫敵方基底
```

### 3.3 USB 鬼王

```text
巨大USB幽靈王，不明裝置主題，USB插頭王冠，黑色煙霧，鬼火，詭異插孔，身上掛著問號標籤，搞笑嚇人但不可怕
```

### 3.4 假 IT 工程師

```text
冒充IT的社交工程Boss，假名牌，耳麥，筆電，偽裝面具，手上拿著驗證碼泡泡但不要有可讀文字，笑容可疑，像客服又像小反派
```

### 3.5 勒索病毒王

```text
勒索病毒王，黑紅紫配色，鎖鏈，倒數計時器圖示，勒索視窗小道具但不要可讀文字，加密檔案方塊，王冠，威脅感強但Q版搞笑
```

### 3.6 假 QR 商人

```text
假QR商人Boss，流動攤販造型，斗篷下有可疑笑容，手持QR code招牌但QR不要可掃描，假優惠券，放大鏡，貼紙覆蓋感，黑紫加黃警示色
```

### 3.7 更新拖延獸

```text
更新拖延獸，懶散小怪獸，抱著鬧鐘和稍後提醒按鈕但不要可讀文字，身上貼補丁貼紙，裂掉的系統盾牌，打哈欠表情，搞笑拖延感
```

### 3.8 權限濫用魔導士

```text
權限濫用魔導士，黑紫魔法袍，過大的皇冠，多把鑰匙，權限卷軸，管理員印章圖示，膨脹自大的表情，金色鑰匙光效
```

### 3.9 雲端洩密龍

```text
雲端洩密龍，Q版小龍，雲朵翅膀，破洞資料袋，外洩水流，公開連結鎖鏈斷裂，藍紫水流與黑紫邪氣，表情得意搞笑
```

### 3.10 暗黑勒索魔王

```text
Final Boss暗黑勒索魔王，黑色王冠，巨大鎖頭，病毒球，資料漩渦，多重資安威脅符號，黑紫紅配色，威嚴但Q版，搞笑邪惡，不恐怖
```

---

## 4. 技能卡圖示 Prompt

共同技能卡前綴：

```text
Q版RPG技能圖示，手機遊戲卡牌素材，高彩度，高對比，大型技能圖示，資訊安全主題，KUSO但清楚，華麗發光，transparent background，no text
```

1. 釣魚雷達鍋蓋盾：藍色盾牌、信封鉤子被雷達圈標記、鍋蓋造型防護。
2. 密碼穿褲褲腰帶：鎖頭、星號密碼、搞笑腰帶、藍色防護光。
3. USB 不插神指：手指比叉、USB 被封印、紅色禁止符號、藍白安全光。
4. 驗證碼守口如瓶術：玻璃瓶封住六位數驗證碼、嘴巴拉鍊、綠金光效，數字不可讀。
5. 斷網拔刀防擴散：刀光切斷網路線、勒索鎖鏈碎裂、紫金爆發光。
6. QR 照妖放大鏡：放大鏡照出 QR Code 後方的假面怪物，QR 不可掃描，綠金光。
7. 更新不拖延火箭炮：火箭炮發射補丁貼紙、鬧鐘爆開、藍色安全光。
8. 權限瘦身緊身衣：巨大皇冠縮小、鑰匙變少、綠金權限徽章。
9. 分享權限安全鎖：雲端資料夾上鎖、公開連結被剪斷、紫金安全結界。
10. 零信任不要亂信聖印：金紫聖印、鎖頭、驗證光環、暗黑魔王被封印。

---

## 5. 背景 Prompt

### 5.1 戰鬥背景

```text
Q版日系RPG手機遊戲戰鬥背景，深色科技空間，紫藍網格地板，漂浮信封、鎖頭、資料方塊符號，中央留出角色站位，左右兩側適合放玩家與Boss，清楚但不雜亂，16:9
```

### 5.2 抽卡背景

```text
Q版手機遊戲抽卡舞台，高對比發光，藍紫金色光束，星星和彩帶，中央留卡牌翻牌位置，華麗但乾淨，16:9
```

### 5.3 結算背景

```text
Q版RPG勝利結算背景，明亮彩帶，星星，安全鎖頭徽章，企業安全守護成功氛圍，中央留角色與分數UI空間，16:9
```

---

## 6. 破損階段 Prompt

男女主角各自使用原角色一致性提示，再附加：

1. damage_0：完整裝備，乾淨，精神飽滿。
2. damage_1：輕微髒污，披風有灰塵，小刮痕。
3. damage_2：武器或魔杖有裂痕，衣服有更多髒污。
4. damage_3：裝備破損，披風破角，表情狼狽但可愛。
5. damage_4：冒煙狼狽狀態，臉上灰塵，裝備焦黑，非血腥，搞笑表情。

---

## 7. 建議命名

- `hero_male_idle.png`
- `hero_male_attack.png`
- `hero_male_hurt.png`
- `hero_male_victory.png`
- `hero_female_idle.png`
- `hero_female_attack.png`
- `hero_female_hurt.png`
- `hero_female_victory.png`
- `boss_01_phishing_idle.png`
- `skill_01_phishing_shield.png`
- `bg_battle_cyber_arena.png`
- `bg_gacha_stage.png`
- `bg_victory_result.png`
