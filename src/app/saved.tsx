import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const NAVY = "#06394A";
const YELLOW = "#FFB900";
const BG = "#F0F4F8";

const STORAGE_KEY = "tourist_incident_reports";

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

export default function SavedScreen() {
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Retrieve reports from local storage
  const loadReports = async () => {
    try {
      const storedData = await AsyncStorage.getItem(STORAGE_KEY);
      const savedReports: IncidentReport[] = storedData
        ? JSON.parse(storedData)
        : [];

      setReports(savedReports.reverse());
    } catch (error) {
      Alert.alert("Error", "Unable to load saved reports.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Refresh whenever the Saved tab is opened
  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, []),
  );

  // Delete a report
  const deleteReport = (id: string) => {
    Alert.alert(
      "Delete Report",
      "Are you sure you want to delete this incident report?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const updatedReports = reports.filter(
                (report) => report.id !== id,
              );

              await AsyncStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(updatedReports),
              );

              setReports(updatedReports);
            } catch (error) {
              Alert.alert("Error", "Unable to delete this report.");
            }
          },
        },
      ],
    );
  };

  const formatDate = (dateTime: string) => {
    const date = new Date(dateTime);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Reports</Text>
        <Text style={styles.subtitle}>
          View your submitted safety incident reports.
        </Text>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Total Reports Saved</Text>
        <Text style={styles.summaryCount}>{reports.length}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={NAVY} style={styles.loader} />
      ) : reports.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>No Reports Yet</Text>
          <Text style={styles.emptyText}>
            Your submitted incident reports will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadReports();
              }}
            />
          }
        >
          {reports.map((report) => (
            <View key={report.id} style={styles.reportCard}>
              <View style={styles.cardHeader}>
                <View style={styles.typeContainer}>
                  <Text style={styles.incidentType}>{report.incidentType}</Text>
                  <Text style={styles.incidentId}>{report.id}</Text>
                </View>

                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{report.status}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>📍 {report.location}</Text>

              <Text style={styles.detailLabel}>Description</Text>
              <Text style={styles.detailValue}>{report.description}</Text>

              {report.latitude !== null && report.longitude !== null && (
                <Text style={styles.coordinates}>
                  GPS: {report.latitude.toFixed(5)},{" "}
                  {report.longitude.toFixed(5)}
                </Text>
              )}

              <Text style={styles.dateText}>{formatDate(report.dateTime)}</Text>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteReport(report.id)}
              >
                <Text style={styles.deleteText}>Delete Report</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 18,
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
  },
  summary: {
    backgroundColor: NAVY,
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  summaryCount: {
    color: YELLOW,
    fontSize: 27,
    fontWeight: "bold",
  },
  loader: {
    marginTop: 50,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 35,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: NAVY,
  },
  emptyText: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginTop: 10,
    lineHeight: 21,
  },
  list: {
    padding: 20,
    paddingBottom: 35,
  },
  reportCard: {
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 16,
    marginBottom: 16,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  typeContainer: {
    flex: 1,
  },
  incidentType: {
    color: NAVY,
    fontSize: 17,
    fontWeight: "bold",
  },
  incidentId: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 5,
  },
  statusBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: {
    color: "#15803D",
    fontSize: 11,
    fontWeight: "bold",
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 14,
  },
  detailLabel: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 10,
  },
  detailValue: {
    color: NAVY,
    fontSize: 14,
    marginTop: 5,
    lineHeight: 21,
  },
  coordinates: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 10,
  },
  dateText: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 12,
  },
  deleteButton: {
    alignSelf: "flex-end",
    marginTop: 14,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: "#FEE2E2",
  },
  deleteText: {
    color: "#DC2626",
    fontWeight: "600",
    fontSize: 12,
  },
});
