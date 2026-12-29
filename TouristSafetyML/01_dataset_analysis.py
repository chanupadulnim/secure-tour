
from pathlib import Path
import pandas as pd

# Project paths
BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "tourist_safety_dataset.csv"

# Load dataset
df = pd.read_csv(DATA_PATH)

print("\n========== TOURIST SAFETY DATASET ANALYSIS ==========\n")

# 1. Dataset dimensions
print("Dataset shape:")
print(df.shape)

# 2. Column names
print("\nDataset columns:")
print(df.columns.tolist())

# 3. Missing values
print("\nMissing values:")
print(df.isnull().sum())

# 4. Duplicate records
print("\nDuplicate records:")
print(df.duplicated().sum())

# 5. Unique locations
print("\nUnique locations:")
print(df["location_name"].nunique())

# 6. Hour validation
print("\nHour distribution:")
print(df["hour"].value_counts().sort_index())

# 7. Weekday distribution
print("\nDay of week distribution:")
print(df["day_of_week"].value_counts().sort_index())

# 8. Threat distributions
threat_columns = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft",
]

print("\nThreat level distributions:")
for column in threat_columns:
    print(f"\n{column}:")
    print(df[column].value_counts())

print("\n========== ANALYSIS COMPLETED ==========\n")
