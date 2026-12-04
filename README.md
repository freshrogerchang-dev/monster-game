# 冰水特攻隊 Monster Game

第一人稱 3D 街機水槍射擊遊戲。每個戰點先停下來迎戰，清場後沿道路自動前進。可用手勢、手機體感或滑鼠操作。

- 小孩版：可愛怪物、較慢速度、較低傷害、較容易冰凍。
- 成人版：陰暗場景、更多敵人、較快速度與較高傷害；武器有突擊步槍、狙擊步槍與火焰槍（按「換」按鈕輪流切換，鍵盤 1／2／3 直接選，按住射擊鍵噴火，敵人會著火持續受傷，火焰也會融化冰凍）。

## 線上遊玩

https://freshrogerchang-dev.github.io/monster-game/

## 啟動

在本資料夾執行（ES modules 與相機功能需要 HTTP／HTTPS）：

```powershell
npm start
```

瀏覽器開啟 `http://127.0.0.1:4188`。

## 操作

- 雙手模式：按「啟用手勢」，讓雙手入鏡並稍微錯開。右手靠身體，用右手移動瞄準。左手伸到前方，再往右手方向拉回，每次後拉射擊一次。把左手送回前方即可再開一發。
- 換彈：維持雙手握姿，把左手抬到右手的斜上方，保持片刻再放平。成人版換彈，小孩版水槍仍為無限水量。
- 準星校正：點「校正準星」，在兩秒倒數內把手放回瞄準姿勢。遊戲會把目前握姿設為畫面中央。
- 單手模式：移動整隻手瞄準，食指往畫面上方翹起持續射擊。開始或重新追蹤時，先放下食指一次。
- 相機使用鏡像預覽。影像只在本機 Worker 辨識，不錄影、不上傳，也不請求麥克風。切換分頁或關閉手勢會停止相機；回到遊戲後需重新啟用。
- 手勢需使用 HTTPS 或 localhost，建議新版 Chrome／Edge。第一次需連線下載固定版本 MediaPipe WASM 與模型。載入失敗、拒絕相機或不支援 Worker 時，可使用原有操作。
- 畫質：左下角可選自動、精緻、均衡、流暢。自動模式使用每 3 秒的 P95 幀時間，連續 2 次偏慢便降級，連續 5 次穩定才升級。流暢模式降低解析度並關閉動態陰影。
- 效能：左下角顯示 FPS、P95 幀時間、畫質與 draw calls。數值只代表當前裝置，並非保證 60 FPS。
- 手機：按下「啟動水槍」並允許動作與方向權限；轉動手機即可環視場景。
- 射擊：按住遊戲畫面持續噴水，將準星對準殭屍累積冰凍值。
- 關卡：六關（夜晚遊樂園、糖果森林、冰雪村莊、夕陽海灘、南瓜墓園、月球基地），每關三個戰點，每站一波。清場後鏡頭自動前進，抵達才出現下一波。最後一關有大魔王。過關後點「下一關」切換場景。
- 減少動態效果：若系統啟用此偏好，遊戲會用短暫淡出與淡入切換戰點。
- 道具：場上會出現發光道具，用水柱噴到即可獲得（超級水柱、冰凍炸彈、補血、殭屍變慢、泡泡護盾、分數加倍、時間暫停）。
- 音效：右上角 🔊 按鈕可開關音效。
- 桌機備援：按住滑鼠噴水，拖曳滑鼠改變視角。

## 驗證

```powershell
npm test
```

開啟 `http://127.0.0.1:4188/tests/browser-smoke.html` 可測試真實 MediaPipe Worker 載入、空白影像與 Google 官方手部影像推論，不需要相機。
若 4188 已被占用，在 PowerShell 執行 `$env:PORT=4190; npm start`。

## 實作來源

- [MediaPipe Hand Landmarker Web](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web)：21 個手部關鍵點與 VIDEO 模式。
- [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)：套用 threejs-scene-setup、threejs-materials-lighting、input-systems、performance-optimization 的適用原則。保留既有 Three.js 0.180.0，沒有套用 r187 專屬 API。
- 新增程序環境反射、陰影偏移及戰區範圍。保留既有靜態幾何合併和 InstancedMesh 粒子。武器 HUD 僅在顯示值改變時更新。

真人手勢、Safari 相容性及手機連續 15 分鐘的熱降頻仍需實機驗證。
