# S5 驗證 — 2026-12-02

## 狀態
完成但未驗證：真人相機、手機排版與持續效能。
本次沒有 commit、push 或發布。

## 自動檢查
| 檢查 | 結果 |
|---|---|
| 原有 mechanics 測試 | 通過 |
| 原有武器、火焰、換彈測試 | 通過 |
| 新增 gesture 與 quality 測試 | 6/6 通過 |
| 新增 camera 生命週期 mock 測試 | 5/5 通過 |
| JavaScript syntax check | 通過 |
| git diff --check | 通過 |
| lint、build、typecheck | 專案未設定；無 bundler |
| npm audit | 無 npm 相依；不涵蓋 CDN 套件 |

## 瀏覽器驗證
本機 Chrome，1440×755，網址 `http://127.0.0.1:4190`。

| 項目 | 結果 | 限制 |
|---|---|---|
| 主選單與模式選擇 | 通過 | 桌面尺寸 |
| 小孩版場景與敵人 | 通過 | 未操作真人手勢 |
| 成人版場景與武器 HUD | 通過 | 未做全關卡回歸 |
| 畫質流暢選項 | 通過 | DOM 顯示流暢；canvas 1224×641 |
| 真實 MediaPipe Worker | 通過 | CPU delegate |
| 空白影像 | 通過 | 無手部輸出 |
| 官方 pointing_up.jpg | 通過 | 回傳 21 個 landmarks |
| Console error | 未觀察到 | 已讀取 error/warn |
| PMREM sigma 警告 | 已修 | sigma 由 .08 改為 .02 |
| 390×844 viewport override | 未通過 | 實際仍為 1440×755 |
| FPS 與 P95 實測 | 未完成 | 此次未取得有效連續樣本 |

## 程式檢查
- Worker 只保留單一進行中的影格。
- Worker 在推論後關閉 ImageBitmap。
- 啟動取消後，遲到的相機 stream 仍會停止。
- 視窗失焦會清除手勢射擊。
- 隱藏分頁會停止相機與音效。
- 模型或推論逾時會釋放 Worker 與相機。
- 沒有新增憑證、API key 或影像上傳。
- 手勢不支援時提供滑鼠與觸控操作。

## 待驗證
1. 測試真人手部移動、捏合、離開與重現。
2. 檢查直向與橫向手機排版。
3. 測試 Safari 相機與 Worker。
4. 記錄各畫質的 FPS、P95 與 draw calls。
5. 執行 15 分鐘手機測試。
6. 比較修改前後的同場景數據。

目標為 60 FPS；目前沒有達標證據。
