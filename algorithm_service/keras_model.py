from pathlib import Path

import joblib
from keras.models import load_model


class KerasModel:
    def save(self, folder: Path, name: str):
        self.model.save(folder / f"{name}.keras")
        joblib.dump({k: v for k, v in vars(self).items() if k != "model"}, folder / f"{name}.joblib")

    @classmethod
    def load(cls, folder: Path, name: str):
        obj = cls.__new__(cls)
        obj.__dict__.update(joblib.load(folder / f"{name}.joblib"))
        obj.model = load_model(folder / f"{name}.keras")
        return obj
