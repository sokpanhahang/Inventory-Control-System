import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Image,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getMaterials, getTransactions } from "@/lib/api";

const C = Colors.light;

function CategoryPill({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.catPill, active && styles.catPillActive]}>
      <Text style={[styles.catPillText, active && styles.catPillTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: materials = [], isLoading: loadMat } = useQuery({
    queryKey: ["materials"],
    queryFn: getMaterials,
  });

  const { data: transactions = [], isLoading: loadTx } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => getTransactions(),
  });

  const totalMaterials = materials.length;
  const lowStock = materials.filter((m) => m.currentStock <= m.minStock && m.currentStock > 0);
  const emptyStock = materials.filter((m) => m.currentStock === 0);

  const categoryMap = new Map<string, number>();
  for (const m of materials) {
    const cat = m.category ?? "Uncategorized";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);
  }
  const categories = ["All", ...Array.from(categoryMap.keys()).slice(0, 4)];

  const isLoading = loadMat || loadTx;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Platform.OS === "web" ? 120 : 100 + insets.bottom },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Items</Text>
          <Text style={styles.subtitle}>Stock summary</Text>
        </View>

        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={C.tint} />
          </View>
        ) : (
          <>
            {/* Big Summary Card */}
            <View style={[styles.heroCard, { backgroundColor: C.cardDark }]}>
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroLabel}>Total Materials</Text>
                  <Text style={styles.heroNumber}>{totalMaterials}</Text>
                </View>
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>Active</Text>
                </View>
              </View>
              <View style={styles.heroStats}>
                <View style={styles.heroStat}>
                  <View style={[styles.heroDot, { backgroundColor: C.success }]} />
                  <View>
                    <Text style={styles.heroStatNum}>
                      {totalMaterials - lowStock.length - emptyStock.length}
                    </Text>
                    <Text style={styles.heroStatLabel}>In Stock</Text>
                  </View>
                </View>
                <View style={styles.heroStat}>
                  <View style={[styles.heroDot, { backgroundColor: C.cardYellow }]} />
                  <View>
                    <Text style={styles.heroStatNum}>{lowStock.length}</Text>
                    <Text style={styles.heroStatLabel}>Low Stock</Text>
                  </View>
                </View>
                <View style={styles.heroStat}>
                  <View style={[styles.heroDot, { backgroundColor: C.danger }]} />
                  <View>
                    <Text style={styles.heroStatNum}>{emptyStock.length}</Text>
                    <Text style={styles.heroStatLabel}>Empty</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Needs Attention */}
            {(lowStock.length > 0 || emptyStock.length > 0) && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Needs Attention</Text>
                  <View style={styles.alertBadge}>
                    <Text style={styles.alertBadgeText}>{lowStock.length + emptyStock.length}</Text>
                  </View>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.alertCards}>
                  {[...emptyStock, ...lowStock].map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        Haptics.selectionAsync();
                        router.push(`/material/${m.id}`);
                      }}
                      style={({ pressed }) => [
                        styles.alertCard,
                        { backgroundColor: m.currentStock === 0 ? C.cardOrange : C.cardYellow },
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      {m.imageBase64 ? (
                        <Image source={{ uri: m.imageBase64 }} style={styles.alertImg} />
                      ) : (
                        <View style={styles.alertImgPlaceholder}>
                          <Feather name="box" size={22} color={m.currentStock === 0 ? "#fff" : C.tint} />
                        </View>
                      )}
                      <Text
                        style={[styles.alertName, { color: m.currentStock === 0 ? "#fff" : C.tint }]}
                        numberOfLines={2}
                      >
                        {m.name}
                      </Text>
                      <Text style={[styles.alertStock, { color: m.currentStock === 0 ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.5)" }]}>
                        {m.currentStock === 0 ? "Out of stock" : `${m.currentStock} ${m.unit} left`}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            )}

            {/* All Items Grid */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>All Items</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {categories.map((cat, i) => (
                <CategoryPill key={cat} label={cat} active={i === 0} />
              ))}
            </ScrollView>

            <View style={styles.grid}>
              {materials.map((m) => {
                const isEmpty = m.currentStock === 0;
                const isLow = m.currentStock <= m.minStock;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      router.push(`/material/${m.id}`);
                    }}
                    style={({ pressed }) => [styles.gridCard, pressed && { opacity: 0.8 }]}
                  >
                    <View style={styles.gridImgBox}>
                      {m.imageBase64 ? (
                        <Image source={{ uri: m.imageBase64 }} style={styles.gridImg} />
                      ) : (
                        <Feather name="box" size={24} color={C.textMuted} />
                      )}
                    </View>
                    <View style={styles.gridInfo}>
                      <Text style={styles.gridName} numberOfLines={2}>{m.name}</Text>
                      <View style={styles.gridBottom}>
                        <Text style={styles.gridStock}>{m.currentStock}</Text>
                        <Text style={styles.gridUnit}>{m.unit}</Text>
                        <View style={[styles.gridDot, {
                          backgroundColor: isEmpty ? C.danger : isLow ? C.warning : C.success,
                        }]} />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
              {materials.length === 0 && (
                <View style={styles.emptyGrid}>
                  <Text style={styles.emptyGridText}>No materials yet</Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  scroll: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 3,
  },
  centered: {
    paddingTop: 60,
    alignItems: "center",
  },
  heroCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  heroLabel: {
    fontSize: 11,
    color: "#8E8E93",
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  heroNumber: {
    fontSize: 56,
    fontWeight: "800",
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    lineHeight: 64,
  },
  heroBadge: {
    backgroundColor: C.cardYellow,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: C.tint,
    fontFamily: "Inter_700Bold",
  },
  heroStats: {
    flexDirection: "row",
    gap: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
    paddingTop: 16,
  },
  heroStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  heroStatNum: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
  },
  heroStatLabel: {
    fontSize: 10,
    color: "#8E8E93",
    fontFamily: "Inter_400Regular",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  alertBadge: {
    backgroundColor: C.cardOrange,
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  alertBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
    fontFamily: "Inter_700Bold",
  },
  alertCards: {
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 24,
  },
  alertCard: {
    width: 130,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  alertImg: {
    width: "100%",
    height: 70,
    borderRadius: 10,
    resizeMode: "cover",
  },
  alertImgPlaceholder: {
    width: "100%",
    height: 70,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  alertName: {
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  alertStock: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  catRow: {
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  catPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: C.surface,
  },
  catPillActive: {
    backgroundColor: C.tint,
  },
  catPillText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: C.textMuted,
  },
  catPillTextActive: {
    color: C.background,
    fontFamily: "Inter_600SemiBold",
  },
  grid: {
    paddingHorizontal: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  gridCard: {
    width: "47%",
    backgroundColor: C.surface,
    borderRadius: 16,
    overflow: "hidden",
  },
  gridImgBox: {
    height: 110,
    backgroundColor: C.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  gridImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  gridInfo: {
    padding: 10,
    gap: 6,
  },
  gridName: {
    fontSize: 13,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
  },
  gridBottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  gridStock: {
    fontSize: 13,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  gridUnit: {
    fontSize: 11,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  gridDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  emptyGrid: {
    width: "100%",
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyGridText: {
    fontSize: 14,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
});
