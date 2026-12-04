// Classic worker: MediaPipe's WASM loader requires importScripts support.
let detector;
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
      const { FilesetResolver, HandLandmarker } = await import(`${base}/vision_bundle.mjs`);
      detector = await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(`${base}/wasm`), {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'CPU' },
        canvas: new OffscreenCanvas(640, 480), runningMode: 'VIDEO', numHands: data.numHands === 2 ? 2 : 1,
        minHandDetectionConfidence: .6, minHandPresenceConfidence: .6, minTrackingConfidence: .6
      });
      self.postMessage({ type: 'ready' });
    } else if (data.type === 'frame') {
      try {
        const result = detector.detectForVideo(data.bitmap, data.time);
        const labels = result.handedness ?? result.handednesses;
        const hands = result.landmarks.map((points, i) => ({ points, side: labels?.[i]?.[0]?.categoryName }));
        self.postMessage({ type: 'result', points: result.landmarks[0] || null, hands, time: data.time });
      } finally { data.bitmap.close(); }
    }
  } catch (error) { self.postMessage({ type: 'error', message: error.message }); }
};
