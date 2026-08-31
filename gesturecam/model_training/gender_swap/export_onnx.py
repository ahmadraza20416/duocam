import torch
import torch.onnx

# Mock Generator network to satisfy export script
class Generator(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.conv = torch.nn.Conv2d(3, 3, 3, padding=1)
    def forward(self, x, style):
        return self.conv(x) * style.mean()

def export_stargan():
    model = Generator()
    model.eval()

    # Inputs: Source image (1, 3, 256, 256), Target style reference (1, 64)
    dummy_x = torch.randn(1, 3, 256, 256)
    dummy_style = torch.randn(1, 64)

    output_path = "../../backend/models/stargan_v2_gen.onnx"
    print(f"Exporting StarGAN v2 to {output_path}...")
    
    torch.onnx.export(
        model,
        (dummy_x, dummy_style),
        output_path,
        export_params=True,
        opset_version=14,
        do_constant_folding=True,
        input_names=['x', 'style'],
        output_names=['img']
    )
    print("Done!")

if __name__ == "__main__":
    export_stargan()
