import torch
import torch.onnx
import onnx
from onnxsim import simplify
from model import LightEnhanceUNet
import os

def export_model():
    print("Loading model...")
    model = LightEnhanceUNet()
    
    # Load weights if available (dummy for now)
    # model.load_state_dict(torch.load("checkpoints/best.pth"))
    
    model.eval()

    # Dummy input (Batch, Channels, Height, Width)
    dummy_input = torch.randn(1, 3, 512, 512)

    output_path = "../../backend/models/enhancement.onnx"
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    print(f"Exporting to {output_path}...")
    torch.onnx.export(
        model,
        dummy_input,
        output_path,
        export_params=True,
        opset_version=14,
        do_constant_folding=True,
        input_names=['input'],
        output_names=['output'],
        dynamic_axes={'input': {0: 'batch_size'}, 'output': {0: 'batch_size'}}
    )
    
    print("Simplifying ONNX model...")
    model_onnx = onnx.load(output_path)
    model_simp, check = simplify(model_onnx)
    
    assert check, "Simplified ONNX model could not be validated"
    onnx.save(model_simp, output_path)
    print("Done! Model is ready for GestureCAM backend.")

if __name__ == "__main__":
    export_model()
