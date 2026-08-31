# GestureCAM — Model Training & Export

This directory contains the scripts used to train or export the AI models used in GestureCAM to ONNX format.

## Setup

```bash
cd model_training
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements_train.txt
```

## Available Scripts

### 1. Image Enhancement Model
A lightweight U-Net architecture trained to enhance low-light webcam frames.

- `python enhancement/train.py` — Train the model from scratch on a custom dataset.
- `python enhancement/export_onnx.py` — Export the trained PyTorch `.pth` to `.onnx`.

### 2. Gender Swap (StarGAN v2)
We use a pre-trained StarGAN v2 model and provide a script to download and convert the weights.

- `python gender_swap/download_weights.py` — Download original PyTorch checkpoints.
- `python gender_swap/export_onnx.py` — Trace and export the Generator to ONNX.

## ONNX Optimization
After exporting, models are automatically simplified using `onnxsim` to reduce overhead during inference in the Django backend.
