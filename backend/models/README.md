# Local & Cloud Model Weights (`backend/models/`)

Place your trained FractureAI model weights in this directory for direct server inference:

1. **`densenet169_epoch5.pth`**
   - PyTorch checkpoint of DenseNet-169 trained on Stanford MURA (2 output logits: 0 Normal, 1 Abnormal).
   - Used for abnormality classification and Grad-CAM (`features.norm5`) explainability.

2. **`yolov7-p6-bonefracture.onnx`**
   - ONNX export of YOLOv7-p6 trained on GRAZPEDWRI-DX (`9` classes: `boneanomaly`, `bonelesion`, `foreignbody`, `fracture`, `metal`, `periostealreaction`, `pronatorsign`, `softtissue`, `text`).
   - Verified release source:
     `https://github.com/mdciri/YOLOv7-Bone-Fracture-Detection/releases/download/trained-models/yolov7-p6-bonefracture.onnx`

Because binary checkpoints exceed GitHub's 100 MB limit (or contain private checkpoints), `.pth` and `.onnx` files are excluded from Git via `.gitignore` and can be provided via environment URLs (`DENSENET_MODEL_URL`, `YOLOV7_MODEL_URL`, `AUTO_DOWNLOAD_MODELS=true`) in container deployments.
