
from pathlib import Path
import pandas as pd

# --------------------------------------------------
# 1. PROJECT PATHS
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

INPUT_PATH = BASE_DIR / "data" / "tourist_safety_dataset.csv"
OUTPUT_PATH = BASE_DIR / "data" / "cleaned_dataset.csv"

# --------------------------------------------------
# 2. LOAD DATASET
# --------------------------------------------------

print("\n========== DATA PREPROCESSING ==========\n")

df = pd.read_csv(INPUT_PATH)

original_records = len(df)

print(f"Original records: {original_records}")

# --------------------------------------------------
# 3. DEFINE REQUIRED COLUMNS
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
    "hour",
    "day_night",
    "day_of_week",
    "is_weekend",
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

required_columns = feature_columns + target_columns

missing_columns = [
    column for column in required_columns
    if column not in df.columns
]

if missing_columns:
    raise ValueError(
        f"Missing required columns: {missing_columns}"
    )

# --------------------------------------------------
# 4. REMOVE EXACT DUPLICATES
# --------------------------------------------------

duplicates = df.duplicated().sum()

df = df.drop_duplicates().copy()

print(f"Duplicate records removed: {duplicates}")

# --------------------------------------------------
# 5. CLEAN LOCATION NAMES
# --------------------------------------------------

df["location_name"] = (
    df["location_name"]
    .astype("string")
    .str.strip()
)

# --------------------------------------------------
# 6. NORMALIZE HOUR VALUES
# --------------------------------------------------

df["hour"] = pd.to_numeric(
    df["hour"],
    errors="coerce"
)

# Convert midnight represented as 24 to 0
df.loc[df["hour"] == 24, "hour"] = 0

invalid_hours = (
    df["hour"].isna()
    | ~df["hour"].between(0, 23)
    | (df["hour"] % 1 != 0)
)

if invalid_hours.any():
    raise ValueError(
        "Invalid hour values found. Please inspect the dataset."
    )

df["hour"] = df["hour"].astype(int)

# --------------------------------------------------
# 7. NORMALIZE DAY AND NIGHT
# --------------------------------------------------

df["day_night"] = (
    df["day_night"]
    .astype("string")
    .str.strip()
    .str.lower()
)

valid_day_night = ["day", "night"]

if not df["day_night"].isin(valid_day_night).all():
    raise ValueError("Unexpected day_night values found.")

# --------------------------------------------------
# 8. VALIDATE WEEKDAY VALUES
# --------------------------------------------------

df["day_of_week"] = pd.to_numeric(
    df["day_of_week"],
    errors="coerce"
)

if (
    df["day_of_week"].isna().any()
    or not df["day_of_week"].between(0, 6).all()
    or (df["day_of_week"] % 1 != 0).any()
):
    raise ValueError("Invalid day_of_week values found.")

df["day_of_week"] = df["day_of_week"].astype(int)

# Monday = 0, Sunday = 6
df["is_weekend"] = (
    df["day_of_week"].isin([5, 6]).astype(int)
)

# --------------------------------------------------
# 9. NORMALIZE THREAT LABELS
# --------------------------------------------------

for column in target_columns:

    df[column] = (
        df[column]
        .astype("string")
        .str.strip()
        .str.title()
        .replace({"Hight": "High"})
    )

    valid_levels = ["Low", "Medium", "High"]

    invalid_values = ~df[column].isin(valid_levels)

    if invalid_values.any():
        raise ValueError(
            f"Unexpected values in {column}: "
            f"{df.loc[invalid_values, column].unique()}"
        )

# --------------------------------------------------
# 10. CHECK MISSING VALUES
# --------------------------------------------------

missing_values = df[required_columns].isnull().sum()

if missing_values.any():
    print("\nMissing values detected:")
    print(missing_values[missing_values > 0])

    raise ValueError(
        "Missing values must be investigated before training."
    )

# --------------------------------------------------
# 11. SAVE CLEANED DATASET
# --------------------------------------------------

df.to_csv(OUTPUT_PATH, index=False)

# --------------------------------------------------
# 12. DISPLAY RESULTS
# --------------------------------------------------

print("\n========== PREPROCESSING RESULTS ==========")

print(f"Original records: {original_records}")
print(f"Cleaned records: {len(df)}")
print(f"Duplicates removed: {duplicates}")
print(f"Unique locations: {df['location_name'].nunique()}")
print(f"Hour range: {df['hour'].min()} - {df['hour'].max()}")

print("\nThreat category distributions:")

for column in target_columns:
    print(f"\n{column}")
    print(df[column].value_counts())

print("\nCleaned dataset saved to:")
print(OUTPUT_PATH)

print("\n========== PREPROCESSING COMPLETED ==========\n")
