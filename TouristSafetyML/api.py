from pathlib import Path
from datetime import datetime, timezone
import os

import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pymongo import MongoClient
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import PyMongoError
from dotenv import load_dotenv

load_dotenv()


app = FastAPI(
    title="Sri Lanka Tourist Safety Prediction API",
    version="5.0"
)

# Allow the Expo app and Vite company dashboard to call this API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to deployed app/dashboard domains before production.
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB Atlas configuration is read from the MONGODB_URI environment variable.
MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "TouristSafetyDB")
mongo_client = None
mongo_db = None

if MONGODB_URI:
    try:
        mongo_client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
        mongo_client.admin.command("ping")
        mongo_db = mongo_client[MONGODB_DATABASE]
        print(f"Connected to MongoDB database: {MONGODB_DATABASE}")
    except Exception as mongo_error:
        mongo_client = None
        mongo_db = None
        print(f"MongoDB connection failed: {mongo_error}")


def require_database():
    if mongo_db is None:
        raise HTTPException(
            status_code=503,
            detail="MongoDB is not connected. Check the MONGODB_URI environment variable."
        )
    return mongo_db


def mongo_document(document):
    if document is None:
        return None
    document["_id"] = str(document["_id"])
    return document


def save_risk_prediction(location_name, latitude, longitude, result, hour, day_of_week, selected_features=None):
    """Persist an ML prediction in the existing risk_predictions collection."""
    db = require_database()
    prediction = {
        "location_name": str(location_name),
        "latitude": float(latitude),
        "longitude": float(longitude),
        "prediction_time": datetime.now(timezone.utc),
        "threat_predictions": result["threat_predictions"],
        "weighted_risk_score": float(result["weighted_score"]),
        "risk_index": float(result["overall_risk_percentage"]),
        "overall_risk_level": result["overall_risk_level"],
        "model_name": "TouristSafetyML",
        "hour": int(hour),
        "day_of_week": int(day_of_week),
        "selected_features": selected_features or {},
        "is_demo": False,
    }
    inserted = db["risk_predictions"].insert_one(prediction)
    prediction["_id"] = str(inserted.inserted_id)
    return prediction


# --------------------------------------------------
# 1. LOAD MODEL AND DATASET
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "tourist_safety_model.joblib"
DATASET_PATH = BASE_DIR / "data" / "cleaned_dataset.csv"

model_package = joblib.load(MODEL_PATH)

model = model_package["model"]
FEATURE_COLUMNS = model_package["feature_columns"]
TARGET_COLUMNS = model_package["target_columns"]
RISK_LEVELS = model_package["risk_levels"]

if not DATASET_PATH.exists():
    raise FileNotFoundError(
        f"Dataset not found: {DATASET_PATH}. "
        "Place cleaned_dataset.csv inside the data folder."
    )

dataset = pd.read_csv(DATASET_PATH)

REQUIRED_DATA_COLUMNS = [
    "location_name",
    "lat",
    "lon",
    "area_cluster",
    "is_beach",
    "is_crowded",
    "is_tourist_place",
    "is_transit",
    "hour",
    "day_of_week",
    "police_nearby"
]

missing_columns = [
    col for col in REQUIRED_DATA_COLUMNS
    if col not in dataset.columns
]

if missing_columns:
    raise ValueError(
        f"Dataset is missing columns: {missing_columns}"
    )


# --------------------------------------------------
# 2. WEIGHTED SCORING MODEL
# --------------------------------------------------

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


# --------------------------------------------------
# 3. OVERALL RISK CLASSIFICATION THRESHOLDS
# --------------------------------------------------

LOW_RISK_MAX = 1.20
MEDIUM_RISK_MAX = 1.45


def classify_overall_risk(weighted_score):

    if weighted_score <= LOW_RISK_MAX:
        return "Low"

    elif weighted_score <= MEDIUM_RISK_MAX:
        return "Medium"

    else:
        return "High"


# --------------------------------------------------
# 4. REQUEST MODELS
# --------------------------------------------------

