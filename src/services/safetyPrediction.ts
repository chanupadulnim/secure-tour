const API_URL = "http://192.168.8.101:8000";

export type RiskLevel = "Low" | "Medium" | "High";

export interface CurrentLocationPrediction {
  lat: number;
  lon: number;
  hour: number;
  day_of_week: number;
}

export interface SafetyPredictionResponse {
  success: boolean;
  location: string;
  distance_from_dataset_location_km: number;
  hour: number;
  day_of_week: number;
  matched_dataset_hour: number;
  matched_dataset_day: number;
  selected_features: Record<string, string | number>;
  threat_predictions: Record<string, RiskLevel>;
  weighted_score: number;
  overall_risk_percentage: number;
  overall_risk_level: RiskLevel;
}

async function requestPrediction(
  endpoint: string,
  input: CurrentLocationPrediction,
): Promise<SafetyPredictionResponse> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Prediction API error (${response.status}): ${errorText}`);
  }

  const data: SafetyPredictionResponse = await response.json();

  if (!data.success) {
    throw new Error("Safety prediction failed.");
  }

  return data;
}

export function getCurrentLocationPrediction(
  input: CurrentLocationPrediction,
): Promise<SafetyPredictionResponse> {
  return requestPrediction("/predict/current", input);
}

export function getLocationPrediction(
  input: CurrentLocationPrediction,
): Promise<SafetyPredictionResponse> {
  return requestPrediction("/predict/location", input);
}
