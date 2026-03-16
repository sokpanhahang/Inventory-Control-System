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
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getMaterials, getTransactions } from "@/lib/api";

const C = Colors.light;

function StatCard({ label, value, color }: {
  label: string;
  value: string | number;
  color?: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statValue, color ? { color } : {}]}>{value}</Text>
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
      <Text style={styles.catName} numberOfLines={1}>{category}</Text>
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

      <View style={styles.divider} />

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
          {/* Stats */}
          <View style={styles.statsGrid}>
            <StatCard label="Total Items" value={totalMaterials} />
            <StatCard label="Low Stock" value={lowStock.length} color={lowStock.length > 0 ? C.warning : C.text} />
            <StatCard label="Empty" value={emptyStock.length} color={emptyStock.length > 0 ? C.danger : C.text} />
            <StatCard label="Today" value={todayTx.length} color={C.tint} />
          </View>

          <View style={styles.statsRowDivider} />

          {/* Needs Attention */}
          {(lowStock.length > 0 || emptyStock.length > 0) && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Feather name="alert-circle" size={13} color={C.warning} />
                <Text style={styles.sectionTitle}>Needs Attention</Text>
              </View>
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
            <View style={styles.sectionHeader}>
              <Feather name="activity" size={13} color={C.textMuted} />
              <Text style={styles.sectionTitle}>Today's Activity</Text>
            </View>
            {todayTx.length === 0 ? (
              <View style={styles.noActivity}>
                <Text style={styles.noActivityText}>No transactions today</Text>
              </View>
            ) : (
              todayTx.slice(0, 5).map((t) => (
                <View key={t.id} style={styles.txRow}>
                  <View style={[styles.txBar, { backgroundColor: t.type === "in" ? C.stockIn : C.stockOut }]} />
                  <Text style={styles.txName} numberOfLines={1}>{t.materialName}</Text>
                  <Text style={[styles.txQty, { color: t.type === "in" ? C.stockIn : C.stockOut }]}>
                    {t.type === "in" ? "+" : "−"}{t.quantity}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Categories */}
          {categories.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Feather name="grid" size={13} color={C.textMuted} />
                <Text style={styles.sectionTitle}>By Category</Text>
              </View>
              {categories.map(([cat, count]) => (
                <CategoryRow key={cat} category={cat} count={count} total={totalMaterials} />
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
    paddingTop: 16,
    paddingBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: C.borderLight,
    marginHorizontal: 20,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 24,
  },
  statsGrid: {
    flexDirection: "row",
    gap: 0,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    borderRightWidth: 1,
    borderRightColor: C.borderLight,
  },
  statValue: {
    fontSize: 28,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 10,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
    textAlign: "center",
  },
  statsRowDivider: {
    height: 1,
    backgroundColor: C.borderLight,
    marginTop: -24,
  },
  section: {
    gap: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: C.textMuted,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.6,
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
    height: 3,
    backgroundColor: C.borderLight,
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 2,
  },
  noActivity: {
    paddingVertical: 8,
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
    paddingVertical: 2,
  },
  txBar: {
    width: 3,
    height: 20,
    borderRadius: 2,
  },
  txName: {
    flex: 1,
    fontSize: 14,
    color: C.text,
    fontFamily: "Inter_400Regular",
  },
  txQty: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  catName: {
    width: 100,
    fontSize: 13,
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
  },
  catBarBg: {
    flex: 1,
    height: 3,
    backgroundColor: C.borderLight,
    borderRadius: 2,
    overflow: "hidden",
  },
  catBarFill: {
    height: "100%",
    backgroundColor: C.tint,
    borderRadius: 2,
  },
  catCount: {
    width: 24,
    fontSize: 13,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    textAlign: "right",
  },
});