class PredictionRequest(BaseModel):
    location_name: str
    lat: float
    lon: float
    area_cluster: float
    is_beach: int = Field(ge=0, le=1)
    is_crowded: int = Field(ge=0, le=1)
    is_tourist_place: int = Field(ge=0, le=1)
    is_transit: int = Field(ge=0, le=1)
    hour: int = Field(ge=0, le=24)
    day_of_week: int = Field(ge=0, le=6)
    police_nearby: int = Field(ge=0, le=1)


class CurrentLocationRequest(BaseModel):
    lat: float
    lon: float
    hour: int = Field(ge=0, le=24)
    day_of_week: int = Field(ge=0, le=6)


class SelectedLocationRequest(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    hour: int = Field(ge=0, le=24)
    day_of_week: int = Field(ge=0, le=6)



class IncidentCreateRequest(BaseModel):
    incident_type: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=5, max_length=2000)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    location_name: str = Field(min_length=2, max_length=160)
    reported_by: str = Field(default="anonymous", max_length=120)




class IncidentStatusUpdateRequest(BaseModel):
    verification_status: str = Field(pattern="^(verified|rejected)$")
    reviewed_by: str = Field(
        default="Dashboard Agent",
        min_length=2,
        max_length=120
    )


class AlertCreateRequest(BaseModel):
    alert_type: str = Field(default="location_risk", max_length=80)
    tourist_id: str = Field(min_length=1, max_length=120)
    location_name: str = Field(min_length=2, max_length=160)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    risk_level: str = Field(pattern="^(Low|Medium|High)$")
    threats: list[str] = Field(default_factory=list)
    message: str = Field(min_length=2, max_length=1000)


# --------------------------------------------------
# 5. DISTANCE CALCULATION
# --------------------------------------------------

def calculate_distance(lat1, lon1, lat2, lon2):
    """
    Calculate distance between two coordinates in kilometres.
    """

    earth_radius = 6371

    lat1 = np.radians(lat1)
    lon1 = np.radians(lon1)
    lat2 = np.radians(lat2)
    lon2 = np.radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        np.sin(dlat / 2) ** 2
        + np.cos(lat1) * np.cos(lat2)
        * np.sin(dlon / 2) ** 2
    )

    return 2 * earth_radius * np.arcsin(np.sqrt(a))


# --------------------------------------------------
# 6. FIND NEAREST LOCATION AND TIME RECORD
# --------------------------------------------------

def find_matching_record(user_lat, user_lon, user_hour, user_day):

    location_groups = (
        dataset.groupby("location_name", as_index=False)
        .agg({
            "lat": "median",
            "lon": "median"
        })
    )

    location_groups["distance_km"] = location_groups.apply(
        lambda row: calculate_distance(
            user_lat,
            user_lon,
            row["lat"],
            row["lon"]
        ),
        axis=1
    )

    nearest_location = location_groups.loc[
        location_groups["distance_km"].idxmin()
    ]

    location_name = nearest_location["location_name"]
    distance_km = float(nearest_location["distance_km"])

    location_records = dataset[
        dataset["location_name"] == location_name
    ].copy()

    # Circular time difference.
    location_records["hour_difference"] = np.minimum(
        abs(location_records["hour"] - user_hour),
        24 - abs(location_records["hour"] - user_hour)
    )

    # Circular weekday difference.
    location_records["day_difference"] = np.minimum(
        abs(location_records["day_of_week"] - user_day),
        7 - abs(location_records["day_of_week"] - user_day)
    )

    # Normalised temporal distance.
    location_records["time_distance"] = (
        location_records["hour_difference"] / 12
        + location_records["day_difference"] / 3.5
    )

    matching_record = location_records.loc[
        location_records["time_distance"].idxmin()
    ]

    return matching_record, distance_km


# --------------------------------------------------
# 7. RANDOM FOREST + WEIGHTED SCORING
# --------------------------------------------------

