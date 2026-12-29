import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import safetyLocationsData from "../data/safetyLocations.json";
import { getHighRiskThreats } from "../data/safetyRecommendations";
import sriLankaCities, { type SriLankaCity } from "../data/sriLankaCities";
import { getNearbyPoliceStations } from "../services/policeStations";
import {
  getCurrentLocationPrediction,
  getLocationPrediction,
  type SafetyPredictionResponse,
} from "../services/safetyPrediction";

type SafetyLocation = {
  name: string;
  latitude: number;
  longitude: number;
  harassment: string;
  pickpocket: string;
  scam: string;
  bag_snatching: string;
  theft: string;
  extortion: string;
  money_theft: string;
  overall: string;
};

const safetyLocations = safetyLocationsData as SafetyLocation[];
const ALERT_RADIUS_KM = 1;

const getRiskColor = (risk: string) => {
  switch (risk.toLowerCase()) {
    case "high":
    case "hight":
      return "#DC2626";
    case "medium":
      return "#F59E0B";
    default:
      return "#16A34A";
  }
};

const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) => {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const threatLabels: Record<string, string> = {
  risk_harassment: "Harassment",
  risk_pickpocket: "Pickpocketing",
  risk_scam: "Scams",
  risk_bag_snatching: "Bag Snatching",
  risk_theft: "Theft",
  risk_extortion: "Extortion",
  risk_money_theft: "Money Theft",
};

export default function HomeScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [monitoring, setMonitoring] = useState(false);

  const [currentLocation, setCurrentLocation] =
    useState<Location.LocationObject | null>(null);

  const [locationName, setLocationName] = useState("Location unavailable");

  const [nearestLocation, setNearestLocation] = useState<SafetyLocation | null>(
    null,
  );

  const [distance, setDistance] = useState<number | null>(null);

  const [proximityAlert, setProximityAlert] = useState<SafetyLocation | null>(
    null,
  );

  const [emergencyLoading, setEmergencyLoading] = useState(false);

  const [nearestPolice, setNearestPolice] = useState<{
    name: string;
    latitude: number;
    longitude: number;
    address: string;
    distance: number;
  } | null>(null);

  // ML prediction states
  const [mlPrediction, setMlPrediction] =
    useState<SafetyPredictionResponse | null>(null);

  const [predictionLoading, setPredictionLoading] = useState(false);

  const [predictionError, setPredictionError] = useState<string | null>(null);

  // Manual town search and its independent safety assessment.
  const [citySearch, setCitySearch] = useState("");
  const [selectedCity, setSelectedCity] = useState<SriLankaCity | null>(null);
  const [citySuggestionsVisible, setCitySuggestionsVisible] = useState(false);
  const [manualPrediction, setManualPrediction] =
    useState<SafetyPredictionResponse | null>(null);
  const [manualPredictionLoading, setManualPredictionLoading] = useState(false);
  const [manualPredictionError, setManualPredictionError] = useState<
    string | null
  >(null);

  const lastPredictionTime = useRef(0);
  const predictionInProgress = useRef(false);

  const activeAlertLocation = useRef<string | null>(null);

  // Get predictions from FastAPI using current GPS and time
  const fetchMLPrediction = async (
    position: Location.LocationObject,
    force = false,
  ) => {
    if (predictionInProgress.current) return;

    if (!force && Date.now() - lastPredictionTime.current < 60000) {
      return;
    }

    try {
      predictionInProgress.current = true;
      setPredictionLoading(true);
      setPredictionError(null);

      const now = new Date();

      // Convert JavaScript Sunday=0 to dataset Monday=0.
      const dayOfWeek = (now.getDay() + 6) % 7;

      const result = await getCurrentLocationPrediction({
        lat: position.coords.latitude,
        lon: position.coords.longitude,
        hour: now.getHours(),
        day_of_week: dayOfWeek,
      });

      setMlPrediction(result);
      lastPredictionTime.current = Date.now();
    } catch (error) {
      setPredictionError(
        error instanceof Error
          ? error.message
          : "Unable to retrieve safety predictions.",
      );
    } finally {
      predictionInProgress.current = false;
      setPredictionLoading(false);
    }
  };

  const matchingCities =
    citySearch.trim().length > 0
      ? sriLankaCities
          .filter((city) =>
            `${city.name} ${city.district}`
              .toLowerCase()
              .includes(citySearch.trim().toLowerCase()),
          )
          .slice(0, 8)
      : [];

  const assessSelectedCity = async () => {
    if (!selectedCity) {
      Alert.alert(
        "Select a Location",
        "Please search and select a Sri Lankan town first.",
      );
      return;
    }

    try {
      setManualPredictionLoading(true);
      setManualPredictionError(null);
      const now = new Date();
      const dayOfWeek = (now.getDay() + 6) % 7;
      const result = await getLocationPrediction({
        lat: selectedCity.latitude,
        lon: selectedCity.longitude,
        hour: now.getHours(),
        day_of_week: dayOfWeek,
      });
      setManualPrediction(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to assess this location.";
      setManualPredictionError(message);
      setManualPrediction(null);
    } finally {
      setManualPredictionLoading(false);
    }
  };

  // Process tourist location and calculate nearest dataset location
  const processPosition = async (
    position: Location.LocationObject,
    updateAddress = false,
    forcePrediction = false,
  ) => {
    setCurrentLocation(position);

    // Get ML predictions
    void fetchMLPrediction(position, forcePrediction);

    if (updateAddress) {
      try {
        const addresses = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        if (addresses.length > 0) {
          const address = addresses[0];

          const name = [address.district, address.city, address.region]
            .filter(Boolean)
            .join(", ");

          setLocationName(name || "Current location identified");
        }
      } catch {
        setLocationName("Current location identified");
      }
    }

    let closest: SafetyLocation | null = null;
    let shortestDistance = Infinity;

    for (const location of safetyLocations) {
      const calculatedDistance = calculateDistance(
        position.coords.latitude,
        position.coords.longitude,
        location.latitude,
        location.longitude,
      );

      if (calculatedDistance < shortestDistance) {
        shortestDistance = calculatedDistance;
        closest = location;
      }
    }

    setNearestLocation(closest);
    setDistance(shortestDistance);

    // Existing static dataset proximity alert
    if (
      closest &&
      closest.overall.toLowerCase() === "high" &&
      shortestDistance <= ALERT_RADIUS_KM
    ) {
      if (activeAlertLocation.current !== closest.name) {
        activeAlertLocation.current = closest.name;
        setProximityAlert(closest);

        const threats = getHighRiskThreats(closest);

        const threatNames = threats.map((threat) => threat.threat).join(", ");

        Alert.alert(
          "⚠️ Nearby Safety Alert",
          `You are approximately ${shortestDistance.toFixed(
            1,
          )} km from ${closest.name}.\n\nHigh-risk threats: ${
            threatNames || "General safety risk"
          }.\n\nPlease review the safety recommendations on the Home screen.`,
          [{ text: "I Understand" }],
        );
      }
    } else {
      activeAlertLocation.current = null;
      setProximityAlert(null);
    }
  };

  // Manually refresh current location and ML prediction
  const identifyLocation = async () => {
    try {
      setLoading(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Location Permission",
          "Please allow location access to identify nearby safety information.",
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      await processPosition(position, true, true);
    } catch {
      Alert.alert(
        "Location Error",
        "Unable to identify your location. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Start continuous location monitoring while Home screen is open
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    const startMonitoring = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();

        if (permission.status !== "granted") {
          setLoading(false);
          return;
        }

        if (cancelled) return;

        setMonitoring(true);

        const initialPosition = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (cancelled) return;

        await processPosition(initialPosition, true, true);
        setLoading(false);

        if (cancelled) return;

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 10000,
            distanceInterval: 50,
          },
          (position) => {
            void processPosition(position);
          },
        );

        if (cancelled) {
          subscription.remove();
        }
      } catch {
        setLoading(false);
        setMonitoring(false);
      }
    };

    startMonitoring();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  // Get fresh GPS coordinates for emergency actions
  const getEmergencyCoordinates = async () => {
    const permission = await Location.requestForegroundPermissionsAsync();

    if (permission.status !== "granted") {
      throw new Error("Location permission was not granted.");
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    setCurrentLocation(position);

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  };

  // Call Sri Lankan Police emergency number
  const callPolice = () => {
    Alert.alert(
      "Emergency Police Assistance",
      "Do you want to open the phone dialler to call the Sri Lankan Police emergency number 119?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Call 119",
          onPress: async () => {
            try {
              await Linking.openURL("tel:119");
            } catch {
              Alert.alert(
                "Unable to Open Dialler",
                "Please dial 119 manually.",
              );
            }
          },
        },
      ],
    );
  };

  // Share current location through the device sharing menu
  const shareMyLocation = async () => {
    try {
      setEmergencyLoading(true);

      const coordinates = await getEmergencyCoordinates();

      const mapsLink =
        `https://www.google.com/maps/search/?api=1&query=` +
        `${coordinates.latitude},${coordinates.longitude}`;

      await Share.share({
        title: "My Current Location",
        message:
          `I need assistance. This is my current location:\n\n` +
          `Latitude: ${coordinates.latitude}\n` +
          `Longitude: ${coordinates.longitude}\n\n` +
          `View my location on Google Maps:\n${mapsLink}`,
      });
    } catch {
      Alert.alert(
        "Location Sharing Error",
        "Unable to retrieve your location. Please check your location permission and try again.",
      );
    } finally {
      setEmergencyLoading(false);
    }
  };

  // Find nearest listed police station within 10 km
  const findNearestPolice = async () => {
    try {
      setEmergencyLoading(true);
      setNearestPolice(null);

      const coordinates = await getEmergencyCoordinates();

      const stations = await getNearbyPoliceStations(
        coordinates.latitude,
        coordinates.longitude,
        10000,
      );

      if (stations.length === 0) {
        Alert.alert(
          "No Police Stations Found",
          "No listed police stations were found within 10 km. OpenStreetMap coverage may be incomplete.",
        );
        return;
      }

      const sortedStations = stations
        .map((station) => ({
          ...station,
          distance: calculateDistance(
            coordinates.latitude,
            coordinates.longitude,
            station.latitude,
            station.longitude,
          ),
        }))
        .sort((a, b) => a.distance - b.distance);

      setNearestPolice(sortedStations[0]);
    } catch {
      Alert.alert(
        "Police Station Search",
        "Unable to find nearby police stations. Please check your internet connection and try again.",
      );
    } finally {
      setEmergencyLoading(false);
    }
  };

  // Open Google Maps directions to nearest police station
  const openPoliceDirections = async () => {
    if (!nearestPolice) return;

    const url =
      `https://www.google.com/maps/dir/?api=1&destination=` +
      `${nearestPolice.latitude},${nearestPolice.longitude}&travelmode=driving`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open Google Maps.");
    }
  };

  // Existing static threat information
  const mainThreats = nearestLocation
    ? [
        { label: "Harassment", risk: nearestLocation.harassment },
        { label: "Pickpocketing", risk: nearestLocation.pickpocket },
        { label: "Scams", risk: nearestLocation.scam },
        { label: "Bag Snatching", risk: nearestLocation.bag_snatching },
        { label: "Theft", risk: nearestLocation.theft },
        { label: "Extortion", risk: nearestLocation.extortion },
        { label: "Money Theft", risk: nearestLocation.money_theft },
      ]
    : [];

  const alertThreats = proximityAlert ? getHighRiskThreats(proximityAlert) : [];

  // ML threat predictions for display
  const predictedThreats = mlPrediction
    ? Object.entries(mlPrediction.threat_predictions).map(([key, risk]) => ({
        label: threatLabels[key] || key,
        risk,
      }))
    : [];

  return (
    <>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Welcome back</Text>
              <Text style={styles.title}>Tourist Safety</Text>
            </View>

            <View style={styles.logo}>
              <Text style={styles.logoText}>TS</Text>
            </View>
          </View>

          {/* Current Location */}
          <View style={styles.locationCard}>
            <Text style={styles.cardLabel}>CURRENT LOCATION</Text>

            <Text style={styles.locationText}>{locationName}</Text>

            <Text style={styles.locationHint}>
              {monitoring ? "Your location is being monitored" : "Location access is needed for safety updates"}
            </Text>

            <TouchableOpacity
              style={styles.refreshButton}
              onPress={identifyLocation}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.refreshText}>↻ Update location</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Manual Location Safety Search */}
          <View style={styles.manualSearchCard}>
            <Text style={styles.manualSearchTitle}>
              Explore a location
            </Text>
            <Text style={styles.manualSearchSubtitle}>
              Check safety before you travel.
            </Text>
            <View style={styles.citySearchInputWrap}>
              <Text style={styles.citySearchIcon}>⌕</Text>
              <TextInput
                value={citySearch}
                onChangeText={(value) => {
                  setCitySearch(value);
                  setSelectedCity(null);
                  setManualPrediction(null);
                  setManualPredictionError(null);
                  setCitySuggestionsVisible(true);
                }}
                onFocus={() => setCitySuggestionsVisible(true)}
                placeholder="Enter a city or town"
                placeholderTextColor="#94A3B8"
                style={styles.citySearchInput}
                autoCorrect={false}
              />
              {citySearch.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setCitySearch("");
                    setSelectedCity(null);
                    setManualPrediction(null);
                    setCitySuggestionsVisible(false);
                  }}
                >
                  <Text style={styles.clearSearchText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            {citySuggestionsVisible && matchingCities.length > 0 && (
              <View style={styles.citySuggestions}>
                {matchingCities.map((city) => (
                  <TouchableOpacity
                    key={`${city.name}-${city.district}`}
                    style={styles.citySuggestionRow}
                    onPress={() => {
                      setSelectedCity(city);
                      setCitySearch(`${city.name}, ${city.district} District`);
                      setCitySuggestionsVisible(false);
                      setManualPrediction(null);
                      setManualPredictionError(null);
                    }}
                  >
                    <Text style={styles.citySuggestionName}>{city.name}</Text>
                    <Text style={styles.citySuggestionDistrict}>
                      {city.district} District
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {citySuggestionsVisible &&
              citySearch.trim().length > 0 &&
              matchingCities.length === 0 && (
                <Text style={styles.noCityResults}>
                  No matching location found.
                </Text>
              )}
            {selectedCity && (
              <Text style={styles.selectedCityText}>
                Selected: {selectedCity.name} (
                {selectedCity.latitude.toFixed(4)},{" "}
                {selectedCity.longitude.toFixed(4)})
              </Text>
            )}
            <TouchableOpacity
              style={[
                styles.assessCityButton,
                (!selectedCity || manualPredictionLoading) &&
                  styles.assessCityButtonDisabled,
              ]}
              onPress={assessSelectedCity}
              disabled={!selectedCity || manualPredictionLoading}
            >
              {manualPredictionLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.assessCityButtonText}>
                  Check safety
                </Text>
              )}
            </TouchableOpacity>
            {manualPredictionError && (
              <Text style={styles.manualErrorText}>
                {manualPredictionError}
              </Text>
            )}
            {manualPrediction && (
              <View style={styles.manualResultBox}>
                <Text style={styles.manualResultHeading}>
                  SAFETY RESULT
                </Text>
                <Text style={styles.manualResultSelected}>
                  Location: {selectedCity?.name}
                </Text>
                <Text style={styles.manualResultMatched}>
                  Reference location: {manualPrediction.location}
                </Text>
                <Text style={styles.manualResultDistance}>
                  {manualPrediction.distance_from_dataset_location_km.toFixed(
                    2,
                  )}{" "}
                  from your selected location
                </Text>
                <View style={styles.manualRiskRow}>
                  <View>
                    <Text style={styles.manualRiskCaption}>OVERALL RISK</Text>
                    <Text
                      style={[
                        styles.manualRiskValue,
                        {
                          color: getRiskColor(
                            manualPrediction.overall_risk_level,
                          ),
                        },
                      ]}
                    >
                      {manualPrediction.overall_risk_level}
                    </Text>
                  </View>
                  <View style={styles.manualIndexBox}>
                    <Text style={styles.manualRiskCaption}>
                      RISK INDEX
                    </Text>
                    <Text style={styles.manualIndexValue}>
                      {manualPrediction.overall_risk_percentage.toFixed(1)} /
                      100
                    </Text>
                  </View>
                </View>
                <Text style={styles.manualThreatHeading}>
                  Safety risks
                </Text>
                {Object.entries(manualPrediction.threat_predictions).map(
                  ([key, risk]) => (
                    <View style={styles.threatRow} key={`manual-${key}`}>
                      <Text style={styles.threatLabel}>
                        {threatLabels[key] || key}
                      </Text>
                      <View
                        style={[
                          styles.threatBadge,
                          { backgroundColor: getRiskColor(risk) },
                        ]}
                      >
                        <Text style={styles.threatBadgeText}>{risk}</Text>
                      </View>
                    </View>
                  ),
                )}
                <Text style={styles.manualDisclaimer}>
                  This assessment uses the nearest location available in the
                  historical dataset; it does not mean that the selected town
                  has its own direct dataset records. The index is not an
                  incident probability.
                </Text>
              </View>
            )}
          </View>

          {/* Emergency help */}
          <View style={styles.emergencyCard}>
            <View style={styles.emergencyHeading}>
              <View style={styles.emergencyIcon}>
                <Text style={styles.emergencyIconText}>SOS</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.emergencyTitle}>Emergency help</Text>
                <Text style={styles.emergencySubtitle}>
                  Quick access to help
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.callPoliceButton}
              onPress={callPolice}
            >
              <Text style={styles.callPoliceButtonText}>
                Call Police · 119
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shareLocationButton}
              onPress={shareMyLocation}
              disabled={emergencyLoading}
            >
              <Text style={styles.shareLocationButtonText}>
                Share my location
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.findPoliceButton}
              onPress={findNearestPolice}
              disabled={emergencyLoading}
            >
              {emergencyLoading ? (
                <ActivityIndicator color="#06394A" />
              ) : (
                <Text style={styles.findPoliceButtonText}>
                  Find nearby police station
                </Text>
              )}
            </TouchableOpacity>

            {nearestPolice && (
              <View style={styles.nearestPoliceCard}>
                <Text style={styles.nearestPoliceLabel}>
                  NEAREST POLICE STATION
                </Text>

                <Text style={styles.nearestPoliceName}>
                  {nearestPolice.name}
                </Text>

                <Text style={styles.nearestPoliceAddress}>
                  {nearestPolice.address}
                </Text>

                <Text style={styles.nearestPoliceDistance}>
                  {nearestPolice.distance.toFixed(2)} km away
                </Text>

                <TouchableOpacity
                  style={styles.directionsButton}
                  onPress={openPoliceDirections}
                >
                  <Text style={styles.directionsButtonText}>
                    Get directions
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.emergencyNote}>
              In an emergency, contact the relevant emergency services directly.
              Police station listings may be incomplete.
            </Text>
          </View>

          {/* ML Prediction Results */}
          <View style={styles.mlCard}>
            <View style={styles.mlHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mlTitle}>Your safety overview</Text>
                <Text style={styles.mlSubtitle}>
                  Based on location and safety data
                </Text>
              </View>

              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeText}>ML</Text>
              </View>
            </View>

            {predictionLoading && !mlPrediction ? (
              <View style={styles.predictionLoading}>
                <ActivityIndicator size="large" color="#06394A" />
                <Text style={styles.loadingText}>
                  Checking your location...
                </Text>
              </View>
            ) : predictionError && !mlPrediction ? (
              <View style={styles.predictionError}>
                <Text style={styles.predictionErrorText}>
                  Could not load your safety overview.
                </Text>
                <Text style={styles.predictionErrorDetail}>
                  {predictionError}
                </Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={identifyLocation}
                >
                  <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            ) : mlPrediction ? (
              <>
                <View style={styles.predictedLocation}>
                  <Text style={styles.predictedLocationLabel}>
                    NEAREST REFERENCE LOCATION
                  </Text>
                  <Text style={styles.predictedLocationName}>
                    {mlPrediction.location}
                  </Text>
                  <Text style={styles.predictedDistance}>
                    {mlPrediction.distance_from_dataset_location_km.toFixed(2)}{" "}
                    km from your GPS position
                  </Text>
                </View>

                {/* Overall AI Safety Risk */}
                <View style={styles.overallRiskContainer}>
                  <Text style={styles.overallRiskLabel}>
                    OVERALL RISK
                  </Text>
                  <View style={styles.overallRiskRow}>
                    <Text
                      style={[
                        styles.overallRiskValue,
                        {
                          color: getRiskColor(mlPrediction.overall_risk_level),
                        },
                      ]}
                    >
                      {mlPrediction.overall_risk_level.toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.overallRiskBadge,
                        {
                          backgroundColor: getRiskColor(
                            mlPrediction.overall_risk_level,
                          ),
                        },
                      ]}
                    >
                      <Text style={styles.overallRiskBadgeText}>
                        {mlPrediction.overall_risk_level.toUpperCase()} RISK
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.overallRiskDescription}>
                    Combined assessment based on the seven predicted threat
                    levels.
                  </Text>
                </View>

                <View style={styles.scoreContainer}>
                  <Text style={styles.scoreLabel}>RISK SCORE</Text>
                  <Text style={styles.scoreValue}>
                    {mlPrediction.weighted_score.toFixed(2)}
                    <Text style={styles.scoreMaximum}> / 3.00</Text>
                  </Text>

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.max(
                            0,
                            Math.min(100, mlPrediction.overall_risk_percentage),
                          )}%`,
                          backgroundColor: getRiskColor(
                            mlPrediction.overall_risk_level,
                          ),
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.scoreFooter}>
                    <Text style={styles.scorePercentage}>
                      {mlPrediction.overall_risk_percentage.toFixed(1)}%
                    </Text>
                    <Text style={styles.scoreCaption}>
                      Risk index
                    </Text>
                  </View>
                </View>

                <View style={styles.mlDivider} />

                <Text style={styles.mlThreatHeading}>
                  Safety risks
                </Text>

                {predictedThreats.map((threat) => (
                  <View style={styles.threatRow} key={threat.label}>
                    <Text style={styles.threatLabel}>{threat.label}</Text>
                    <View
                      style={[
                        styles.threatBadge,
                        { backgroundColor: getRiskColor(threat.risk) },
                      ]}
                    >
                      <Text style={styles.threatBadgeText}>{threat.risk}</Text>
                    </View>
                  </View>
                ))}

                <View style={styles.datasetMatchInfo}>
                  <Text style={styles.datasetMatchText}>
                    Reference time:{" "}
                    {String(mlPrediction.matched_dataset_hour).padStart(2, "0")}
                    :00
                  </Text>
                  <Text style={styles.datasetMatchText}>
                    Assessment time:{" "}
                    {String(mlPrediction.hour).padStart(2, "0")}:00
                  </Text>
                </View>

                {predictionError && (
                  <Text style={styles.stalePredictionText}>
                    Latest refresh failed. Showing the previous successful
                    prediction.
                  </Text>
                )}

                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={identifyLocation}
                  disabled={predictionLoading}
                >
                  <Text style={styles.retryButtonText}>
                    {predictionLoading
                      ? "Updating..."
                      : "Update safety overview"}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.loadingText}>
                Waiting for your current location.
              </Text>
            )}
          </View>

          {/* Automatic Static Dataset Safety Alert */}
          {proximityAlert && (
            <View style={styles.alertCard}>
              <Text style={styles.alertTitle}>Nearby high-risk area</Text>

              <Text style={styles.alertLocation}>{proximityAlert.name}</Text>

              <Text style={styles.alertDescription}>
                You are within {ALERT_RADIUS_KM} km of a location classified as
                High risk in the safety dataset. Review the threats and
                recommendations below.
              </Text>

              {alertThreats.length > 0 ? (
                <View style={styles.recommendationsContainer}>
                  <Text style={styles.recommendationsHeading}>
                    Risks and recommendations
                  </Text>

                  {alertThreats.map((item) => (
                    <View style={styles.recommendationItem} key={item.threat}>
                      <View style={styles.recommendationTop}>
                        <Text style={styles.recommendationThreat}>
                          {item.threat}
                        </Text>

                        <View style={styles.highRiskBadge}>
                          <Text style={styles.highRiskBadgeText}>HIGH</Text>
                        </View>
                      </View>

                      <Text style={styles.recommendationText}>
                        {item.recommendation}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.alertDescription}>
                  No individual high-risk threat was identified in the available
                  threat categories.
                </Text>
              )}

              <TouchableOpacity
                style={styles.alertButton}
                onPress={() => router.push("/map")}
              >
                <Text style={styles.alertButtonText}>Open safety map</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Nearby Static Safety Overview */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Nearby recorded location</Text>
          </View>

          {loading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color="#06394A" />
              <Text style={styles.loadingText}>
                Finding your location...
              </Text>
            </View>
          ) : nearestLocation ? (
            <View style={styles.nearestCard}>
              <View style={styles.nearestTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nearestLabel}>
                    NEAREST RECORDED LOCATION
                  </Text>

                  <Text style={styles.nearestName}>{nearestLocation.name}</Text>

                  <Text style={styles.distanceText}>
                    Approximately {distance?.toFixed(1)} km away
                  </Text>
                </View>

                <View
                  style={[
                    styles.riskBadge,
                    {
                      backgroundColor: getRiskColor(nearestLocation.overall),
                    },
                  ]}
                >
                  <Text style={styles.riskBadgeText}>
                    {nearestLocation.overall}
                  </Text>
                  <Text style={styles.riskSmallText}>RISK</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.threatHeading}>
                Recorded risk levels
              </Text>

              {mainThreats.map((threat) => (
                <View style={styles.threatRow} key={threat.label}>
                  <Text style={styles.threatLabel}>{threat.label}</Text>
                  <View
                    style={[
                      styles.threatBadge,
                      { backgroundColor: getRiskColor(threat.risk) },
                    ]}
                  >
                    <Text style={styles.threatBadgeText}>{threat.risk}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.loadingCard}>
              <Text style={styles.loadingText}>
                Location information is not available.
              </Text>
            </View>
          )}

          {/* Safety Map Navigation */}
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => router.push("/map")}
          >
            <Text style={styles.mapButtonText}>Open safety map →</Text>
          </TouchableOpacity>

          {/* Location Monitoring Status */}
          <View style={styles.monitoringCard}>
            <View
              style={[
                styles.monitoringDot,
                {
                  backgroundColor: monitoring ? "#16A34A" : "#F59E0B",
                },
              ]}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.monitoringTitle}>
                {monitoring
                  ? "Location monitoring is on"
                  : "Location monitoring is off"}
              </Text>

              <Text style={styles.monitoringDescription}>
                {monitoring
                  ? "Your location is checked while this screen is open."
                  : "Allow location access to turn on monitoring."}
              </Text>
            </View>
          </View>

          {/* About these results */}
          <View style={styles.noteCard}>
            <Text style={styles.noteTitle}>About these results</Text>

            <Text style={styles.noteText}>
              AI predictions are generated from the trained Random Forest model
              using the nearest location and matching historical dataset
              features. The weighted risk index combines the seven predicted
              threat levels. It is not a probability of an incident or a
              guarantee of real-time safety conditions. Crowd density and police
              proximity are historical dataset inputs, not live measurements.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F8FA",
  },

  container: {
    flex: 1,
    backgroundColor: "#F5F8FA",
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  greeting: {
    color: "#64748B",
    fontSize: 14,
  },

  title: {
    color: "#06394A",
    fontSize: 27,
    fontWeight: "800",
    marginTop: 3,
    letterSpacing: -0.5,
  },

  logo: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: "#06394A",
    alignItems: "center",
    justifyContent: "center",
  },

  logoText: {
    color: "#FFB900",
    fontSize: 18,
    fontWeight: "bold",
  },

  locationCard: {
    backgroundColor: "#06394A",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    elevation: 3,
    shadowColor: "#06394A",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },

  cardLabel: {
    color: "#B9D0D8",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  locationText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 10,
  },

  coordinates: {
    color: "#B9D0D8",
    fontSize: 11,
    marginTop: 6,
  },

  locationHint: {
    color: "#B9D0D8",
    fontSize: 12,
    marginTop: 7,
  },

  refreshButton: {
    alignSelf: "flex-start",
    backgroundColor: "#14566A",
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    marginTop: 15,
    minWidth: 135,
    alignItems: "center",
  },

  refreshText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },

  sectionHeader: {
    marginBottom: 13,
  },

  sectionTitle: {
    color: "#06394A",
    fontSize: 18,
    fontWeight: "bold",
  },

  loadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 30,
    alignItems: "center",
    marginBottom: 15,
  },

  loadingText: {
    color: "#64748B",
    marginTop: 12,
    fontSize: 13,
    textAlign: "center",
  },

  nearestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E5EDF0",
  },

  nearestTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  nearestLabel: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.6,
  },

  nearestName: {
    color: "#06394A",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 7,
  },

  distanceText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 5,
  },

  riskBadge: {
    width: 68,
    height: 68,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  riskBadgeText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },

  riskSmallText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 2,
  },

  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 17,
  },

  threatHeading: {
    color: "#06394A",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 8,
  },

  threatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  threatLabel: {
    color: "#334155",
    fontSize: 13,
  },

  threatBadge: {
    minWidth: 68,
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },

  threatBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },

  mapButton: {
    backgroundColor: "#FFB900",
    borderRadius: 11,
    padding: 16,
    alignItems: "center",
    marginTop: 18,
  },

  mapButtonText: {
    color: "#06394A",
    fontSize: 14,
    fontWeight: "bold",
  },

  alertCard: {
    backgroundColor: "#FEF2F2",
    borderColor: "#DC2626",
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },

  alertTitle: {
    color: "#B91C1C",
    fontSize: 16,
    fontWeight: "bold",
  },

  alertLocation: {
    color: "#7F1D1D",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 9,
  },

  alertDescription: {
    color: "#7F1D1D",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },

  recommendationsContainer: {
    marginTop: 15,
  },

  recommendationsHeading: {
    color: "#7F1D1D",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
  },

  recommendationItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: 9,
    padding: 12,
    marginBottom: 9,
  },

  recommendationTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  recommendationThreat: {
    color: "#7F1D1D",
    fontSize: 13,
    fontWeight: "bold",
    flex: 1,
  },

  highRiskBadge: {
    backgroundColor: "#DC2626",
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  highRiskBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "bold",
  },

  recommendationText: {
    color: "#52616B",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },

  alertButton: {
    backgroundColor: "#DC2626",
    padding: 11,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },

  alertButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 12,
  },

  monitoringCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 15,
    marginTop: 17,
  },

  monitoringDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginRight: 11,
  },

  monitoringTitle: {
    color: "#06394A",
    fontWeight: "bold",
    fontSize: 13,
  },

  monitoringDescription: {
    color: "#64748B",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },

  emergencyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#FDE2E2",
    elevation: 2,
    shadowColor: "#06394A",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },

  emergencyHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  emergencyIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#DC2626",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  emergencyIconText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },

  emergencyTitle: {
    color: "#06394A",
    fontSize: 17,
    fontWeight: "bold",
  },

  emergencySubtitle: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 4,
  },

  callPoliceButton: {
    backgroundColor: "#DC2626",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },

  callPoliceButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },

  shareLocationButton: {
    backgroundColor: "#06394A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },

  shareLocationButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  findPoliceButton: {
    backgroundColor: "#FFB900",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },

  findPoliceButtonText: {
    color: "#06394A",
    fontSize: 13,
    fontWeight: "bold",
  },

  nearestPoliceCard: {
    backgroundColor: "#F5F3FF",
    borderRadius: 10,
    padding: 14,
    marginTop: 15,
  },

  nearestPoliceLabel: {
    color: "#7C3AED",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },

  nearestPoliceName: {
    color: "#06394A",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
  },

  nearestPoliceAddress: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 5,
  },

  nearestPoliceDistance: {
    color: "#7C3AED",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 7,
  },

  directionsButton: {
    backgroundColor: "#7C3AED",
    padding: 11,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },

  directionsButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 12,
  },

  emergencyNote: {
    color: "#94A3B8",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
  },

  noteCard: {
    backgroundColor: "#E8F0F3",
    borderRadius: 12,
    padding: 15,
    marginTop: 17,
  },

  noteTitle: {
    color: "#06394A",
    fontSize: 13,
    fontWeight: "bold",
  },

  noteText: {
    color: "#526875",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },

  manualSearchCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5EDF0",
    elevation: 2,
    shadowColor: "#06394A",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  manualSearchTitle: { color: "#06394A", fontSize: 17, fontWeight: "bold" },
  manualSearchSubtitle: {
    color: "#64748B",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
    marginBottom: 13,
  },
  citySearchInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 11,
    backgroundColor: "#FFFFFF",
  },
  citySearchIcon: { color: "#64748B", fontSize: 22, marginRight: 7 },
  citySearchInput: {
    flex: 1,
    color: "#06394A",
    fontSize: 13,
    paddingVertical: 12,
  },
  clearSearchText: { color: "#64748B", fontSize: 16, padding: 5 },
  citySuggestions: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 9,
    marginTop: 6,
    overflow: "hidden",
  },
  citySuggestionRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2F6",
  },
  citySuggestionName: { color: "#06394A", fontSize: 13, fontWeight: "bold" },
  citySuggestionDistrict: { color: "#64748B", fontSize: 10, marginTop: 2 },
  noCityResults: { color: "#64748B", fontSize: 11, marginTop: 9 },
  selectedCityText: { color: "#475569", fontSize: 10, marginTop: 9 },
  assessCityButton: {
    backgroundColor: "#06394A",
    borderRadius: 9,
    padding: 13,
    alignItems: "center",
    marginTop: 12,
  },
  assessCityButtonDisabled: { opacity: 0.45 },
  assessCityButtonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 12 },
  manualErrorText: { color: "#B91C1C", fontSize: 11, marginTop: 10 },
  manualResultBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 11,
    padding: 13,
    marginTop: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  manualResultHeading: {
    color: "#64748B",
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 0.8,
  },
  manualResultSelected: {
    color: "#06394A",
    fontSize: 13,
    fontWeight: "bold",
    marginTop: 7,
  },
  manualResultMatched: { color: "#475569", fontSize: 11, marginTop: 4 },
  manualResultDistance: { color: "#64748B", fontSize: 10, marginTop: 3 },
  manualRiskRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
    marginBottom: 13,
  },
  manualRiskCaption: {
    color: "#64748B",
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 0.4,
  },
  manualRiskValue: { fontSize: 22, fontWeight: "bold", marginTop: 3 },
  manualIndexBox: { alignItems: "flex-end" },
  manualIndexValue: {
    color: "#06394A",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 4,
  },
  manualThreatHeading: {
    color: "#06394A",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 7,
  },
  manualDisclaimer: {
    color: "#64748B",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 11,
  },

  // AI prediction card styles
  mlCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E5EDF0",
    elevation: 2,
    shadowColor: "#06394A",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },

  mlHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },

  mlTitle: {
    color: "#06394A",
    fontSize: 18,
    fontWeight: "bold",
  },

  mlSubtitle: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 4,
  },

  aiBadge: {
    backgroundColor: "#06394A",
    width: 39,
    height: 39,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  aiBadgeText: {
    color: "#FFB900",
    fontWeight: "bold",
    fontSize: 15,
  },

  predictionLoading: {
    alignItems: "center",
    paddingVertical: 25,
  },

  predictionError: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 13,
  },

  predictionErrorText: {
    color: "#B91C1C",
    fontWeight: "bold",
    fontSize: 13,
  },

  predictionErrorDetail: {
    color: "#7F1D1D",
    fontSize: 11,
    marginTop: 6,
  },

  predictedLocation: {
    backgroundColor: "#F1F6F8",
    borderRadius: 10,
    padding: 13,
    marginBottom: 15,
  },

  predictedLocationLabel: {
    color: "#64748B",
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 0.7,
  },

  predictedLocationName: {
    color: "#06394A",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 6,
  },

  predictedDistance: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 4,
  },

  // NEW: Overall AI risk category styles
  overallRiskContainer: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 15,
    marginBottom: 13,
  },

  overallRiskLabel: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.7,
  },

  overallRiskRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },

  overallRiskValue: {
    fontSize: 27,
    fontWeight: "bold",
  },

  overallRiskBadge: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
  },

  overallRiskBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },

  overallRiskDescription: {
    color: "#64748B",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 7,
  },

  scoreContainer: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 14,
  },

  scoreLabel: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.6,
  },

  scoreValue: {
    color: "#06394A",
    fontSize: 29,
    fontWeight: "bold",
    marginTop: 7,
  },

  scoreMaximum: {
    color: "#94A3B8",
    fontSize: 15,
    fontWeight: "normal",
  },

  progressTrack: {
    height: 9,
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 12,
  },

  progressFill: {
    height: 9,
    borderRadius: 10,
  },

  scoreFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },

  scorePercentage: {
    color: "#06394A",
    fontSize: 14,
    fontWeight: "bold",
  },

  scoreCaption: {
    color: "#64748B",
    fontSize: 10,
  },

  mlDivider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 16,
  },

  mlThreatHeading: {
    color: "#06394A",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 5,
  },

  datasetMatchInfo: {
    backgroundColor: "#F1F6F8",
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
  },

  datasetMatchText: {
    color: "#64748B",
    fontSize: 10,
    marginVertical: 2,
  },

  stalePredictionText: {
    color: "#B45309",
    fontSize: 11,
    marginTop: 10,
  },

  retryButton: {
    backgroundColor: "#06394A",
    borderRadius: 9,
    padding: 12,
    alignItems: "center",
    marginTop: 14,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 12,
  },
});
