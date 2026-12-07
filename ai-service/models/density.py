"""
CSRNet Dense Crowd Estimation — optional module.
Generates crowd density maps for heavily congested scenes where YOLO struggles.

IMPORTANT: Requires pretrained weights to function.
Download weights and place at: ai-service/weights/csrnet_shanghai.pth

If weights are not available, the system falls back to YOLO-based counting.
"""
import numpy as np
import logging
import os

logger = logging.getLogger(__name__)

# Check if PyTorch is available
try:
    import torch
    import torch.nn as nn
    from torchvision import models
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False
    logger.warning("PyTorch not installed. CSRNet will be unavailable.")


if TORCH_AVAILABLE:
    class CSRNetModel(nn.Module):
        """
        CSRNet: Dilated Convolutional Neural Networks for Understanding
        the Highly Congested Scenes (CVPR 2018).

        Architecture:
        - Frontend: VGG16 first 10 conv layers
        - Backend: 6 dilated convolution layers
        - Output: single-channel density map
        """

        def __init__(self, pretrained_vgg=True):
            super().__init__()

            # VGG16 frontend (first 23 layers = first 10 conv layers + ReLU + pool)
            vgg = models.vgg16(weights='DEFAULT' if pretrained_vgg else None)
            self.frontend = nn.Sequential(*list(vgg.features.children())[:23])

            # Backend with dilated convolutions
            self.backend = nn.Sequential(
                nn.Conv2d(512, 512, 3, padding=2, dilation=2),
                nn.ReLU(inplace=True),
                nn.Conv2d(512, 512, 3, padding=2, dilation=2),
                nn.ReLU(inplace=True),
                nn.Conv2d(512, 512, 3, padding=2, dilation=2),
                nn.ReLU(inplace=True),
                nn.Conv2d(512, 256, 3, padding=2, dilation=2),
                nn.ReLU(inplace=True),
                nn.Conv2d(256, 128, 3, padding=2, dilation=2),
                nn.ReLU(inplace=True),
                nn.Conv2d(128, 64, 3, padding=2, dilation=2),
                nn.ReLU(inplace=True),
                nn.Conv2d(64, 1, 1),
            )

        def forward(self, x):
            x = self.frontend(x)
            x = self.backend(x)
            return x


class CSRNetEstimator:
    """
    Wrapper for CSRNet crowd density estimation.

    Usage:
        estimator = CSRNetEstimator("weights/csrnet_shanghai.pth")
        if estimator.is_available:
            density_map, count = estimator.estimate(frame)
    """

    def __init__(self, weights_path: str = None):
        self.weights_path = weights_path
        self.model = None
        self._available = False
        self.device = "cpu"

        if not TORCH_AVAILABLE:
            logger.info("CSRNet unavailable: PyTorch not installed")
            return

        if weights_path and os.path.exists(weights_path):
            try:
                self._load_model(weights_path)
                self._available = True
                logger.info(f"CSRNet loaded from {weights_path}")
            except Exception as e:
                logger.warning(f"Failed to load CSRNet weights: {e}")
        else:
            logger.info(
                "CSRNet weights not found. To enable CSRNet:\n"
                "  1. Download pretrained weights (ShanghaiTech Part_A)\n"
                "  2. Place at: ai-service/weights/csrnet_shanghai.pth\n"
                "  System will use YOLO-based counting instead."
            )

    def _load_model(self, weights_path: str):
        self.model = CSRNetModel(pretrained_vgg=False)
        checkpoint = torch.load(weights_path, map_location=self.device)
        self.model.load_state_dict(checkpoint)
        self.model.eval()

    @property
    def is_available(self) -> bool:
        return self._available

    def estimate(self, frame: np.ndarray):
        """
        Estimate crowd count and generate density map.

        Args:
            frame: BGR image (H, W, 3)

        Returns:
            (density_map, estimated_count) or (None, 0) if unavailable
        """
        if not self._available or self.model is None:
            return None, 0

        import cv2

        # Preprocess
        img = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        img = cv2.resize(img, (512, 512))
        img = img.astype(np.float32) / 255.0

        # Normalize with ImageNet stats
        mean = np.array([0.485, 0.456, 0.406])
        std = np.array([0.229, 0.224, 0.225])
        img = (img - mean) / std

        # To tensor
        tensor = torch.from_numpy(img.transpose(2, 0, 1)).unsqueeze(0).float()
        tensor = tensor.to(self.device)

        # Inference
        with torch.no_grad():
            density_map = self.model(tensor)

        # Convert back
        density = density_map.squeeze().cpu().numpy()
        count = int(density.sum())

        # Resize density map to original frame size
        h, w = frame.shape[:2]
        density_resized = cv2.resize(density, (w, h))

        return density_resized, count

    def generate_heatmap(self, density_map: np.ndarray) -> np.ndarray:
        """Convert density map to colored heatmap."""
        if density_map is None:
            return None

        import cv2

        # Normalize
        max_val = density_map.max()
        if max_val > 0:
            normalized = (density_map / max_val * 255).astype(np.uint8)
        else:
            normalized = np.zeros_like(density_map, dtype=np.uint8)

        colored = cv2.applyColorMap(normalized, cv2.COLORMAP_JET)
        return colored