def generate_prediction(input_data):

    features = pd.DataFrame(
        [input_data],
        columns=FEATURE_COLUMNS
    )

    predictions = model.predict(features)[0]

    threat_results = {
        threat: str(level)
        for threat, level in zip(TARGET_COLUMNS, predictions)
    }

    # Weighted Scoring Model.
    weighted_score = sum(
        RISK_SCORES[threat_results[threat]] * weight
        for threat, weight in THREAT_WEIGHTS.items()
    )

    # Normalised risk index: 0â€“100.
    risk_percentage = (
        (weighted_score - 1) / 2
    ) * 100

    # Overall risk classification.
    overall_risk_level = classify_overall_risk(
        weighted_score
    )

    return {
        "threat_predictions": threat_results,
        "weighted_score": round(float(weighted_score), 2),
        "overall_risk_percentage": round(
            float(risk_percentage), 2
        ),
        "overall_risk_level": overall_risk_level
    }


# --------------------------------------------------
# 8. HOME ENDPOINT
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Sri Lanka Tourist Safety API is running",
        "model_loaded": True,
        "dataset_loaded": True,
        "dataset_records": len(dataset),
        "unique_locations": int(
            dataset["location_name"].nunique()
        ),
        "overall_risk_thresholds": {
            "Low": f"1.00 - {LOW_RISK_MAX}",
            "Medium": f"Above {LOW_RISK_MAX} - {MEDIUM_RISK_MAX}",
            "High": f"Above {MEDIUM_RISK_MAX} - 3.00"
        }
    }


# --------------------------------------------------
# 9. EXISTING PREDICTION ENDPOINT
# --------------------------------------------------

