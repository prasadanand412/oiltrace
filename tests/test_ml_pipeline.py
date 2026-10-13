"""Unit and regression tests for OilTrace ML stages."""

import sys
import unittest
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
ML_ROOT = REPO_ROOT / "ml"
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

import torch
from ml.detection.model import load_model, predict_oil_spill, UNet
from ml.attribution.attribution import rank_vessels


class TestOilTraceML(unittest.TestCase):
    def test_stage1_model_loading_and_inference(self):
        checkpoint = ML_ROOT / "detection" / "checkpoints" / "sar_unet_best.pt"
        self.assertTrue(checkpoint.is_file(), f"Model checkpoint missing at {checkpoint}")

        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        model = load_model(checkpoint, device=device)
        self.assertIsInstance(model, UNet)

        test_img = ML_ROOT / "detection" / "data" / "test" / "sentinel" / "image" / "0.png"
        self.assertTrue(test_img.is_file())

        result = predict_oil_spill(test_img, model, device=device)
        self.assertEqual(result["mask"].shape, (256, 256))
        self.assertGreater(result["oil_pixel_count"], 0)
        self.assertGreater(result["oil_area_fraction"], 0.0)

    def test_stage3_ais_vessel_ranking(self):
        ais_csv = ML_ROOT / "attribution" / "data" / "synthetic_ais_persian_gulf.csv"
        self.assertTrue(ais_csv.is_file(), f"Synthetic AIS dataset missing at {ais_csv}")

        # Persian Gulf benchmark scenario
        candidates = rank_vessels(
            ais_df=ais_csv,
            origin_lon=51.5,
            origin_lat=26.5,
            time_window_start=datetime(2026, 8, 26, 9, 0),
            time_window_end=datetime(2026, 8, 26, 15, 0),
        )

        self.assertGreater(len(candidates), 0)
        top = candidates[0]
        self.assertEqual(str(top["MMSI"]), "251765553")
        self.assertEqual(top["VesselName"], "MT KAVERI")
        self.assertGreater(top["combined_score"], 0.90)


if __name__ == "__main__":
    unittest.main()
