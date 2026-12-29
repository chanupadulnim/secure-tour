
from pathlib import Path
import json
import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.multioutput import MultiOutputClassifier
from sklearn.pipeline import Pipeline
from sklearn.base import clone
from sklearn.model_selection import train_test_split, GroupShuffleSplit
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix
)

# ==================================================
# 1. PROJECT PATHS
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

DATA_DIR = BASE_DIR / "data"
MODEL_DIR = BASE_DIR / "models"
RESULT_DIR = BASE_DIR / "results"

MODEL_DIR.mkdir(exist_ok=True)
RESULT_DIR.mkdir(exist_ok=True)

FEATURES_PATH = DATA_DIR / "prepared_features.csv"
TARGETS_PATH = DATA_DIR / "prepared_targets.csv"

MODEL_PATH = MODEL_DIR / "tourist_safety_model.joblib"

# ==================================================
# 2. LOAD PREPARED DATA
# ==================================================

print("\n========== TOURIST SAFETY MODEL TRAINING ==========\n")

X = pd.read_csv(FEATURES_PATH)
y = pd.read_csv(TARGETS_PATH)

print("Features shape:", X.shape)
print("Targets shape:", y.shape)

if len(X) != len(y):
    raise ValueError("Feature and target records do not match.")

# ==================================================
# 3. DEFINE FEATURES AND TARGETS
# ==================================================

categorical_features = [
    "location_name"
]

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

required_features = categorical_features + numeric_features

if list(X.columns) != required_features:
    raise ValueError("Unexpected input feature columns.")

if list(y.columns) != target_columns:
    raise ValueError("Unexpected prediction target columns.")

if X.isnull().any().any() or y.isnull().any().any():
    raise ValueError("Missing values detected.")

risk_levels = ["Low", "Medium", "High"]

for column in target_columns:
    if not y[column].isin(risk_levels).all():
        raise ValueError(f"Unexpected labels in {column}")

# ==================================================
# 4. CREATE MODEL PIPELINE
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

    multi_output_model = MultiOutputClassifier(
        random_forest,
        n_jobs=1
    )

    return Pipeline(
        steps=[
            ("preprocessing", preprocessor),
            ("classifier", multi_output_model)
        ]
    )

# ==================================================
# 5. MODEL EVALUATION FUNCTION
# ==================================================

def evaluate_model(model, X_test, y_test, evaluation_name):

    predictions = model.predict(X_test)

    print(f"\n========== {evaluation_name} ==========")

    # Exact-match accuracy:
    # A record is correct only when all seven
    # threat predictions match their actual labels.

    exact_match = (
        y_test.to_numpy() == predictions
    ).all(axis=1).mean()

    print(f"\nExact-match accuracy: {exact_match:.4f}")

    # Overall macro metrics across all seven outputs

    precision, recall, f1, _ = (
        precision_recall_fscore_support(
            y_test.to_numpy().ravel(),
            predictions.ravel(),
            labels=risk_levels,
            average="macro",
            zero_division=0
        )
    )

    print(f"Overall macro precision: {precision:.4f}")
    print(f"Overall macro recall:    {recall:.4f}")
    print(f"Overall macro F1-score:  {f1:.4f}")

    evaluation_results = {
        "evaluation": evaluation_name,
        "exact_match_accuracy": float(exact_match),
        "overall_macro_precision": float(precision),
        "overall_macro_recall": float(recall),
        "overall_macro_f1": float(f1),
        "threat_results": {}
    }

    # Individual evaluation for each threat

    for index, column in enumerate(target_columns):

        true_values = y_test[column]
        predicted_values = predictions[:, index]

        accuracy = accuracy_score(
            true_values,
            predicted_values
        )

        p, r, f, _ = precision_recall_fscore_support(
            true_values,
            predicted_values,
            labels=risk_levels,
            average="macro",
            zero_division=0
        )

        print(f"\n--- {column} ---")
        print(f"Accuracy:  {accuracy:.4f}")
        print(f"Precision: {p:.4f}")
        print(f"Recall:    {r:.4f}")
        print(f"F1-score:  {f:.4f}")

        print("\nClassification report:")

        print(
            classification_report(
                true_values,
                predicted_values,
                labels=risk_levels,
                zero_division=0
            )
        )

        matrix = confusion_matrix(
            true_values,
            predicted_values,
            labels=risk_levels
        )

        print("Confusion matrix (Low, Medium, High):")
        print(matrix)

        evaluation_results["threat_results"][column] = {
            "accuracy": float(accuracy),
            "precision_macro": float(p),
            "recall_macro": float(r),
            "f1_macro": float(f),
            "confusion_matrix": matrix.tolist()
        }

    return evaluation_results

# ==================================================
# 6. RANDOM TRAIN / TEST EVALUATION
# ==================================================

print("\n========== RANDOM SPLIT EVALUATION ==========")

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42
)

print("Training records:", len(X_train))
print("Testing records:", len(X_test))

random_pipeline = create_model_pipeline()

random_pipeline.fit(X_train, y_train)

random_results = evaluate_model(
    random_pipeline,
    X_test,
    y_test,
    "Random Split"
)

# ==================================================
# 7. LOCATION-GROUPED EVALUATION
# ==================================================

print("\n========== LOCATION-GROUPED EVALUATION ==========")

groups = X["location_name"]

group_splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42
)

train_indices, test_indices = next(
    group_splitter.split(X, y, groups=groups)
)

X_group_train = X.iloc[train_indices]
X_group_test = X.iloc[test_indices]

y_group_train = y.iloc[train_indices]
y_group_test = y.iloc[test_indices]

print("Training records:", len(X_group_train))
print("Testing records:", len(X_group_test))

print(
    "Training locations:",
    X_group_train["location_name"].nunique()
)

print(
    "Testing locations:",
    X_group_test["location_name"].nunique()
)

overlap = set(
    X_group_train["location_name"]
).intersection(
    set(X_group_test["location_name"])
)

if overlap:
    raise ValueError("Location leakage detected.")

group_pipeline = create_model_pipeline()

group_pipeline.fit(X_group_train, y_group_train)

group_results = evaluate_model(
    group_pipeline,
    X_group_test,
    y_group_test,
    "Location-Grouped Split"
)

# ==================================================
# 8. SAVE EVALUATION RESULTS
# ==================================================

all_results = {
    "random_split": random_results,
    "location_grouped_split": group_results
}

results_path = RESULT_DIR / "model_evaluation.json"

with open(results_path, "w", encoding="utf-8") as file:
    json.dump(all_results, file, indent=4)

print("\nEvaluation results saved:")
print(results_path)

# ==================================================
# 9. TRAIN FINAL MODEL USING ALL RECORDS
# ==================================================

print("\n========== FINAL MODEL TRAINING ==========")

final_pipeline = create_model_pipeline()

final_pipeline.fit(X, y)

joblib.dump(
    {
        "model": final_pipeline,
        "feature_columns": required_features,
        "target_columns": target_columns,
        "risk_levels": risk_levels
    },
    MODEL_PATH
)

print("\nFinal model saved successfully:")
print(MODEL_PATH)

print("\nTotal training records:", len(X))
print("Number of input features:", len(required_features))
print("Number of prediction targets:", len(target_columns))

print("\n========== MODEL TRAINING COMPLETED ==========\n")
