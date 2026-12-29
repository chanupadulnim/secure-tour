
from pathlib import Path
import json
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.multioutput import MultiOutputClassifier
from sklearn.pipeline import Pipeline
from sklearn.model_selection import GroupShuffleSplit
from sklearn.inspection import permutation_importance
from sklearn.metrics import f1_score

# ==================================================
# 1. PROJECT PATHS
# ==================================================

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
RESULT_DIR = BASE_DIR / "results"

RESULT_DIR.mkdir(exist_ok=True)

X = pd.read_csv(DATA_DIR / "prepared_features.csv")
y = pd.read_csv(DATA_DIR / "prepared_targets.csv")

# ==================================================
# 2. FEATURES AND TARGETS
# ==================================================

categorical_features = ["location_name"]

numeric_features = [
    "lat",
    "lon",
    "area_cluster",
    "is_beach",
    "is_crowded",
    "is_tourist_place",
    "is_transit",
    "hour_sin",
    "hour_cos",
    "day_sin",
    "day_cos",
    "police_nearby"
]

target_columns = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft"
]

# ==================================================
# 3. CREATE MODEL
# ==================================================

def create_model():

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "location_encoder",
                OneHotEncoder(handle_unknown="ignore"),
                categorical_features
            )
        ],
        remainder="passthrough"
    )

    forest = RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_split=4,
        min_samples_leaf=2,
        class_weight="balanced_subsample",
        random_state=42,
        n_jobs=-1
    )

    classifier = MultiOutputClassifier(
        forest,
        n_jobs=1
    )

    return Pipeline([
        ("preprocessing", preprocessor),
        ("classifier", classifier)
    ])

# ==================================================
# 4. LOCATION-GROUPED TRAIN / TEST SPLIT
# ==================================================

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42
)

train_idx, test_idx = next(
    splitter.split(X, y, groups=X["location_name"])
)

X_train = X.iloc[train_idx]
X_test = X.iloc[test_idx]

y_train = y.iloc[train_idx]
y_test = y.iloc[test_idx]

print("\n========== FEATURE IMPORTANCE ANALYSIS ==========")

print("Training locations:", X_train["location_name"].nunique())
print("Testing locations:", X_test["location_name"].nunique())

# ==================================================
# 5. TRAIN MODEL
# ==================================================

model = create_model()
model.fit(X_train, y_train)

print("\nModel training completed.")

# ==================================================
# 6. PERMUTATION IMPORTANCE
# ==================================================

def macro_f1_scorer(estimator, features, target):

    predictions = estimator.predict(features)

    return f1_score(
        target.to_numpy().ravel(),
        predictions.ravel(),
        labels=["Low", "Medium", "High"],
        average="macro",
        zero_division=0
    )


results = {}

for threat in target_columns:

    print(f"\nAnalysing: {threat}")

    target_index = target_columns.index(threat)

    def single_threat_scorer(estimator, features, target):

        predictions = estimator.predict(features)

        return f1_score(
            target,
            predictions[:, target_index],
            labels=["Low", "Medium", "High"],
            average="macro",
            zero_division=0
        )

    importance = permutation_importance(
        model,
        X_test,
        y_test[threat],
        scoring=single_threat_scorer,
        n_repeats=10,
        random_state=42,
        n_jobs=1
    )

    threat_results = []

    for feature, mean, std in zip(
        X.columns,
        importance.importances_mean,
        importance.importances_std
    ):

        threat_results.append({
            "feature": feature,
            "importance_mean": float(mean),
            "importance_std": float(std)
        })

    threat_results.sort(
        key=lambda item: item["importance_mean"],
        reverse=True
    )

    results[threat] = threat_results

    print("\nTop 5 important features:")

    for item in threat_results[:5]:

        print(
            f"{item['feature']}: "
            f"{item['importance_mean']:.5f}"
        )

# ==================================================
# 7. SAVE RESULTS
# ==================================================

output_path = RESULT_DIR / "feature_importance.json"

with open(output_path, "w", encoding="utf-8") as file:
    json.dump(results, file, indent=4)

print("\nResults saved to:")
print(output_path)

print("\n========== ANALYSIS COMPLETED ==========")
