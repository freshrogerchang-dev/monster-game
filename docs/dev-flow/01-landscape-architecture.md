# S1 架構 — 2026-12-02

## 既有架構
原生 ES modules、Three.js 0.180.0、Node 靜態伺服器。
小孩版與成人版共用關卡、瞄準與射擊規則。
靜態幾何合併與 InstancedMesh 粒子已存在。

## 本次選型
- 保留既有 renderer、模型、音效與武器規則。
- 新增 `HandControls` 作為獨立輸入來源。
- MediaPipe Hand Landmarker 在 classic Worker 執行。
- Worker 接收 ImageBitmap，回傳 21 點。
- 主執行緒以手指位置控制原有 camera 目標角度。
- 捏合與滑鼠輸入共用既有射擊路徑。
- `FrameQuality` 管理自動或手動解析度。

## 驗收範圍
1. 捏合觸發射擊，放開停止。
2. 手部遺失或結果過期後停止射擊。
3. 關閉手勢後停止所有 camera tracks。
4. 原有小孩版與成人版可以開始遊戲。
5. 拒絕相機仍能使用原有操作。
6. 實機測量 FPS、P95 與辨識延遲。

第 6 項尚未完成。
