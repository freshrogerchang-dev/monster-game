# S2 相容性 — 2026-12-02

- Node：本機 22.21.0；測試使用內建 node:test。
- Three.js：保留 CDN 固定版本 0.180.0。
- MediaPipe：固定 `@mediapipe/tasks-vision@0.10.22-rc.20250304`。
- WASM 與 JavaScript 使用相同版本。
- 模型：Google 官方 hand_landmarker float16/1。
- 推論：VIDEO、CPU、單手、信心門檻 0.6。
- 影像：640×480、最多 30 FPS；每 40 ms 檢查新影格。
- 背壓：同時僅傳送一張影像。
- 過期限制：結果超過 250 ms 不再觸發射擊。
- 相機需要 HTTPS 或 localhost。
- 手勢模式需要 Worker、OffscreenCanvas、createImageBitmap。
- 無新增 npm runtime 套件、後端或 database。
- Chrome 真實 Worker 推論通過。
- Safari、iPhone、Android 相機操作未驗證。

## 隱私
只請求 video，不請求 audio。
影像僅在本機 Worker 運算。
網路僅用於取得 SDK、WASM 與模型。
切換分頁、pagehide 或關閉手勢會停止 tracks。
