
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
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support
)

# ==================================================
# 1. PROJECT PATHS
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

DATA_DIR = BASE_DIR / "data"
RESULT_DIR = BASE_DIR / "results"

RESULT_DIR.mkdir(exist_ok=True)

FEATURES_PATH = DATA_DIR / "prepared_features.csv"
TARGETS_PATH = DATA_DIR / "prepared_targets.csv"

OUTPUT_PATH = RESULT_DIR / "multi_location_evaluation.json"

# ==================================================
# 2. LOAD DATA
# ==================================================

print("\n========== MULTI LOCATION EVALUATION ==========\n")

X = pd.read_csv(FEATURES_PATH)
y = pd.read_csv(TARGETS_PATH)

if len(X) != len(y):
    raise ValueError("Feature and target records do not match.")

if X["location_name"].isnull().any():
    raise ValueError("Missing location names detected.")

target_columns = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft"
]

risk_levels = ["Low", "Medium", "High"]

if list(y.columns) != target_columns:
    raise ValueError("Unexpected target columns.")

if y.isnull().any().any():
    raise ValueError("Missing target values detected.")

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

required_features = categorical_features + numeric_features

if list(X.columns) != required_features:
    raise ValueError("Unexpected feature columns.")

print("Total records:", len(X))
print("Total locations:", X["location_name"].nunique())

# ==================================================
# 3. CREATE MODEL PIPELINE
# ==================================================

def create_model_pipeline():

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

    random_forest = RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_split=4,
        min_samples_leaf=2,
        class_weight="balanced_subsample",
        random_state=42,
        n_jobs=-1
    )

    classifier = MultiOutputClassifier(
        random_forest,
        n_jobs=1
    )

    return Pipeline(
        steps=[
            ("preprocessing", preprocessor),
            ("classifier", classifier)
        ]
    )

# ==================================================
# 4. EVALUATION FUNCTION
# ==================================================

def evaluate_split(model, X_test, y_test):

    predictions = model.predict(X_test)

    exact_match = (
        y_test.to_numpy() == predictions
    ).all(axis=1).mean()

    precision, recall, f1, _ = (
        precision_recall_fscore_support(
            y_test.to_numpy().ravel(),
            predictions.ravel(),
            labels=risk_levels,
            average="macro",
            zero_division=0
        )
    )

    threat_f1 = {}

    for index, threat in enumerate(target_columns):

        _, _, individual_f1, _ = (
            precision_recall_fscore_support(
                y_test[threat],
                predictions[:, index],
                labels=risk_levels,
                average="macro",
                zero_division=0
            )
        )

        threat_f1[threat] = float(individual_f1)

    return {
        "exact_match_accuracy": float(exact_match),
        "macro_precision": float(precision),
        "macro_recall": float(recall),
        "macro_f1": float(f1),
        "threat_macro_f1": threat_f1
    }

# ==================================================
# 5. FIVE LOCATION-GROUPED SPLITS
# ==================================================

seeds = [42, 21, 35, 55, 75]

groups = X["location_name"]

results = []

for run_number, seed in enumerate(seeds, start=1):

    print(f"\n========== RUN {run_number} ==========")
    print("Random seed:", seed)

    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=0.20,
        random_state=seed
    )

    train_indices, test_indices = next(
        splitter.split(X, y, groups=groups)
    )

    X_train = X.iloc[train_indices]
    X_test = X.iloc[test_indices]

    y_train = y.iloc[train_indices]
    y_test = y.iloc[test_indices]

    train_locations = set(X_train["location_name"])
    test_locations = set(X_test["location_name"])

    if train_locations.intersection(test_locations):
        raise ValueError("Location leakage detected.")

    print("Training locations:", len(train_locations))
    print("Testing locations:", len(test_locations))
    print("Training records:", len(X_train))
    print("Testing records:", len(X_test))

    model = create_model_pipeline()

    model.fit(X_train, y_train)

    metrics = evaluate_split(
        model,
        X_test,
        y_test
    )

    print(
        "Exact-match accuracy:",
        round(metrics["exact_match_accuracy"] * 100, 2),
        "%"
    )

    print(
        "Macro F1:",
        round(metrics["macro_f1"] * 100, 2),
        "%"
    )

    results.append({
        "run": run_number,
        "random_seed": seed,
        "training_locations": len(train_locations),
        "testing_locations": len(test_locations),
        "training_records": len(X_train),
        "testing_records": len(X_test),
        **metrics
    })

# ==================================================
# 6. CALCULATE AVERAGE PERFORMANCE
# ==================================================

metric_names = [
    "exact_match_accuracy",
    "macro_precision",
    "macro_recall",
    "macro_f1"
]

summary = {}

print("\n========== FIVE SPLIT SUMMARY ==========\n")

for metric in metric_names:

    values = [
        result[metric]
        for result in results
    ]

    average = float(np.mean(values))
    standard_deviation = float(np.std(values, ddof=1))

    summary[metric] = {
        "mean": average,
        "standard_deviation": standard_deviation
    }

    print(
        f"{metric}: "
        f"{average * 100:.2f}% "
        f"+/- {standard_deviation * 100:.2f}%"
    )

# Individual threat performance across runs

print("\n========== THREAT PERFORMANCE SUMMARY ==========\n")

threat_summary = {}

for threat in target_columns:

    values = [
        result["threat_macro_f1"][threat]
        for result in results
    ]

    average = float(np.mean(values))
    standard_deviation = float(np.std(values, ddof=1))

    threat_summary[threat] = {
        "mean_macro_f1": average,
        "standard_deviation": standard_deviation
    }

    print(
        f"{threat}: "
        f"{average * 100:.2f}% "
        f"+/- {standard_deviation * 100:.2f}%"
    )

# ==================================================
# 7. SAVE RESULTS
# ==================================================

output = {
    "evaluation": "Five Repeated Location-Grouped Splits",
    "number_of_runs": len(seeds),
    "random_seeds": seeds,
    "test_size": 0.20,
    "individual_runs": results,
    "overall_summary": summary,
    "threat_summary": threat_summary
}

with open(OUTPUT_PATH, "w", encoding="utf-8") as file:
    json.dump(output, file, indent=4)

print("\nResults saved to:")
print(OUTPUT_PATH)

print("\n========== EVALUATION COMPLETED ==========\n")
