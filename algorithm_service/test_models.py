import tempfile
import unittest
from pathlib import Path

import numpy as np
from keras.utils import set_random_seed

import main
from autoencoder import Autoencoder
from dnn import WearDNN


def correlated(n, rng):
    base = rng.normal(size=(n, 2))
    return np.column_stack([base[:, 0], base[:, 1], base[:, 0] + base[:, 1], base[:, 0] - base[:, 1], 2 * base[:, 0], rng.normal(0, 0.1, n)])


def broken(n, rng):
    x = correlated(n, rng)
    x[:, 2] = rng.normal(0, 2, n)
    return x


def wear_data(n, rng):
    x = rng.uniform(0, 1, (n, 4))
    wear = 100 * (0.6 * x[:, 0] ** 2 + 0.4 * x[:, 1] * x[:, 2])
    hours = rng.uniform(0, 1, n)
    return np.column_stack([x, hours]), wear, 100 * (1 - hours) ** 1.5


class AutoencoderTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        set_random_seed(0)
        cls.rng = np.random.default_rng(0)
        cls.folder = tempfile.TemporaryDirectory()
        cls.model = Autoencoder(6)
        normal = correlated(3000, cls.rng)
        cls.model.fit(normal, normal, Path(cls.folder.name) / "ae.keras")

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def test_normal_data_rarely_flagged(self):
        x = correlated(1000, self.rng)
        _, flags = self.model.score(x, x)
        self.assertLess(flags.mean(), 0.2)

    def test_broken_correlations_are_flagged(self):
        x = broken(500, self.rng)
        _, flags = self.model.score(x, x)
        self.assertGreater(flags.mean(), 0.9)

    def test_extreme_values_are_flagged(self):
        x = correlated(500, self.rng) * 4
        _, flags = self.model.score(x, x)
        self.assertGreater(flags.mean(), 0.6)

    def test_scores_are_between_0_and_1(self):
        x = correlated(200, self.rng)
        scores, _ = self.model.score(x, x)
        self.assertTrue(np.all((scores >= 0) & (scores <= 1)))

    def test_checkpoint_and_save_load(self):
        folder = Path(self.folder.name)
        self.assertTrue((folder / "ae.keras").exists())
        self.model.save(folder, "copy")
        restored = Autoencoder.load(folder, "copy")
        x = correlated(10, self.rng)
        np.testing.assert_allclose(restored.errors(x, x), self.model.errors(x, x), rtol=1e-5)
        self.assertEqual(restored.threshold, self.model.threshold)


class WearDNNTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        set_random_seed(0)
        rng = np.random.default_rng(3)
        cls.folder = tempfile.TemporaryDirectory()
        cls.model = WearDNN(5)
        cls.model.fit(*wear_data(3000, rng), Path(cls.folder.name) / "dnn.keras")
        cls.test = wear_data(500, rng)

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def test_learns_nonlinear_wear(self):
        x, wear, _ = self.test
        pred, _ = self.model.predict_wear_rul(x)
        self.assertLess(np.mean(np.abs(pred - wear)), 3)

    def test_learns_rul_percent(self):
        x, _, rul = self.test
        _, pred = self.model.predict_wear_rul(x)
        self.assertLess(np.mean(np.abs(pred - rul)), 3)

    def test_outputs_stay_between_0_and_100(self):
        wear, rul = self.model.predict_wear_rul(np.full((5, 5), 50.0))
        self.assertTrue(np.all((wear >= 0) & (wear <= 100) & (rul >= 0) & (rul <= 100)))

    def test_save_and_load(self):
        folder = Path(self.folder.name)
        self.model.save(folder, "copy")
        restored = WearDNN.load(folder, "copy")
        np.testing.assert_allclose(restored.predict_wear_rul(self.test[0]), self.model.predict_wear_rul(self.test[0]), rtol=1e-4)


class PipelineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rng = np.random.default_rng(5)
        cls.healthy = correlated(2000, rng)
        labeled = []
        for i, row in enumerate(np.vstack([cls.healthy[:600], correlated(150, rng) * 3])):
            hours = float(rng.uniform(0, 1000))
            labeled.append({"item_id": i % 20, "component_id": i, "component": "ENGINE" if i % 2 else "RADAR",
                            "features": row.tolist(), "previous_features": row.tolist(), "component_features": [hours], "wear": min(100.0, hours / 10), "rul": 100 - hours / 10})
        cls.original_dir = main.MODEL_DIR
        cls.folder = tempfile.TemporaryDirectory()
        main.MODEL_DIR = Path(cls.folder.name)
        faulty = broken(200, rng).tolist()
        cls.report = main.train(main.TrainPayload(
            feature_names=[f"f{i}" for i in range(6)], component_feature_names=["hours"],
            healthy=cls.healthy.tolist(), healthy_previous=cls.healthy.tolist(), faulty=faulty, faulty_previous=faulty, labeled=labeled))

    @classmethod
    def tearDownClass(cls):
        main.MODEL_DIR = cls.original_dir
        cls.folder.cleanup()

    def request(self, features, hours=500.0):
        components = [main.ComponentInput(component_id=1, component="ENGINE", component_features=[hours])]
        return main.predict(main.PredictionPayload(item_id=1, features=features, previous_features=features, components=components, hours_since_last_maintenance=20))

    def test_report_has_precision_and_recall(self):
        self.assertGreater(self.report["autoencoder"]["precision"], 0.7)
        self.assertGreater(self.report["autoencoder"]["recall"], 0.9)

    def test_dnn_beats_baseline(self):
        report = self.report["dnn_test_all"]
        self.assertLess(report["wear_mae"], report["wear_mae_baseline"] / 2)
        self.assertLess(report["rul_mae"], report["rul_mae_baseline"] / 2)

    def test_normal_aircraft_skips_dnn(self):
        result = self.request(self.healthy[0].tolist())
        self.assertFalse(result["is_anomaly"])
        self.assertEqual(result["components"], [])
        self.assertIsNone(result["alerts"][0]["wear_percent"])

    def test_anomalous_aircraft_gets_wear_and_rul(self):
        worn = self.request([8, -8, 8, 8, -8, 3], hours=900)["components"][0]
        fresh = self.request([8, -8, 8, 8, -8, 3], hours=100)["components"][0]
        self.assertGreater(worn["wear_percent"], fresh["wear_percent"])
        self.assertLess(worn["rul_percent"], fresh["rul_percent"])

    def test_models_reload_from_disk(self):
        main.state.clear()
        main.load()
        self.assertIn("dnn", main.state)
        self.assertEqual(main.state["dnn"].components, ["ENGINE", "RADAR"])


if __name__ == "__main__":
    unittest.main()
