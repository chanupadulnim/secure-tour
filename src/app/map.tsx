import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";
import safetyLocationsData from "../data/safetyLocations.json";
import {
  getNearbyPoliceStations,
  PoliceStation,
} from "../services/policeStations";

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

type IncidentReport = {
  id: string;
  incidentType: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  dateTime: string;
  status: string;
};

const safetyLocations = safetyLocationsData as SafetyLocation[];

const initialRegion: Region = {
  latitude: 7.8731,
  longitude: 80.7718,
  latitudeDelta: 3.5,
  longitudeDelta: 3.5,
};

const getRiskColor = (risk: string) => {
  const value = risk.toLowerCase();

  if (value === "high" || value === "hight") return "#DC2626";
  if (value === "medium") return "#F59E0B";
  return "#16A34A";
};

const threatLabels = [
  { key: "harassment", label: "Harassment" },
  { key: "pickpocket", label: "Pickpocketing" },
  { key: "scam", label: "Scams" },
  { key: "bag_snatching", label: "Bag Snatching" },
  { key: "theft", label: "Theft" },
  { key: "extortion", label: "Extortion" },
  { key: "money_theft", label: "Money Theft" },
] as const;

const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) => {
  const earthRadius = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);

  const [selectedLocation, setSelectedLocation] =
    useState<SafetyLocation | null>(null);

  const [selectedIncident, setSelectedIncident] =
    useState<IncidentReport | null>(null);

  const [selectedPoliceStation, setSelectedPoliceStation] =
    useState<PoliceStation | null>(null);

  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>([]);

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [loadingPolice, setLoadingPolice] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);

  const [currentCoordinates, setCurrentCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  // Load submitted incident reports whenever the Map screen is opened
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadIncidents = async () => {
        try {
          const storedReports = await AsyncStorage.getItem(
            "tourist_incident_reports",
          );

          if (storedReports && active) {
            const parsedReports: IncidentReport[] = JSON.parse(storedReports);

            setIncidents(
              parsedReports.filter(
                (report) =>
                  typeof report.latitude === "number" &&
                  typeof report.longitude === "number" &&
                  Number.isFinite(report.latitude) &&
                  Number.isFinite(report.longitude),
              ),
            );
          } else if (active) {
            setIncidents([]);
          }
        } catch {
          Alert.alert(
            "Loading Error",
            "Unable to load saved incident reports.",
          );
        }
      };

      loadIncidents();

      return () => {
        active = false;
      };
    }, []),
  );

  // Find nearby police stations using current GPS coordinates
  const findNearbyPoliceStations = async (
    latitude: number,
    longitude: number,
  ) => {
    try {
      setLoadingPolice(true);
      setPoliceStations([]);
      setSelectedPoliceStation(null);

      const results = await getNearbyPoliceStations(latitude, longitude, 10000);

      const sortedStations = results
        .map((station) => ({
          ...station,
          distance: calculateDistance(
            latitude,
            longitude,
            station.latitude,
            station.longitude,
          ),
        }))
        .sort((a, b) => a.distance - b.distance);

      setPoliceStations(sortedStations);

      if (sortedStations.length === 0) {
        Alert.alert(
          "No Stations Found",
          "No police stations were found within 10 km. OpenStreetMap coverage may be incomplete.",
        );
      }
    } catch {
      Alert.alert(
        "Police Station Search",
        "Unable to retrieve nearby police stations. Please check your internet connection and try again.",
      );
    } finally {
      setLoadingPolice(false);
    }
  };

  // Get current location and search for police stations
  const goToMyLocation = async () => {
    try {
      setLoadingLocation(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Location Permission",
          "Please allow location access to view your current position and find nearby police stations.",
        );
        return;
      }

      setHasLocationPermission(true);

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = currentLocation.coords.latitude;
      const longitude = currentLocation.coords.longitude;

      setCurrentCoordinates({ latitude, longitude });

      mapRef.current?.animateToRegion(
        {
          latitude,
          longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
        1000,
      );

      await findNearbyPoliceStations(latitude, longitude);
    } catch {
      Alert.alert(
        "Location Error",
        "Unable to identify your current location.",
      );
    } finally {
      setLoadingLocation(false);
    }
  };

  const renderThreat = (label: string, risk: string) => (
    <View style={styles.threatRow} key={label}>
      <Text style={styles.threatLabel}>{label}</Text>
      <View style={[styles.riskBadge, { backgroundColor: getRiskColor(risk) }]}>
        <Text style={styles.riskBadgeText}>{risk}</Text>
      </View>
    </View>
  );

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleString();
  };

  const clearSelection = () => {
    setSelectedLocation(null);
    setSelectedIncident(null);
    setSelectedPoliceStation(null);
  };

  const openDirections = async (station: PoliceStation) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}&travelmode=driving`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open Google Maps.");
    }
  };

  const getStationDistance = (station: PoliceStation) => {
    if (!currentCoordinates) return null;

    return calculateDistance(
      currentCoordinates.latitude,
      currentCoordinates.longitude,
      station.latitude,
      station.longitude,
    );
  };

  return (
    <>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F5F8FA"
        translucent={false}
      />

      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.container}>
          {/* Page Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Safety Map</Text>

            <Text style={styles.subtitle}>
              Explore safety locations, reported incidents and nearby police
              stations
            </Text>
          </View>

          {/* Map Legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#16A34A" }]}
              />
              <Text style={styles.legendText}>Low</Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#F59E0B" }]}
              />
              <Text style={styles.legendText}>Medium</Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#DC2626" }]}
              />
              <Text style={styles.legendText}>High</Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#2563EB" }]}
              />
              <Text style={styles.legendText}>Incident</Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#7C3AED" }]}
              />
              <Text style={styles.legendText}>Police</Text>
            </View>
          </View>

          {/* Map */}
          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={initialRegion}
              showsUserLocation={hasLocationPermission}
              showsMyLocationButton={false}
              onPress={clearSelection}
            >
              {/* Dataset safety location markers */}
              {safetyLocations.map((location, index) => (
                <Marker
                  key={`safety-${index}`}
                  coordinate={{
                    latitude: location.latitude,
                    longitude: location.longitude,
                  }}
                  title={location.name}
                  description={`Overall risk: ${location.overall}`}
                  pinColor={getRiskColor(location.overall)}
                  onPress={(event) => {
                    event.stopPropagation();
                    setSelectedLocation(location);
                    setSelectedIncident(null);
                    setSelectedPoliceStation(null);
                  }}
                />
              ))}

              {/* Submitted incident markers */}
              {incidents.map((incident) => (
                <Marker
                  key={incident.id}
                  coordinate={{
                    latitude: incident.latitude as number,
                    longitude: incident.longitude as number,
                  }}
                  title={`Incident: ${incident.incidentType}`}
                  description={incident.location}
                  pinColor="#2563EB"
                  onPress={(event) => {
                    event.stopPropagation();
                    setSelectedIncident(incident);
                    setSelectedLocation(null);
                    setSelectedPoliceStation(null);
                  }}
                />
              ))}

              {/* Nearby police station markers */}
              {policeStations.map((station) => (
                <Marker
                  key={station.id}
                  coordinate={{
                    latitude: station.latitude,
                    longitude: station.longitude,
                  }}
                  title={station.name}
                  description={station.address}
                  pinColor="#7C3AED"
                  onPress={(event) => {
                    event.stopPropagation();
                    setSelectedPoliceStation(station);
                    setSelectedLocation(null);
                    setSelectedIncident(null);
                  }}
                />
              ))}
            </MapView>

            <TouchableOpacity
              style={styles.myLocationButton}
              onPress={goToMyLocation}
              disabled={loadingLocation || loadingPolice}
            >
              {loadingLocation ? (
                <ActivityIndicator color="#06394A" />
              ) : (
                <Text style={styles.myLocationText}>◎ Find Nearby Police</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Marker Details */}
          <ScrollView
            style={styles.detailsScroll}
            contentContainerStyle={styles.detailsContent}
            showsVerticalScrollIndicator={false}
          >
            {selectedPoliceStation ? (
              <View style={styles.detailsCard}>
                <Text style={styles.policeLabel}>NEARBY POLICE STATION</Text>

                <Text style={styles.cardTitle}>
                  {selectedPoliceStation.name}
                </Text>

                <Text style={styles.detailLabel}>Address</Text>
                <Text style={styles.detailValue}>
                  {selectedPoliceStation.address}
                </Text>

                {getStationDistance(selectedPoliceStation) !== null && (
                  <>
                    <Text style={styles.detailLabel}>
                      Distance from your location
                    </Text>

                    <Text style={styles.detailValue}>
                      {getStationDistance(selectedPoliceStation)!.toFixed(2)} km
                    </Text>
                  </>
                )}

                <TouchableOpacity
                  style={styles.directionsButton}
                  onPress={() => openDirections(selectedPoliceStation)}
                >
                  <Text style={styles.directionsButtonText}>
                    Get Directions
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={clearSelection}
                >
                  <Text style={styles.closeButtonText}>Close Details</Text>
                </TouchableOpacity>
              </View>
            ) : selectedIncident ? (
              <View style={styles.detailsCard}>
                <View style={styles.incidentHeading}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.incidentLabel}>REPORTED INCIDENT</Text>

                    <Text style={styles.cardTitle}>
                      {selectedIncident.incidentType}
                    </Text>
                  </View>

                  <View style={styles.incidentBadge}>
                    <Text style={styles.incidentBadgeText}>INCIDENT</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <Text style={styles.detailLabel}>Report ID</Text>
                <Text style={styles.detailValue}>{selectedIncident.id}</Text>

                <Text style={styles.detailLabel}>Location</Text>
                <Text style={styles.detailValue}>
                  {selectedIncident.location}
                </Text>

                <Text style={styles.detailLabel}>Description</Text>
                <Text style={styles.detailValue}>
                  {selectedIncident.description || "No description provided"}
                </Text>

                <Text style={styles.detailLabel}>Date and Time</Text>
                <Text style={styles.detailValue}>
                  {formatDate(selectedIncident.dateTime)}
                </Text>

                <Text style={styles.detailLabel}>Submission Status</Text>
                <Text style={styles.detailValue}>
                  {selectedIncident.status}
                </Text>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={clearSelection}
                >
                  <Text style={styles.closeButtonText}>Close Details</Text>
                </TouchableOpacity>
              </View>
            ) : selectedLocation ? (
              <View style={styles.detailsCard}>
                <View style={styles.locationHeading}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {selectedLocation.name}
                    </Text>

                    <Text style={styles.cardSubtitle}>
                      Dataset safety information
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.overallBadge,
                      {
                        backgroundColor: getRiskColor(selectedLocation.overall),
                      },
                    ]}
                  >
                    <Text style={styles.overallBadgeText}>
                      {selectedLocation.overall}
                    </Text>
                  </View>
                </View>

                <Text style={styles.sectionTitle}>Threat Risk Levels</Text>

                {threatLabels.map((threat) =>
                  renderThreat(threat.label, selectedLocation[threat.key]),
                )}

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={clearSelection}
                >
                  <Text style={styles.closeButtonText}>Close Details</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.instructionCard}>
                <Text style={styles.instructionTitle}>
                  Explore the Safety Map
                </Text>

                <Text style={styles.instructionText}>
                  Tap a coloured marker to view safety information, a blue
                  marker to view an incident report, or a purple marker to view
                  a nearby police station.
                </Text>

                <View style={styles.countRow}>
                  <Text style={styles.countText}>
                    Safety locations: {safetyLocations.length}
                  </Text>

                  <Text style={styles.countText}>
                    Mapped incidents: {incidents.length}
                  </Text>
                </View>

                {loadingPolice && (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color="#7C3AED" />
                    <Text style={styles.loadingText}>
                      Searching for nearby police stations...
                    </Text>
                  </View>
                )}

                {policeStations.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>
                      Nearby Police Stations ({policeStations.length})
                    </Text>

                    {policeStations.slice(0, 5).map((station) => {
                      const stationDistance = getStationDistance(station);

                      return (
                        <TouchableOpacity
                          key={station.id}
                          style={styles.stationRow}
                          onPress={() => {
                            setSelectedPoliceStation(station);
                            setSelectedLocation(null);
                            setSelectedIncident(null);

                            mapRef.current?.animateToRegion(
                              {
                                latitude: station.latitude,
                                longitude: station.longitude,
                                latitudeDelta: 0.025,
                                longitudeDelta: 0.025,
                              },
                              700,
                            );
                          }}
                        >
                          <View style={styles.stationIcon}>
                            <Text style={styles.stationIconText}>P</Text>
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text style={styles.stationName}>
                              {station.name}
                            </Text>

                            <Text style={styles.stationAddress}>
                              {station.address}
                            </Text>

                            {stationDistance !== null && (
                              <Text style={styles.stationDistance}>
                                {stationDistance.toFixed(2)} km away
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </>
                )}

                <Text style={styles.dataNote}>
                  Police station information is retrieved from OpenStreetMap.
                  Listings may be incomplete or outdated.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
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

  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },

  title: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#06394A",
  },

  subtitle: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 19,
    marginTop: 5,
  },

  legend: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 14,
    rowGap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  legendDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },

  legendText: {
    color: "#334155",
    fontSize: 11,
    fontWeight: "600",
  },

  mapContainer: {
    height: 360,
    marginHorizontal: 12,
    borderRadius: 16,
    overflow: "hidden",
  },

  map: {
    flex: 1,
  },

  myLocationButton: {
    position: "absolute",
    right: 12,
    bottom: 15,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 10,
    elevation: 4,
  },

  myLocationText: {
    color: "#06394A",
    fontWeight: "bold",
    fontSize: 13,
  },

  detailsScroll: {
    flex: 1,
    marginTop: 12,
  },

  detailsContent: {
    paddingHorizontal: 15,
    paddingTop: 2,
    paddingBottom: 55,
  },

  instructionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 18,
    marginBottom: 15,
  },

  instructionTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#06394A",
  },

  instructionText: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 20,
    marginTop: 7,
  },

  countRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    marginTop: 14,
    gap: 8,
  },

  countText: {
    color: "#06394A",
    fontWeight: "bold",
    fontSize: 12,
  },

  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 17,
    marginBottom: 15,
  },

  locationHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#06394A",
  },

  cardSubtitle: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 4,
  },

  overallBadge: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 8,
  },

  overallBadgeText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 12,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#06394A",
    marginTop: 17,
    marginBottom: 10,
  },

  threatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },

  threatLabel: {
    color: "#334155",
    fontSize: 13,
  },

  riskBadge: {
    minWidth: 72,
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },

  riskBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },

  incidentHeading: {
    flexDirection: "row",
    alignItems: "center",
  },

  incidentLabel: {
    fontSize: 10,
    color: "#2563EB",
    fontWeight: "bold",
    letterSpacing: 0.7,
    marginBottom: 6,
  },

  incidentBadge: {
    backgroundColor: "#2563EB",
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  incidentBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },

  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 15,
  },

  detailLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 12,
  },

  detailValue: {
    color: "#334155",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },

  closeButton: {
    backgroundColor: "#06394A",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
    marginTop: 17,
  },

  closeButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  policeLabel: {
    fontSize: 10,
    color: "#7C3AED",
    fontWeight: "bold",
    letterSpacing: 0.7,
    marginBottom: 7,
  },

  directionsButton: {
    backgroundColor: "#7C3AED",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
    marginTop: 18,
  },

  directionsButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 18,
  },

  loadingText: {
    color: "#64748B",
    fontSize: 12,
  },

  stationRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    gap: 12,
  },

  stationIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },

  stationIconText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  stationName: {
    color: "#06394A",
    fontSize: 13,
    fontWeight: "bold",
  },

  stationAddress: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 3,
  },

  stationDistance: {
    color: "#7C3AED",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 4,
  },

  dataNote: {
    color: "#94A3B8",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 15,
  },
});
