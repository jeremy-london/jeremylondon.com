# Camera studio model assets

These assets are served from the site’s own origin and loaded when the visitor starts the camera or selects a local image. Camera frames, images and captured pose examples stay in browser memory.

- `pose_landmarker_lite.task` is Google’s [Pose Landmarker Lite](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker), downloaded unmodified from the [version 1 model bundle](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task). The [model card](https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite) identifies Apache-2.0 licensing.
- `efficientnet_lite0.tflite` is Google’s [EfficientNet-Lite0 image classifier](https://developers.google.com/edge/mediapipe/solutions/vision/image_classifier), downloaded unmodified from the [version 1 float32 model](https://storage.googleapis.com/mediapipe-models/image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite). The [model card](https://huggingface.co/litert-community/MediaPipe-ImageClassifier-EfficientNet-Lite0) identifies Apache-2.0 licensing.
- `wasm/` contains the matching vision runtime from `@mediapipe/tasks-vision` 1.5.0. Its license and notice are included in that directory. The version is pinned in `package.json` because the JavaScript and WASM must match.

When updating MediaPipe, replace `vision_wasm_internal.js`, `vision_wasm_internal.wasm`, `LICENSE`, and `NOTICE` from the installed package’s `wasm/` and package root as appropriate. Review model cards and licenses when replacing model weights.