@app.post("/predict")
def predict(request: PredictionRequest):

    try:
        hour = 0 if request.hour == 24 else request.hour

        input_data = {
            "location_name": request.location_name,
            "lat": request.lat,
            "lon": request.lon,
            "area_cluster": request.area_cluster,
            "is_beach": request.is_beach,
            "is_crowded": request.is_crowded,
            "is_tourist_place": request.is_tourist_place,
            "is_transit": request.is_transit,
            "hour_sin": np.sin(2 * np.pi * hour / 24),
            "hour_cos": np.cos(2 * np.pi * hour / 24),
            "day_sin": np.sin(
                2 * np.pi * request.day_of_week / 7
            ),
            "day_cos": np.cos(
                2 * np.pi * request.day_of_week / 7
            ),
            "police_nearby": request.police_nearby
        }

        result = generate_prediction(input_data)
        save_risk_prediction(
            request.location_name, request.lat, request.lon, result,
            hour, request.day_of_week, input_data
        )

        return {
            "success": True,
            "location": request.location_name,
            "hour": hour,
            "day_of_week": request.day_of_week,
            **result
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# --------------------------------------------------
# 10. MANUAL LOCATION PREDICTION ENDPOINT
# --------------------------------------------------

@app.post("/predict/location")
def predict_selected_location(request: SelectedLocationRequest):
    """
    Predict safety for a manually selected town using its coordinates.
    """

    try:
        hour = 0 if request.hour == 24 else request.hour

        matching_record, distance_km = find_matching_record(
            request.lat,
            request.lon,
            hour,
            request.day_of_week
        )

        input_data = {
            "location_name": matching_record["location_name"],
            "lat": float(matching_record["lat"]),
            "lon": float(matching_record["lon"]),
            "area_cluster": float(matching_record["area_cluster"]),
            "is_beach": int(matching_record["is_beach"]),
            "is_crowded": int(matching_record["is_crowded"]),
            "is_tourist_place": int(matching_record["is_tourist_place"]),
            "is_transit": int(matching_record["is_transit"]),
            "hour_sin": np.sin(2 * np.pi * hour / 24),
            "hour_cos": np.cos(2 * np.pi * hour / 24),
            "day_sin": np.sin(
                2 * np.pi * request.day_of_week / 7
            ),
            "day_cos": np.cos(
                2 * np.pi * request.day_of_week / 7
            ),
            "police_nearby": int(matching_record["police_nearby"])
        }

        result = generate_prediction(input_data)
        save_risk_prediction(
            matching_record["location_name"],
            matching_record["lat"],
            matching_record["lon"],
            result,
            hour,
            request.day_of_week,
            input_data
        )

        return {
            "success": True,
            "location": str(matching_record["location_name"]),
            "distance_from_dataset_location_km": round(
                distance_km, 3
            ),
            "hour": hour,
            "day_of_week": request.day_of_week,
            "matched_dataset_hour": int(matching_record["hour"]),
            "matched_dataset_day": int(
                matching_record["day_of_week"]
            ),
            "selected_features": {
                key: value
                for key, value in input_data.items()
            },
            **result
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# --------------------------------------------------
# 11. GPS-BASED CURRENT LOCATION PREDICTION
# --------------------------------------------------

@app.post("/predict/current")
def predict_current(request: CurrentLocationRequest):

    try:
        hour = 0 if request.hour == 24 else request.hour

        matching_record, distance_km = find_matching_record(
            request.lat,
            request.lon,
            hour,
            request.day_of_week
        )

        # Use the selected dataset record for location features.
        # Use actual current hour and weekday for temporal features.

        input_data = {
            "location_name": matching_record["location_name"],
            "lat": float(matching_record["lat"]),
            "lon": float(matching_record["lon"]),
            "area_cluster": float(matching_record["area_cluster"]),
            "is_beach": int(matching_record["is_beach"]),
            "is_crowded": int(matching_record["is_crowded"]),
            "is_tourist_place": int(
                matching_record["is_tourist_place"]
            ),
            "is_transit": int(matching_record["is_transit"]),
            "hour_sin": np.sin(2 * np.pi * hour / 24),
            "hour_cos": np.cos(2 * np.pi * hour / 24),
            "day_sin": np.sin(
                2 * np.pi * request.day_of_week / 7
            ),
            "day_cos": np.cos(
                2 * np.pi * request.day_of_week / 7
            ),
            "police_nearby": int(matching_record["police_nearby"])
        }

        result = generate_prediction(input_data)
        save_risk_prediction(
            matching_record["location_name"],
            matching_record["lat"],
            matching_record["lon"],
            result,
            hour,
            request.day_of_week,
            input_data
        )

        return {
            "success": True,
            "location": str(matching_record["location_name"]),
            "distance_from_dataset_location_km": round(
                distance_km, 3
            ),
            "hour": hour,
            "day_of_week": request.day_of_week,
            "matched_dataset_hour": int(matching_record["hour"]),
            "matched_dataset_day": int(
                matching_record["day_of_week"]
            ),
            "selected_features": {
                key: value
                for key, value in input_data.items()
            },
            **result
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# --------------------------------------------------
# 12. DATABASE HEALTH
# --------------------------------------------------

@app.get("/db/health")
def database_health():
    db = require_database()
    try:
        mongo_client.admin.command("ping")
        return {
            "success": True,
            "connected": True,
            "database": db.name,
            "collections": db.list_collection_names()
        }
    except PyMongoError as error:
        raise HTTPException(status_code=503, detail=f"MongoDB health check failed: {error}")


# --------------------------------------------------
# 13. INCIDENT REPORTS
# --------------------------------------------------

@app.post("/incidents", status_code=201)
def create_incident(request: IncidentCreateRequest):
    db = require_database()
    incident = {
        "incident_type": request.incident_type.strip().lower(),
        "description": request.description.strip(),
        "latitude": request.latitude,
        "longitude": request.longitude,
        "location_name": request.location_name.strip(),
        "reported_by": request.reported_by.strip() or "anonymous",
        "reported_at": datetime.now(timezone.utc),
        "verification_status": "pending",
        "is_demo": False,
    }
    try:
        inserted = db["incidents"].insert_one(incident)
        incident["_id"] = str(inserted.inserted_id)
        return {"success": True, "incident": incident}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not save incident: {error}")


@app.get("/incidents")
def get_incidents(
    verification_status: str | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000)
):
    db = require_database()
    query = {}
    if verification_status:
        query["verification_status"] = verification_status
    try:
        records = list(
            db["incidents"].find(query).sort("reported_at", -1).limit(limit)
        )
        return {"success": True, "count": len(records), "incidents": [mongo_document(x) for x in records]}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not retrieve incidents: {error}")


# --------------------------------------------------
# INCIDENT VERIFICATION
# --------------------------------------------------

@app.patch("/incidents/{incident_id}/status")
def update_incident_status(
    incident_id: str,
    request: IncidentStatusUpdateRequest
):
    db = require_database()

    try:
        object_id = ObjectId(incident_id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid incident ID.")

    try:
        incidents_collection = db["incidents"]
        existing_incident = incidents_collection.find_one({"_id": object_id})

        if existing_incident is None:
            raise HTTPException(status_code=404, detail="Incident not found.")

        if existing_incident.get("is_demo", False):
            raise HTTPException(
                status_code=403,
                detail="Demo incidents cannot be verified."
            )

        if existing_incident.get("verification_status") != "pending":
            raise HTTPException(
                status_code=409,
                detail="This incident has already been reviewed."
            )

        review_time = datetime.now(timezone.utc)
        result = incidents_collection.update_one(
            {
                "_id": object_id,
                "verification_status": "pending",
                "is_demo": {"$ne": True}
            },
            {
                "$set": {
                    "verification_status": request.verification_status,
                    "reviewed_by": request.reviewed_by.strip(),
                    "reviewed_at": review_time
                }
            }
        )

        if result.modified_count != 1:
            raise HTTPException(
                status_code=409,
                detail="Incident status changed. Please refresh and try again."
            )

        updated_incident = incidents_collection.find_one({"_id": object_id})
        return {
            "success": True,
            "message": f"Incident {request.verification_status} successfully.",
            "incident": mongo_document(updated_incident)
        }

    except HTTPException:
        raise
    except PyMongoError as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not update incident status: {error}"
        )


# --------------------------------------------------
# 14. RISK PREDICTIONS
# --------------------------------------------------

@app.get("/risk-predictions")
def get_risk_predictions(
    location_name: str | None = Query(default=None),
    risk_level: str | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000)
):
    db = require_database()
    query = {}
    if location_name:
        query["location_name"] = {"$regex": location_name, "$options": "i"}
    if risk_level:
        query["overall_risk_level"] = risk_level
    try:
        records = list(
            db["risk_predictions"].find(query).sort("prediction_time", -1).limit(limit)
        )
        return {"success": True, "count": len(records), "risk_predictions": [mongo_document(x) for x in records]}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not retrieve risk predictions: {error}")


# --------------------------------------------------
# 15. ALERTS
# --------------------------------------------------

@app.post("/alerts", status_code=201)
def create_alert(request: AlertCreateRequest):
    db = require_database()
    alert = {
        "alert_type": request.alert_type,
        "tourist_id": request.tourist_id,
        "location_name": request.location_name.strip(),
        "latitude": request.latitude,
        "longitude": request.longitude,
        "risk_level": request.risk_level,
        "threats": request.threats,
        "message": request.message.strip(),
        "created_at": datetime.now(timezone.utc),
        "status": "unread",
        "is_demo": False,
    }
    try:
        inserted = db["alerts"].insert_one(alert)
        alert["_id"] = str(inserted.inserted_id)
        return {"success": True, "alert": alert}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not save alert: {error}")


@app.get("/alerts")
def get_alerts(
    tourist_id: str | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000)
):
    db = require_database()
    query = {}
    if tourist_id:
        query["tourist_id"] = tourist_id
    if status:
        query["status"] = status
    try:
        records = list(db["alerts"].find(query).sort("created_at", -1).limit(limit))
        return {"success": True, "count": len(records), "alerts": [mongo_document(x) for x in records]}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not retrieve alerts: {error}")


# --------------------------------------------------
# 16. LOCATION AND POLICE STATION DATA
# --------------------------------------------------

@app.get("/locations")
def get_locations(limit: int = Query(default=500, ge=1, le=2000)):
    db = require_database()
    try:
        records = list(db["locations"].find({}).limit(limit))
        return {"success": True, "count": len(records), "locations": [mongo_document(x) for x in records]}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not retrieve locations: {error}")


@app.get("/police-stations")
def get_police_stations(limit: int = Query(default=500, ge=1, le=2000)):
    db = require_database()
    try:
        records = list(db["police_stations"].find({}).limit(limit))
        return {"success": True, "count": len(records), "police_stations": [mongo_document(x) for x in records]}
    except PyMongoError as error:
        raise HTTPException(status_code=500, detail=f"Could not retrieve police stations: {error}")
