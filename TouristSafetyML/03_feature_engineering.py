
from pathlib import Path
import numpy as np
import pandas as pd

# --------------------------------------------------
# 1. PROJECT PATHS
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"

INPUT_PATH = DATA_DIR / "cleaned_dataset.csv"

FEATURES_PATH = DATA_DIR / "prepared_features.csv"
TARGETS_PATH = DATA_DIR / "prepared_targets.csv"

# --------------------------------------------------
# 2. LOAD CLEANED DATASET
# --------------------------------------------------

print("\n========== FEATURE ENGINEERING ==========\n")

df = pd.read_csv(INPUT_PATH)

print(f"Loaded records: {len(df)}")

# --------------------------------------------------
# 3. DEFINE SEVEN PREDICTION TARGETS
# --------------------------------------------------

target_columns = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft"
]

# --------------------------------------------------
# 4. CREATE CYCLICAL HOUR FEATURES
# --------------------------------------------------

df["hour_sin"] = np.sin(
    2 * np.pi * df["hour"] / 24
)

df["hour_cos"] = np.cos(
    2 * np.pi * df["hour"] / 24
)

# --------------------------------------------------
# 5. CREATE CYCLICAL WEEKDAY FEATURES
# --------------------------------------------------

# Monday = 0, Sunday = 6

df["day_sin"] = np.sin(
    2 * np.pi * df["day_of_week"] / 7
)

df["day_cos"] = np.cos(
    2 * np.pi * df["day_of_week"] / 7
)

# --------------------------------------------------
# 6. DEFINE MODEL INPUT FEATURES
# --------------------------------------------------

feature_columns = [
    "location_name",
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

X = df[feature_columns].copy()

# --------------------------------------------------
# 7. DEFINE PREDICTION TARGETS
# --------------------------------------------------

y = df[target_columns].copy()

# --------------------------------------------------
# 8. CHECK FEATURE AND TARGET DATA
# --------------------------------------------------

if X.isnull().any().any():
    raise ValueError("Missing values found in input features.")

if y.isnull().any().any():
    raise ValueError("Missing values found in prediction targets.")

if not y.isin(["Low", "Medium", "High"]).all().all():
    raise ValueError("Unexpected threat labels found.")

# --------------------------------------------------
# 9. SAVE PREPARED DATA
# --------------------------------------------------

X.to_csv(FEATURES_PATH, index=False)
y.to_csv(TARGETS_PATH, index=False)

# --------------------------------------------------
# 10. DISPLAY RESULTS
# --------------------------------------------------

print("\n========== FEATURE ENGINEERING RESULTS ==========")

print(f"Total records: {len(df)}")

print(f"\nNumber of input features: {len(feature_columns)}")

print("\nInput feature columns:")
for column in feature_columns:
    print(f"- {column}")

print("\nPrediction target columns:")
for column in target_columns:
    print(f"- {column}")

print("\nFeature dataset shape:", X.shape)
print("Target dataset shape:", y.shape)

print("\nFeature files saved:")
print(FEATURES_PATH)
print(TARGETS_PATH)

print("\n========== FEATURE ENGINEERING COMPLETED ==========\n")
