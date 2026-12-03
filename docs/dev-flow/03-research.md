# S3 資料來源與實作原則 — 2026-12-02

## 來源
- [MediaPipe 原始碼](https://github.com/google-ai-edge/mediapipe)
- [Hand Landmarker Web](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web)
- [官方手部測試](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/python/test/vision/hand_landmarker_test.py)
- [指定 gamedev skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)

本次讀取的 skills commit：`93d39af1870675611f2542b4aa417cd42b2314a0`。

## 已讀並採用的 skills
- `router/SKILL.md`：依現有 three.js 引擎選取規範。
- `threejs-scene-setup`：保留版本、限制 pixel ratio。
- `threejs-materials-lighting`：PBR 環境反射與陰影範圍。
- `input-systems`：輸入來源分離、held action、清除舊狀態。
- `performance-optimization`：幀時間、P95、降低填色成本。

Skills 範例目標是 r187。
本專案保留 r180 相容的 API。
沒有直接複製升級版本的程式。

## 本次實作
- 手掌尺寸正規化捏合距離。
- 捏合開啟門檻 0.34，解除門檻 0.52。
- 指尖位置以指數平滑處理。
- 加入程序環境反射與陰影 normalBias。
- 使用 P95 監測，避免只依平均 FPS 判斷。
- 凍結或背景分頁的長間隔不作為效能樣本。

## 限制
已完成真實模型與官方手部影像推論。
未完成真人辨識正確率與效能前後測量。
不能宣稱畫質修改已提升特定百分比的 FPS。
