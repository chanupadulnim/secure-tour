type SafetyLocation = {
  name: string;
  harassment: string;
  pickpocket: string;
  scam: string;
  bag_snatching: string;
  theft: string;
  extortion: string;
  money_theft: string;
  overall: string;
};

export type ThreatAlert = {
  threat: string;
  riskLevel: string;
  recommendation: string;
};

const threatInformation: {
  key: keyof SafetyLocation;
  name: string;
  recommendation: string;
}[] = [
  {
    key: "harassment",
    name: "Harassment",
    recommendation:
      "Stay in public and well-populated areas. Avoid isolated places and seek assistance from trusted authorities if you feel threatened.",
  },
  {
    key: "pickpocket",
    name: "Pickpocketing",
    recommendation:
      "Keep your wallet and phone secure. Avoid carrying valuables in easily accessible pockets, especially in crowded places.",
  },
  {
    key: "scam",
    name: "Scams",
    recommendation:
      "Be cautious of unsolicited offers and unusually cheap services. Confirm prices before making payments.",
  },
  {
    key: "bag_snatching",
    name: "Bag Snatching",
    recommendation:
      "Keep your bag close to your body. Avoid displaying valuable items and remain alert near roads and crowded areas.",
  },
  {
    key: "theft",
    name: "Theft",
    recommendation:
      "Keep personal belongings secure. Do not leave valuables unattended, particularly in public places.",
  },
  {
    key: "extortion",
    name: "Extortion",
    recommendation:
      "Avoid confrontations and do not hand over money under pressure. Move to a safe public place and contact the police if necessary.",
  },
  {
    key: "money_theft",
    name: "Money Theft",
    recommendation:
      "Keep cash and bank cards secure. Use trusted payment methods and avoid displaying large amounts of money.",
  },
];

export function getHighRiskThreats(location: SafetyLocation): ThreatAlert[] {
  return threatInformation
    .filter((item) => {
      const risk = String(location[item.key]).toLowerCase();
      return risk === "high" || risk === "hight";
    })
    .map((item) => ({
      threat: item.name,
      riskLevel: "High",
      recommendation: item.recommendation,
    }));
}
