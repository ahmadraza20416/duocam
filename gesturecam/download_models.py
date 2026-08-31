import os
import urllib.request
import traceback

def download_file(url, dest_path):
    print(f"Downloading {url} ...")
    try:
        urllib.request.urlretrieve(url, dest_path)
        print(f"Successfully saved to {dest_path}")
    except Exception as e:
        print(f"Failed to download {url}")
        traceback.print_exc()

if __name__ == "__main__":
    # Create the frontend public models directory
    frontend_models_dir = os.path.join("frontend", "public", "models")
    os.makedirs(frontend_models_dir, exist_ok=True)

    # 1. Download MediaPipe Hand Tracking task (Required for ALL gestures)
    mp_task_url = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
    mp_task_dest = os.path.join(frontend_models_dir, "hand_landmarker.task")
    
    if not os.path.exists(mp_task_dest):
        download_file(mp_task_url, mp_task_dest)

    # 2. Backend Models (ONNX)
    backend_models_dir = "models"
    os.makedirs(backend_models_dir, exist_ok=True)
    
    # Using public model mirrors for demo purposes
    backend_models = {
        "enhancement.onnx": "https://github.com/onnx/models/raw/main/vision/style_transfer/fast_neural_style/model/mosaic-9.onnx", 
        "style_transfer.onnx": "https://github.com/onnx/models/raw/main/vision/style_transfer/fast_neural_style/model/candy-9.onnx",
        "real_esrgan.onnx": "https://github.com/onnx/models/raw/main/vision/super_resolution/sub_pixel_cnn-12.onnx",
    }

    for name, url in backend_models.items():
        dest = os.path.join(backend_models_dir, name)
        if not os.path.exists(dest):
            download_file(url, dest)


    print("\n--- Download Phase Complete! ---")
    print("Refresh your browser window running the app, and you should now see gestures working!")
