# Generated Art Assets v1

## 2026.12.30-forge 角色圖集

`forge/` 的透明 WebP 由原創角色圖整理成 896 × 896，每張有四格 448 × 448 姿勢，依左上、右上、左下、右下讀取。

- `forge-{male,female}-idle.webp` 依序為 Lv.1 至 Lv.4。
- 每階的 `moves` 為蓄力、出招、受擊、勝利。`wear` 為髒污、武器裂痕、裝甲破損、冒煙。
- `forge-boss1.webp` 至 `forge-boss10.webp` 為待機、蓄力、出招、落敗。
- 技能卡沿用原有圖檔。新封面為 `public/forge-cover.webp`。

## 0.2.0 素材保留原則

保留 sheets/ 的五張原始母版、forge/ 的 28 張 WebP 圖集，以及 cards/ 的 20 張男女英雄技能卡。兩套題庫共用相同技能主題與卡面，卡片縮圖與放大圖共用網址。已淘汰的單張切圖、接觸表與舊封面可在 Git 337d8bb 找回。新增圖片時應同步檢查 Vite glob、離線清單及 scripts/check-public.mjs。
