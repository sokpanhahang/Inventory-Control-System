import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getMaterials, getTransactions } from "@/lib/api";

const C = Colors.light;

function StatCard({ icon, label, value, color, bg }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  bg: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>{icon}</View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function LowStockItem({ name, current, min, unit }: {
  name: string;
  current: number;
  min: number;
  unit: string;
}) {
  const pct = min > 0 ? Math.min((current / min) * 100, 100) : 0;
  const isEmpty = current === 0;
  const barColor = isEmpty ? C.danger : C.warning;

  return (
    <View style={styles.lowItem}>
      <View style={styles.lowItemHeader}>
        <Text style={styles.lowItemName} numberOfLines={1}>{name}</Text>
        <Text style={[styles.lowItemStock, { color: barColor }]}>
          {current} / {min} {unit}
        </Text>
      </View>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${pct}%` as any, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

function CategoryRow({ category, count, total }: {
  category: string;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={styles.catRow}>
      <Text style={styles.catName}>{category}</Text>
      <View style={styles.catBarBg}>
        <View style={[styles.catBarFill, { width: `${pct}%` as any }]} />
      </View>
      <Text style={styles.catCount}>{count}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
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
  const todayTx = transactions.filter((t) => {
    const d = new Date(t.createdAt);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });

  const categoryMap = new Map<string, number>();
  for (const m of materials) {
    const cat = m.category ?? "Uncategorized";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);
  }
  const categories = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const isLoading = loadMat || loadTx;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.subtitle}>Stock overview</Text>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.tint} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: Platform.OS === "web" ? 120 : 100 + insets.bottom },
          ]}
          contentInsetAdjustmentBehavior="automatic"
        >
          {/* Stats row */}
          <View style={styles.statsRow}>
            <StatCard
              icon={<MaterialCommunityIcons name="package-variant-closed" size={20} color={C.tint} />}
              label="Total Items"
              value={totalMaterials}
              color={C.tint}
              bg="#EBF4FF"
            />
            <StatCard
              icon={<Feather name="alert-triangle" size={20} color={C.warning} />}
              label="Low Stock"
              value={lowStock.length}
              color={C.warning}
              bg={C.warningLight}
            />
            <StatCard
              icon={<Feather name="x-circle" size={20} color={C.danger} />}
              label="Empty"
              value={emptyStock.length}
              color={C.danger}
              bg={C.dangerLight}
            />
            <StatCard
              icon={<Feather name="activity" size={20} color={C.accent} />}
              label="Today"
              value={todayTx.length}
              color={C.accent}
              bg="#E6FAF9"
            />
          </View>

          {/* Low Stock Items */}
          {(lowStock.length > 0 || emptyStock.length > 0) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Needs Attention</Text>
              {[...emptyStock, ...lowStock].map((m) => (
                <LowStockItem
                  key={m.id}
                  name={m.name}
                  current={m.currentStock}
                  min={m.minStock}
                  unit={m.unit}
                />
              ))}
            </View>
          )}

          {/* Today's Activity */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Today's Activity</Text>
            {todayTx.length === 0 ? (
              <View style={styles.noActivity}>
                <Feather name="inbox" size={32} color={C.border} />
                <Text style={styles.noActivityText}>No transactions today</Text>
              </View>
            ) : (
              todayTx.slice(0, 5).map((t) => (
                <View key={t.id} style={styles.txRow}>
                  <View
                    style={[
                      styles.txDot,
                      { backgroundColor: t.type === "in" ? C.stockIn : C.stockOut },
                    ]}
                  />
                  <Text style={styles.txName} numberOfLines={1}>{t.materialName}</Text>
                  <Text
                    style={[
                      styles.txQty,
                      { color: t.type === "in" ? C.stockIn : C.stockOut },
                    ]}
                  >
                    {t.type === "in" ? "+" : "-"}{t.quantity}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Categories */}
          {categories.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>By Category</Text>
              {categories.map(([cat, count]) => (
                <CategoryRow
                  key={cat}
                  category={cat}
                  count={count}
                  total={totalMaterials}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    gap: 16,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: C.borderLight,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 10,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  section: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.borderLight,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.textSecondary,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  lowItem: {
    gap: 6,
  },
  lowItemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lowItemName: {
    fontSize: 14,
    fontWeight: "500",
    color: C.text,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  lowItemStock: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  barBg: {
    height: 6,
    backgroundColor: C.borderLight,
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
  },
  noActivity: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 8,
  },
  noActivityText: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  txDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  txName: {
    flex: 1,
    fontSize: 14,
    color: C.text,
    fontFamily: "Inter_400Regular",
  },
  txQty: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  catName: {
    width: 90,
    fontSize: 13,
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
  },
  catBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: C.borderLight,
    borderRadius: 3,
    overflow: "hidden",
  },
  catBarFill: {
    height: "100%",
    backgroundColor: C.tint,
    borderRadius: 3,
  },
  catCount: {
    width: 24,
    fontSize: 13,
    fontWeight: "600",
    color: C.textSecondary,
    fontFamily: "Inter_600SemiBold",
    textAlign: "right",
  },
});
