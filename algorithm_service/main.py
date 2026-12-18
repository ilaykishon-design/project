from datetime import datetime
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from keras.utils import set_random_seed
from pydantic import BaseModel
from sklearn.metrics import mean_absolute_error, precision_score, recall_score
from sklearn.model_selection import GroupShuffleSplit, train_test_split

from autoencoder import Autoencoder
from dnn import WearDNN

MODEL_DIR = Path(__file__).with_name("models")
VERSION = "ae-dnn-keras-v1"

app = FastAPI()
state = {}


class ComponentInput(BaseModel):
    component_id: int
    component: str
    component_features: list[float]


class LabeledSample(ComponentInput):
    item_id: int
    features: list[float]
    previous_features: list[float]
    wear: float
    rul: float


class TrainPayload(BaseModel):
    feature_names: list[str]
    component_feature_names: list[str]
    healthy: list[list[float]]
    healthy_previous: list[list[float]]
    faulty: list[list[float]] = []
    faulty_previous: list[list[float]] = []
    labeled: list[LabeledSample]


class MaintenanceThreshold(BaseModel):
    action_id: int
    action_name: str
    interval_flight_hours: int
    interval_months: int


class PredictionPayload(BaseModel):
    item_id: int
    features: list[float]
    previous_features: list[float]
    components: list[ComponentInput]
    hours_since_last_maintenance: float
    maintenance_thresholds: list[MaintenanceThreshold] = []


def load():
    if (MODEL_DIR / "dnn.keras").exists():
        state.update(ae=Autoencoder.load(MODEL_DIR, "autoencoder"), dnn=WearDNN.load(MODEL_DIR, "dnn"))


load()


def dnn_frame(scores, features, components):
    dnn = state["dnn"]
    frame = pd.concat([
        pd.DataFrame({"anomaly_score": scores}),
        pd.DataFrame(features, columns=dnn.feature_names),
        pd.DataFrame([c.component_features for c in components], columns=dnn.component_feature_names),
        pd.get_dummies(pd.Categorical([c.component for c in components], categories=dnn.components), prefix="component", dtype=float),
    ], axis=1)
    return frame.to_numpy(dtype=float)


def wear_report(dnn, x, wear, rul):
    pred_wear, pred_rul = dnn.predict_wear_rul(x)
    return {
        "samples": len(x),
        "wear_mae": round(mean_absolute_error(wear, pred_wear), 2),
        "wear_mae_baseline": round(mean_absolute_error(wear, np.full(len(wear), wear.mean())), 2),
        "rul_mae": round(mean_absolute_error(rul, pred_rul), 2),
        "rul_mae_baseline": round(mean_absolute_error(rul, np.full(len(rul), rul.mean())), 2),
    }


def severity(wear, rul):
    if rul < 10:
        return "CRITICAL"
    if rul < 25 or wear > 80:
        return "HIGH"
    if rul < 40 or wear > 60:
        return "MEDIUM"
    return "LOW"


@app.get("/health")
def health():
    return {"trained": "dnn" in state, "version": VERSION}


@app.post("/train")
def train(data: TrainPayload):
    set_random_seed(0)
    MODEL_DIR.mkdir(exist_ok=True)

    healthy_train, healthy_test, previous_train, previous_test = train_test_split(np.array(data.healthy), np.array(data.healthy_previous), test_size=0.2, random_state=0)
    ae = Autoencoder(healthy_train.shape[1])
    ae.fit(healthy_train, previous_train, MODEL_DIR / "autoencoder.keras")

    labeled = data.labeled
    dnn = WearDNN(len(data.feature_names) + len(data.component_feature_names) + 1 + len({s.component for s in labeled}))
    dnn.feature_names = data.feature_names
    dnn.component_feature_names = data.component_feature_names
    dnn.components = sorted({s.component for s in labeled})
    state.update(ae=ae, dnn=dnn)

    scores, flags = ae.score(np.array([s.features for s in labeled]), np.array([s.previous_features for s in labeled]))
    x = dnn_frame(scores, [s.features for s in labeled], labeled)
    wear, rul = np.array([s.wear for s in labeled]), np.array([s.rul for s in labeled])
    train_idx, test_idx = next(GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=0).split(x, groups=[s.item_id for s in labeled]))
    dnn.fit(x[train_idx], wear[train_idx], rul[train_idx], MODEL_DIR / "dnn.keras")

    ae.save(MODEL_DIR, "autoencoder")
    dnn.save(MODEL_DIR, "dnn")

    _, test_flags = ae.score(healthy_test, previous_test)
    report = {"autoencoder": {"train_samples": len(healthy_train), "test_healthy_flagged_rate": round(float(test_flags.mean()), 3)}}
    if data.faulty:
        faulty_flags = ae.score(np.array(data.faulty), np.array(data.faulty_previous))[1]
        truth = np.r_[np.zeros(len(test_flags)), np.ones(len(faulty_flags))]
        predicted = np.r_[test_flags, faulty_flags]
        report["autoencoder"] |= {
            "precision": round(precision_score(truth, predicted, zero_division=0), 3),
            "recall": round(recall_score(truth, predicted), 3),
        }
    report["dnn_test_all"] = wear_report(dnn, x[test_idx], wear[test_idx], rul[test_idx])
    anomalous = test_idx[flags[test_idx]]
    if len(anomalous):
        report["dnn_test_anomalous"] = wear_report(dnn, x[anomalous], wear[anomalous], rul[anomalous])
    return report


@app.post("/predict")
def predict(data: PredictionPayload):
    if "dnn" not in state or len(state["dnn"].feature_names) != len(data.features):
        raise HTTPException(409, "Models are not trained for these features")

    scores, flags = state["ae"].score([data.features], [data.previous_features])
    score, is_anomaly = float(scores[0]), bool(flags[0])
    base = {"anomaly_score": round(score, 4), "model_version": VERSION, "calculated_at": datetime.now().isoformat()}
    alerts, components = [], []

    if is_anomaly and data.components:
        n = len(data.components)
        wear, rul = state["dnn"].predict_wear_rul(dnn_frame([score] * n, [data.features] * n, data.components))
        worst = int(np.argmax(wear))
        for i, c in enumerate(data.components):
            components.append({"component_id": c.component_id, "wear_percent": round(float(wear[i]), 2), "rul_percent": round(float(rul[i]), 2)})
            alerts.append({
                **base, **components[-1], "action_id": None,
                "kind": "ANOMALY" if i == worst else "WEAR",
                "severity": severity(wear[i], rul[i]),
                "message": f"Abnormal usage pattern. {c.component}: predicted wear {wear[i]:.0f}%, remaining useful life {rul[i]:.0f}%",
            })
    else:
        alerts.append({**base, "component_id": None, "action_id": None, "wear_percent": None, "rul_percent": None, "kind": "WEAR", "severity": "LOW",
                       "message": "Normal usage pattern, no wear assessment required"})

    used = data.hours_since_last_maintenance
    for action in data.maintenance_thresholds:
        remaining = action.interval_flight_hours - used
        if action.interval_flight_hours > 0 and remaining <= 10:
            alerts.append({**base, "component_id": None, "action_id": action.action_id, "kind": "MAINTENANCE", "severity": "HIGH",
                           "wear_percent": round(min(100.0, 100 * used / action.interval_flight_hours), 2),
                           "rul_percent": round(max(0.0, 100 * remaining / action.interval_flight_hours), 2),
                           "message": f"{action.action_name} due: {max(remaining, 0):.1f} flight hours left"})

    return {"anomaly_score": score, "is_anomaly": is_anomaly, "components": components, "alerts": alerts}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
