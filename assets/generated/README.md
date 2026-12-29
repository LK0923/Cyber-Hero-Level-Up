# Generated Art Assets v1

## 2026.12.30-forge 角色圖集

`forge/` 的透明 WebP 由原創角色圖整理成 896 × 896，每張有四格 448 × 448 姿勢，依左上、右上、左下、右下讀取。

- `forge-{male,female}-idle.webp` 依序為 Lv.1 至 Lv.4。
- 每階的 `moves` 為蓄力、出招、受擊、勝利。`wear` 為髒污、武器裂痕、裝甲破損、冒煙。
- `forge-boss1.webp` 至 `forge-boss10.webp` 為待機、蓄力、出招、落敗。
- 技能卡沿用原有圖檔。新封面為 `public/forge-cover.webp`。其餘舊角色圖保留作為歷史素材。

日期：2026-05-18

本資料夾收錄第一批由 imagegen skill 產出的遊戲美術素材。整體方向依據 `美術風格指南.md` 與 `assets/prompts/image-prompt-bible.md`：

- Q 版日系 RPG
- 企業資安教育
- KUSO 但不恐怖
- 高彩度、清楚外輪廓、適合手機小尺寸
- 圖像盡量不烘焙可讀文字，正式文字由前端 UI 呈現

## 目錄

- `sheets/`：原始生成母版，用於風格確認與後續精修。
- `characters/`：由勇者母版切出的男女勇者狀態圖。
- `characters/damage/`：由透明勇者圖前端合成的男女勇者 5 階破損圖。
- `bosses/`：由 BOSS 母版切出的 10 關 BOSS 狀態圖。
- `cards/`：由男女勇者技能包母版切出的單張技能卡圖。

## 勇者狀態圖

來源母版：

- `sheets/heroes_action_sheet_v1.png`

已切圖：

- `characters/hero_male_idle_v1.png`
- `characters/hero_male_attack_v1.png`
- `characters/hero_male_success_v1.png`
- `characters/hero_male_failure_v1.png`
- `characters/hero_female_idle_v1.png`
- `characters/hero_female_attack_v1.png`
- `characters/hero_female_success_v1.png`
- `characters/hero_female_failure_v1.png`

前端使用的是同名 `_alpha.png` 版本，已移除淺色背景：

- `characters/hero_male_idle_v1_alpha.png`
- `characters/hero_male_attack_v1_alpha.png`
- `characters/hero_male_success_v1_alpha.png`
- `characters/hero_male_failure_v1_alpha.png`
- `characters/hero_female_idle_v1_alpha.png`
- `characters/hero_female_attack_v1_alpha.png`
- `characters/hero_female_success_v1_alpha.png`
- `characters/hero_female_failure_v1_alpha.png`

## 勇者破損圖

2026-05-19 新增正式前端破損視覺層用 PNG，每位勇者各 5 階：

```text
characters/damage/hero_{male|female}_damage_stage_{0-4}_v1_alpha.png
```

階段定義：

- `stage_0`：完整裝備。
- `stage_1`：髒污。
- `stage_2`：髒污與裂痕。
- `stage_3`：裂痕、焦黑與重損。
- `stage_4`：失敗姿勢、焦黑與煙霧。

這批圖目前由既有透明勇者圖合成，讓前端可直接引用穩定 PNG；後續若美術精修，只要替換同名檔案即可。

輔助檢查圖：

- `characters/damage/damage_contact_sheet_v1.jpg`

## BOSS 狀態圖

來源母版：

- `sheets/bosses_01_05_action_sheet_v1.png`
- `sheets/bosses_06_10_action_sheet_v1.png`

每位 BOSS 目前有三種狀態：

- `idle`：待機 / 嘲諷
- `attack`：攻擊
- `defeated`：被擊敗 / 驚訝狼狽

已切圖共 30 張，命名格式：

```text
boss_{關卡序號}_{主題slug}_{state}_v1.png
```

前端使用的是同名 `_alpha.png` 版本，已移除淺色背景。

例如：

- `boss_01_phishing_idle_v1.png`
- `boss_01_phishing_attack_v1.png`
- `boss_01_phishing_defeated_v1.png`
- `boss_10_dark_ransom_attack_v1.png`

## 抽卡與技能包母版

目前保留為整張母版，因卡牌排版不是等距格線，後續建議人工挑選後再切成單張卡圖。

- `sheets/male_hero_gacha_skill_pack_sheet_v1.png`
- `sheets/female_hero_gacha_skill_pack_sheet_v1.png`

用途：

- 抽卡畫面主視覺
- 男 / 女勇者對應技能卡包
已切出 10 張男勇者技能卡與 10 張女勇者技能卡：

```text
cards/card_{01-10}_male_v1.png
cards/card_{01-10}_female_v1.png
```

輔助檢查圖：

- `cards/male_skill_cards_contact_v1.jpg`
- `cards/female_skill_cards_contact_v1.jpg`

## 前端整合建議

目前素材仍是 v1 原型圖：

- 前端已使用角色與 BOSS 的透明 `_alpha.png` 版本。
- BOSS 切圖是母版等距裁切，正式上線前仍可再微調留白。
- 第 6 張 QR 技能卡已局部抽象化，避免出現可掃描 QR Code。
- 原始母版保留在 `sheets/`，不直接打進前端 bundle。

下一步建議：

1. 針對正式版重新生成第 6 關 QR BOSS 與 QR 技能卡，讓 QR-like 圖樣更自然。
2. 對 BOSS 單張圖做人工微調留白，避免動作特效在小畫面靠邊。
3. 若要降低首次載入量，可將 `PhaserBattle` 改成動態載入，或把關卡資產延遲載入。
