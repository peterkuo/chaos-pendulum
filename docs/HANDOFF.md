# chaos-pendulum 接手紀錄

## 施工前查核與適用條件

- **查核日期與規範基準**：`2026-12-30`｜依據 `webapp-kit/NEW-APP-PLAYBOOK.md`、`docs/TASTE.md`、`docs/KNOWLEDGE-SENSOR-INSTRUMENT.md`、`docs/AUDIT.md`、`docs/RULE-DELTA.md`（R227）與 `docs/KNOWLEDGE-LINKS.md`（R223）。
- **核心任務與設備適用矩陣**：[核心任務與設備適用矩陣](../tools/test-profile.json)（`status: confirmed`，`checkedVersion: v002`，`device: general`；主力涵蓋 `390×844` 直向觸控、`844×390` 橫向觸控與 `1280×800` 桌面滑鼠／鍵盤，0 待實機、0 待判定）。
- **核准設計定案（見 [知識庫](KNOWLEDGE.md)）**：
  - `immersive-object`（`v001` 創作者拍板核准）：全螢幕 `100dvh` 單一攝影棚級實物舞台，主畫面零滑桿、零按鈕、零數據公式；把玩或閒置時頂列自動淡化隱藏（輕點空白背景、滑鼠移近頂緣或按 `Tab`／`?`／`Esc` 皆可喚回），低頻控制與 `R053` 分享收納於「？」彈窗。
  - `zero-trail-lines`（`v001` 創作者拍板核准）：主畫面與設定均嚴禁繪製螢光運動軌跡線，避免電腦模擬廉價感，專注於三層 Z 軸 CNC 拉絲金屬、45° 鑽石倒角、車削黃銅滾珠軸承與黑胡桃木底座的真實光影。
  - `real-backdrop-framing`（`v002` 創作者拍板核准）：支援於「？」選單匯入或拖放／貼上實景桌面照片（僅存本機 IndexedDB 零外傳），三層 CNC 拉絲鋁臂、黃銅軸承與胡桃木底座即時反射照片環境色溫，透明承影桌面將底座接觸柔影與動態鏤空擺臂半影直接疊合於實景照片零色塊邊界，並提供「調整構圖」借位平移縮放與景深柔焦鎖定。
- **不適用項目與依據**：
  - `Siri 捷徑（R035/R038）`：不適用（純視覺物理互動解壓器物，未提供 `.shortcut` 檔案）。
  - `硬法規地區限定（R130/R254）`：不適用（全球通用物理互動作品，首版直接內建完整 18 語系 UI）。

## 預覽編號與自動化硬防線實測紀錄

- **目前預覽版號**：`v002`（由 `node tools/prepare-preview.mjs` 產生，`offline.html` 與 `version.js` 同步一致；在首發 `v001` 評審團 2.1 `94/100` 基礎上，依 `R230` 已核准 `real-backdrop.js` 母版升級支援實景背景匯入、CNC 金屬色溫反射、透明承影桌面與構圖鎖定）。
- **自動化硬防線實測（全綠）**：
  - `node --test tools/verify.mjs`：**20 / 20 通過**（18 語系、首繪語言防閃 `R233`、離線單檔 MIT 授權與 `#moreApps` 精確白名單 `R110`/`R174`、SW 快取隔離含 `./real-backdrop.js`、GoatCounter 隱私隔離、無孤兒控件）。
  - `node tools/state-test.mjs`：**通過**（無阻尼連續 20 秒 RK4 總機械能誤差 `< 0.2%`、含軸承阻尼高能空翻單調遞減並於 ~40–48 秒自然收斂靜止、`0.001 rad` 初角差 3 秒顯著混沌分岔、50 輪隨機抓放與背景 `dt` 突波零 `NaN`/`Infinity`）。
  - `node ../webapp-kit/tools/test-profile.mjs . --require-confirmed`：**通過**（`R219 planned v002 general`）。
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：**0 error(s), 0 warn(s)**。
  - `node ../webapp-kit/tools/stability-smoke.mjs .`：**8 / 8 gates 全數通過**。
  - `verify-backdrop-shots.mjs chaos-pendulum`：**桌機／手機原廠棚景、實景桌面承影反射、構圖模式 HUD 與鎖定後借位抓臂全數實拍與熱區驗收通過**。
