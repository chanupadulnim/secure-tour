
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent

FEATURES_PATH = BASE_DIR / "data" / "prepared_features.csv"
TARGETS_PATH = BASE_DIR / "data" / "prepared_targets.csv"

X = pd.read_csv(FEATURES_PATH)
y = pd.read_csv(TARGETS_PATH)

data = pd.concat(
    [X[["location_name"]], y],
    axis=1
)

threat_columns = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft"
]

print("\n========== LOCATION RISK ANALYSIS ==========\n")

print("Total locations:", data["location_name"].nunique())

for threat in threat_columns:

    print(f"\n========== {threat} ==========")

    distribution = pd.crosstab(
        data["location_name"],
        data[threat]
    )

    for level in ["Low", "Medium", "High"]:
        if level not in distribution.columns:
            distribution[level] = 0

    distribution = distribution[
        ["Low", "Medium", "High"]
    ]

    high_locations = distribution[
        distribution["High"] > 0
    ]

    print(
        "Locations containing High risk:",
        len(high_locations)
    )

    print("\nTop locations by High-risk records:")

    print(
        high_locations
        .sort_values("High", ascending=False)
        .head(10)
        .to_string()
    )

    print("\nLocations with no High-risk records:")

    print(
        distribution[
            distribution["High"] == 0
        ].index.tolist()
    )

print("\n========== ANALYSIS COMPLETED ==========\n")
