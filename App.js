
import React, { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView
} from "react-native";

const wine = "#641D32";
const cream = "#FAF6F1";

export default function App() {
  const [screen, setScreen] = useState("Home");

  const pages = {
    Home: ["Pretty Scan", "Skincare", "Makeup Studio", "Beauty Library"],
    "Pretty Scan": ["Discover your skin type", "Oily", "Dry", "Combination", "Balanced", "Not sure"],
    Skincare: ["AM & PM routines", "Cleanser", "Moisturizer", "Sunscreen", "Ingredients"],
    "Makeup Studio": ["Foundation matching", "Undertones", "Concealer", "Makeup tutorials"],
    "Beauty Library": ["Lashes", "Brows", "Haircare", "Body care", "Nails"]
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>PRETTY THEORY ✧</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>YOUR BEAUTY. YOUR WAY.</Text>
        <Text style={styles.title}>
          {screen === "Home" ? "Welcome to\nPretty Theory." : screen}
        </Text>
        <Text style={styles.subtitle}>
          Your personal destination for all things beauty.
        </Text>

        {(pages[screen] || []).map(item => (
          <TouchableOpacity
            key={item}
            style={styles.card}
            onPress={() => {
              if (pages[item]) setScreen(item);
            }}
          >
            <Text style={styles.cardText}>{item}</Text>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        ))}

        {screen !== "Home" && (
          <TouchableOpacity
            style={styles.back}
            onPress={() => setScreen("Home")}
          >
            <Text style={styles.backText}>← Back to home</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>PRETTY THEORY • BEAUTY, SIMPLIFIED</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: cream },
  header: { backgroundColor: wine, padding: 22 },
  logo: { color: "white", fontSize: 17, letterSpacing: 3 },
  content: { padding: 22 },
  eyebrow: { color: "#A36C7C", letterSpacing: 2, fontSize: 11, marginTop: 20 },
  title: { color: wine, fontSize: 35, fontWeight: "bold", marginVertical: 14 },
  subtitle: { color: "#77666B", fontSize: 15, marginBottom: 22 },
  card: {
    backgroundColor: "white", padding: 20, borderRadius: 15,
    marginBottom: 12, flexDirection: "row", justifyContent: "space-between"
  },
  cardText: { color: wine, fontSize: 16, fontWeight: "600" },
  arrow: { color: wine, fontSize: 19 },
  back: { padding: 15, marginTop: 15 },
  backText: { color: wine, fontWeight: "bold" },
  footer: { padding: 17, alignItems: "center", backgroundColor: "white" },
  footerText: { color: wine, fontSize: 10, letterSpacing: 1 }
});
