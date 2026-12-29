
RISK_SCORES = {
    "Low": 1,
    "Medium": 2,
    "High": 3
}

THREAT_WEIGHTS = {
    "risk_harassment": 0.25,
    "risk_extortion": 0.20,
    "risk_bag_snatching": 0.15,
    "risk_theft": 0.15,
    "risk_money_theft": 0.10,
    "risk_pickpocket": 0.10,
    "risk_scam": 0.05
}

def classify_risk(score):
    if score <= 1.20:
        return "Low"
    elif score <= 1.45:
        return "Medium"
    return "High"

def calculate_risk(predictions):
    score = sum(
        RISK_SCORES[predictions[threat]] * weight
        for threat, weight in THREAT_WEIGHTS.items()
    )

    percentage = ((score - 1) / 2) * 100

    return round(score, 2), round(percentage, 2), classify_risk(score)


scenarios = {
    "All Low": {key: "Low" for key in THREAT_WEIGHTS},
    "All Medium": {key: "Medium" for key in THREAT_WEIGHTS},
    "All High": {key: "High" for key in THREAT_WEIGHTS}
}

for name, predictions in scenarios.items():
    score, percentage, level = calculate_risk(predictions)

    print(f"\n{name}")
    print(f"Weighted Score: {score}")
    print(f"Risk Index: {percentage}/100")
    print(f"Overall Risk: {level}")

print("\n========== BOUNDARY TESTS ==========")

boundary_tests = [
    (1.20, "Low"),
    (1.21, "Medium"),
    (1.45, "Medium"),
    (1.46, "High")
]

for score, expected in boundary_tests:
    actual = classify_risk(score)
    result = "PASS" if actual == expected else "FAIL"

    print(
        f"Score: {score:.2f} | "
        f"Expected: {expected} | "
        f"Actual: {actual} | "
        f"{result}"
    )
print("\n========== BOUNDARY TESTS ==========")

boundary_tests = [
    (1.20, "Low"),
    (1.21, "Medium"),
    (1.45, "Medium"),
    (1.46, "High")
]

for score, expected in boundary_tests:
    actual = classify_risk(score)
    result = "PASS" if actual == expected else "FAIL"

    print(
        f"Score: {score:.2f} | "
        f"Expected: {expected} | "
        f"Actual: {actual} | "
        f"{result}"
    )