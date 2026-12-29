
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
TARGETS_PATH = BASE_DIR / "data" / "prepared_targets.csv"

y = pd.read_csv(TARGETS_PATH)

threat_columns = [
    "risk_harassment",
    "risk_pickpocket",
    "risk_scam",
    "risk_bag_snatching",
    "risk_theft",
    "risk_extortion",
    "risk_money_theft"
]

risk_levels = ["Low", "Medium", "High"]

print("\n========== THREAT CLASS DISTRIBUTION ==========\n")

for threat in threat_columns:

    counts = (
        y[threat]
        .value_counts()
        .reindex(risk_levels, fill_value=0)
    )

    percentages = (
        counts / len(y) * 100
    ).round(2)

    print(f"\n{threat}")
    print("-" * 35)

    for level in risk_levels:
        print(
            f"{level:8} : "
            f"{counts[level]:5} records "
            f"({percentages[level]:6.2f}%)"
        )

print("\nTotal records:", len(y))
print("\n========== ANALYSIS COMPLETED ==========\n")
