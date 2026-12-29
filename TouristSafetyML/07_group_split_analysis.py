
from pathlib import Path
import pandas as pd

from sklearn.model_selection import GroupShuffleSplit

BASE_DIR = Path(__file__).resolve().parent

X = pd.read_csv(BASE_DIR / "data" / "prepared_features.csv")
y = pd.read_csv(BASE_DIR / "data" / "prepared_targets.csv")

threats = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft"
]

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42
)

train_idx, test_idx = next(
    splitter.split(X, y, groups=X["location_name"])
)

for name, indices in [
    ("TRAINING", train_idx),
    ("TESTING", test_idx)
]:
    print(f"\n========== {name} DATA ==========")

    locations = sorted(
        X.iloc[indices]["location_name"].unique()
    )

    print("Number of locations:", len(locations))
    print("Locations:", locations)

    subset = y.iloc[indices]

    for threat in threats:
        counts = (
            subset[threat]
            .value_counts()
            .reindex(["Low", "Medium", "High"], fill_value=0)
        )

        print(f"\n{threat}")
        print(counts.to_string())

print("\n========== SPLIT ANALYSIS COMPLETED ==========")
