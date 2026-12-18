import numpy as np
from keras import Input, Sequential, callbacks, layers
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from keras_model import KerasModel


class Autoencoder(KerasModel):
    def __init__(self, n_features):
        self.scaler = StandardScaler()
        self.threshold = None
        self.model = Sequential([
            Input((n_features,)),
            layers.Dense(12, activation="relu"),
            layers.Dense(6, activation="relu"),
            layers.Dense(12, activation="relu"),
            layers.Dense(n_features),
        ])
        self.model.compile(optimizer="adam", loss="mse")

    def fit(self, x, checkpoint_path, quantile=0.90):
        x = self.scaler.fit_transform(x)
        train, val = train_test_split(x, test_size=0.2, random_state=0)
        self.model.fit(
            train, train, validation_data=(val, val), epochs=300, batch_size=64, verbose=0,
            callbacks=[
                callbacks.EarlyStopping(patience=20, restore_best_weights=True),
                callbacks.ModelCheckpoint(checkpoint_path, save_best_only=True),
            ],
        )
        self.threshold = float(np.quantile(self._errors(x), quantile))

    def _errors(self, scaled):
        return np.mean((self.model(scaled, training=False).numpy() - scaled) ** 2, axis=1)

    def errors(self, x):
        return self._errors(self.scaler.transform(np.atleast_2d(x)))

    def score(self, x):
        err = self.errors(x)
        return np.minimum(1.0, 0.5 * err / self.threshold), err > self.threshold
