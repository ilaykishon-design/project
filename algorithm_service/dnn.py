import numpy as np
from keras import Input, Sequential, callbacks, layers
from sklearn.preprocessing import StandardScaler

from keras_model import KerasModel


class WearDNN(KerasModel):
    def __init__(self, n_features):
        self.x_scaler = StandardScaler()
        self.y_scaler = StandardScaler()
        self.model = Sequential([
            Input((n_features,)),
            layers.Dense(32, activation="relu"),
            layers.Dropout(0.1),
            layers.Dense(16, activation="relu"),
            layers.Dropout(0.1),
            layers.Dense(8, activation="relu"),
            layers.Dropout(0.1),
            layers.Dense(2),
        ])
        self.model.compile(optimizer="adam", loss="mse")

    def fit(self, x, wear, rul, checkpoint_path):
        x = self.x_scaler.fit_transform(x)
        y = self.y_scaler.fit_transform(np.column_stack([wear, rul]))
        self.model.fit(
            x, y, validation_split=0.2, epochs=300, batch_size=64, verbose=0,
            callbacks=[
                callbacks.EarlyStopping(patience=20, restore_best_weights=True),
                callbacks.ModelCheckpoint(checkpoint_path, save_best_only=True),
            ],
        )

    def predict_wear_rul(self, x):
        out = self.model(self.x_scaler.transform(np.atleast_2d(x)), training=False).numpy()
        return np.clip(self.y_scaler.inverse_transform(out), 0, 100).T
