import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import sriLankaCities from "../data/sriLankaCities";

const NAVY = "#06394A";
const YELLOW = "#FFB900";
const BG = "#F0F4F8";

const STORAGE_KEY = "tourist_incident_reports";

// Replace this with your personal laptop IPv4 address from `ipconfig`.
// Example: http://192.168.1.10:8000
const API_URL = "http://192.168.8.101:8000";

const incidentTypes = [
  "Harassment",
  "Pickpocketing",
  "Scam",
  "Bag Snatching",
  "Theft",
  "Extortion",
  "Money Theft",
  "Other",
];

export default function ReportScreen() {
  const [selectedType, setSelectedType] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);

  const filteredCities = sriLankaCities
    .filter((city) => {
      const search = location.trim().toLowerCase();

      return (
        search.length >= 2 &&
        (city.name.toLowerCase().includes(search) ||
          city.district.toLowerCase().includes(search))
      );
    })
    .slice(0, 7);

  // Select a city and automatically assign its coordinates
  const selectCity = (city: (typeof sriLankaCities)[number]) => {
    setLocation(city.name);
    setLatitude(city.latitude);
    setLongitude(city.longitude);
    setShowCitySuggestions(false);
  };

  // Detect current GPS location
  const getCurrentLocation = async () => {
    try {
      setLoadingLocation(true);
      setShowCitySuggestions(false);

      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please allow location access to detect your current location.",
        );
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude: lat, longitude: lon } = currentPosition.coords;

      setLatitude(lat);
      setLongitude(lon);

      const addresses = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lon,
      });

      if (addresses.length > 0) {
        const place = addresses[0];

        const readableLocation = [
          place.name,
          place.street,
          place.city,
          place.region,
          place.country,
        ]
          .filter(Boolean)
          .filter((value, index, array) => array.indexOf(value) === index)
          .join(", ");

        setLocation(readableLocation || `${lat}, ${lon}`);
      } else {
        setLocation(`${lat}, ${lon}`);
      }

      Alert.alert("Location Detected", "Your current location has been added.");
    } catch (error) {
      Alert.alert(
        "Location Error",
        "Unable to detect your location. Please try again.",
      );
    } finally {
      setLoadingLocation(false);
    }
  };

  // Submit to FastAPI and keep a local backup for the Saved Reports screen.
  const submitReport = async () => {
    if (!selectedType || !location.trim() || !description.trim()) {
      Alert.alert(
        "Missing Information",
        "Please complete all required fields.",
      );
      return;
    }

    if (description.trim().length < 5) {
      Alert.alert(
        "Description Too Short",
        "Please enter at least 5 characters.",
      );
      return;
    }

    try {
      setSubmitting(true);

      const reportId = `INC-${Date.now()}`;
      let serverSaved = false;
      let serverId: string | undefined;
      let pendingReason = "";

      // The API requires real coordinates. A manually typed location without
      // selected city/GPS coordinates is kept locally until coordinates exist.
      if (latitude !== null && longitude !== null) {
        try {
          const response = await fetch(`${API_URL}/incidents`, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              incident_type: selectedType.toLowerCase(),
              description: description.trim(),
              latitude,
              longitude,
              location_name: location.trim(),
              reported_by: "Tourist",
            }),
          });

          if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`API returned ${response.status}: ${errorBody}`);
          }

          const result = await response.json();
          serverSaved = result?.success === true;
          serverId = result?.incident?._id;
          if (!serverSaved) {
            throw new Error(
              "The server did not confirm the incident submission.",
            );
          }
        } catch (apiError) {
          pendingReason =
            "The server could not be reached. The report is saved on this device and has not yet been uploaded.";
        }
      } else {
        pendingReason =
          "Location coordinates are missing. The report is saved on this device and has not yet been uploaded.";
      }

      const existingData = await AsyncStorage.getItem(STORAGE_KEY);
      let reports: any[] = [];
      if (existingData) {
        try {
          const parsed = JSON.parse(existingData);
          reports = Array.isArray(parsed) ? parsed : [];
        } catch {
          reports = [];
        }
      }

      const newReport = {
        id: reportId,
        serverId,
        incidentType: selectedType,
        location: location.trim(),
        latitude,
        longitude,
        description: description.trim(),
        dateTime: new Date().toISOString(),
        status: serverSaved ? "Submitted" : "Pending Sync",
      };

      reports.push(newReport);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reports));

      Alert.alert(
        serverSaved ? "Report Submitted Successfully" : "Saved on This Device",
        serverSaved
          ? "Your incident report has been submitted to the safety system and saved on this device. Thank you for helping improve tourist safety in Sri Lanka!"
          : pendingReason,
        [
          {
            text: "OK",
            onPress: () => {
              setSelectedType("");
              setLocation("");
              setDescription("");
              setLatitude(null);
              setLongitude(null);
              setShowCitySuggestions(false);
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        "Submission Failed",
        "The report could not be saved on this device. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Report an Incident</Text>

      <Text style={styles.subtitle}>
        Help protect other travellers by reporting safety incidents.
      </Text>

      <View style={styles.card}>
        {/* Incident Type */}
        <Text style={styles.label}>Incident Type *</Text>

        <View style={styles.typeContainer}>
          {incidentTypes.map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.typeButton,
                selectedType === type && styles.selectedType,
              ]}
              onPress={() => setSelectedType(type)}
            >
              <Text
                style={[
                  styles.typeText,
                  selectedType === type && styles.selectedTypeText,
                ]}
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Location */}
        <Text style={styles.label}>Incident Location *</Text>

        <Text style={styles.helper}>
          Search and select a Sri Lankan city, enter a location manually, or use
          your current GPS location.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Search city (e.g. Kandy, Colombo)"
          placeholderTextColor="#94A3B8"
          value={location}
          onFocus={() => setShowCitySuggestions(true)}
          onChangeText={(value) => {
            setLocation(value);
            setLatitude(null);
            setLongitude(null);
            setShowCitySuggestions(true);
          }}
        />

        {/* City Suggestions */}
        {showCitySuggestions && location.trim().length >= 2 && (
          <View style={styles.suggestionsContainer}>
            {filteredCities.length > 0 ? (
              filteredCities.map((city) => (
                <TouchableOpacity
                  key={city.name}
                  style={styles.suggestionItem}
                  onPress={() => selectCity(city)}
                >
                  <View>
                    <Text style={styles.cityName}>{city.name}</Text>
                    <Text style={styles.districtName}>
                      {city.district} District
                    </Text>
                  </View>

                  <Text style={styles.selectText}>Select</Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.noResults}>
                No matching city found. You can enter the location manually.
              </Text>
            )}
          </View>
        )}

        {latitude !== null && longitude !== null && (
          <View style={styles.coordinateInfo}>
            <Text style={styles.coordinateText}>
              ✓ Location coordinates added
            </Text>
            <Text style={styles.coordinateDetails}>
              {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.locationButton}
          onPress={getCurrentLocation}
          disabled={loadingLocation}
        >
          {loadingLocation ? (
            <ActivityIndicator color={NAVY} />
          ) : (
            <Text style={styles.locationButtonText}>
              ◎ Use My Current Location
            </Text>
          )}
        </TouchableOpacity>

        {/* Description */}
        <Text style={styles.label}>Incident Description *</Text>

        <TextInput
          style={styles.descriptionInput}
          placeholder="Describe what happened..."
          placeholderTextColor="#94A3B8"
          multiline
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.requiredNote}>* Required fields</Text>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.disabledButton]}
          onPress={submitReport}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={NAVY} />
          ) : (
            <Text style={styles.submitText}>Submit Incident Report</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>
        Your report helps improve tourist safety in Sri Lanka.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    color: NAVY,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 8,
    marginBottom: 22,
    lineHeight: 21,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 18,
    elevation: 3,
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    color: NAVY,
    marginTop: 18,
    marginBottom: 10,
  },
  helper: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 10,
    lineHeight: 18,
  },
  typeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  typeButton: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  selectedType: {
    backgroundColor: NAVY,
    borderColor: NAVY,
  },
  typeText: {
    color: NAVY,
    fontSize: 13,
  },
  selectedTypeText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 11,
    padding: 14,
    fontSize: 14,
    color: NAVY,
  },
  suggestionsContainer: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 11,
    marginTop: 5,
    overflow: "hidden",
  },
  suggestionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  cityName: {
    color: NAVY,
    fontSize: 14,
    fontWeight: "600",
  },
  districtName: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 3,
  },
  selectText: {
    color: "#16804A",
    fontSize: 12,
    fontWeight: "700",
  },
  noResults: {
    color: "#64748B",
    fontSize: 12,
    padding: 13,
    lineHeight: 18,
  },
  coordinateInfo: {
    backgroundColor: "#ECFDF5",
    padding: 10,
    borderRadius: 9,
    marginTop: 10,
  },
  coordinateText: {
    color: "#16804A",
    fontSize: 12,
    fontWeight: "700",
  },
  coordinateDetails: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 4,
  },
  locationButton: {
    backgroundColor: "#FFF7DF",
    padding: 13,
    borderRadius: 10,
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  locationButtonText: {
    color: NAVY,
    fontWeight: "600",
    fontSize: 14,
  },
  descriptionInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 11,
    padding: 14,
    minHeight: 120,
    fontSize: 14,
    color: NAVY,
  },
  requiredNote: {
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 12,
  },
  submitButton: {
    backgroundColor: YELLOW,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 18,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: NAVY,
    fontSize: 15,
    fontWeight: "bold",
  },
  footer: {
    textAlign: "center",
    color: "#64748B",
    fontSize: 12,
    marginTop: 18,
  },
});