- **獨立唯讀評審團 2.1 初審與增量精修紀錄（R225 / R227）**：
  - **初審分數**：現況體質總分 **`86 / 100`**｜實物擬真度獨立分 **`83 / 100`**｜合規底線全數 **PASS**。
  - **已全數完成之修繕項目（送增量複驗）**：
    - **`CHAOS-01`（P1 修復）**：將胡桃木底座＋防滑腳墊與中央黃銅固定底板＋四角螺絲拆分為各自獨立緊緻 AABB（木座 AABB 頂面緊貼 `y = -0.6194` 零空隙並提升至 `96` 步收斂），徹底消除手機直向與橫向斜視擦邊光線在木座右緣產生的步進耗盡凹陷缺角。
    - **`CHAOS-02`（P1 修復）**：桌面（`MAT_DESK`）上的木座落地陰影改採解析 2D 圓角矩形柔光箱偏移漸層與底部接觸 AO（徹底消除底座右側硬切直線框），立柱與雙擺臂動態投影升級為三平面解析 2D SDF 柔光箱半影投射（保留主臂鏤空視窗透光感，100% 連續無圓斑斷裂、無高位距離截斷）。
    - **`CHAOS-03`（P2 修復）**：補齊 `visibilitychange` 切回可見分頁且雙擺仍在旋轉時的 Web Audio 自動 `resume()` 續播；`<dialog>` 加入 `clip-path: inset(0 round 18px)` 防止 Windows 原生捲軸軌道削平右上與右下圓角；背景輸出升級為 TPDF 三角分佈抖動消除同心圓色階。
  - **R227 r2 獨立增量複驗定案分數（`v001`）**：`CHAOS-01`～`CHAOS-03` 全數核簽 **RESOLVED & VERIFIED** → 最終評審團 2.1 體質總分 **`94 / 100`**｜實物擬真度獨立分 **`95 / 100`**｜**零 P0 / 零 P1**（准予出廠）。
  - **`v002` 實景背景光學融合評審團 2.1 審查（R230）**：總分 **`93 / 100`**（實景光學融合 **`91 / 100`**，**0 P0 / 0 P1**，准予放行），並已順手採納 `CP-V2-01`（拉絲鈦銀鋁保留 34% 中性銀白基底強化與車削黃銅之雙金屬對比）與 `CP-V2-02`（`.dialog-head` sticky、`#share` 模態複製備援 `R259`、`#calmBtn` 自動關窗）。

## 歷史版本

- 首發 `v001`，`history/index.json` 與 `tools/blocked-versions.json` 均為空陣列 `[]`；未來升版時由 `tools/publish.mjs` 自動透過 `tools/history.mjs` 封存已確認之前一正式版並隔離 `localStorage` 前綴。

## 正式站瀏覽統計

- 使用 `taione` 的 GoatCounter，嚴格限定正式站 `/chaos-pendulum/` 及其 `index.html` 頂層可見頁面單次計數，零第三方腳本，不傳網址參數或操作內容；本機預覽與 `offline.html` 完全不觸發連線。

## 共用測試清單與 GitHub 公開目錄（待 GH 發布員單線發布）

- **18 語系公開名稱**：已完整填妥並通過 `tools/directory-names.json` 驗證（繁中：`混沌擺`、簡中：`混沌摆`、英文：`Chaotic Pendulum` 等 18 語）。
- **公開清單 1 行介紹草稿**：
  - 繁中：`全螢幕擬真 CNC 金屬混沌雙擺——親手抓握、接住或順勢甩動三層拉絲金屬擺臂與黃銅軸承，靜看永不重複的翻飛流光，零軌跡線與文字干擾。`
  - 英文：`Full-screen tactile CNC metal double pendulum desk sculpture with rigid-body RK4 chaos physics, chamfered brushed aluminum & brass bearings, and subtle bearing hum.`

## 雙端模擬、離線與待實機驗收摘要

- **模擬與本機無頭 Chrome（R221 合規）已驗項目**：
  - `1280×800` 桌機（首屏、沉浸翻飛態、沉浸靜止態、`?` 說明彈窗）、`390×844` 手機直向（頁首單行 `48px ≤ 56px`、沉浸抓臂態、阿拉伯文 `?lang=ar` 首繪 RTL 彈窗）、`844×390` 手機橫向、以及 `file://` 斷網單檔 `offline.html`（`R224`）輕推／靜止／音效切換全數零錯誤通過。
- **擬真器物對照（R022）**：參考桌上精密 CNC 航太鋁／黃銅滾珠軸承雙擺動態雕塑（總高約 21 公分，三層前後分離軸芯設計確保 360° 迴旋永不碰撞底座與立柱）；主畫面不加任何實物沒有的按鈕或軌跡線，僅於「？」內提供「輕推一下」「讓擺臂靜止」「軸承音效開關」與「全螢幕切換（僅支援平台顯示）」。
- **待正式站部署後補驗**：GitHub Pages 線上實機（iOS Safari 主畫面／實體靜音鍵解除後滾珠軸承音訊體驗、Android Chrome 安裝與全螢幕切換）。

## 2027-01-02 本機修繕預覽｜`R344` 沉浸頂列淡出期間 `#help` 首擊修復與 `R343`/`R345` 四象限回歸測試（待發布放行）
- **修繕內容**：移除 `style.css` 中提前關閉點擊之 `#chrome.is-immersive * { pointer-events: none !important; }`（`prayer-wheel`／`gilt-steed` 同步補齊 `visibility: visible/hidden` `0.36s` 延遲切換），於 `prefers-reduced-motion: reduce` 補上 `transition-delay: 0ms !important;`；於 `app.js` 補齊 `#help` `pointerdown` 取消淡出與畫布點按喚醒 `140ms` 幽靈觸控 `click` 保護窗，執行 `prepare-preview.mjs` 推進預覽版號並重建 `offline.html`。
- **驗證與發布邊界**：通過 `verify`、`state-test`、`test-profile`、`stability-lint --strict`、`stability-smoke` 與 `tools/smoke.mjs` 四象限淡出與真實遮擋反例測試；依 `START-HERE.md` 維護案停發規範僅保留本機 `git commit`，未執行 `git push` 或發布。
