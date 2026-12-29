import { StyleSheet, Text, View } from "react-native";

export default function ScreenName() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile Incident</Text>
      <Text style={styles.subtitle}>
        Profile a safety incident in your area.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F4F8",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#06394A",
  },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginTop: 10,
  },
});
