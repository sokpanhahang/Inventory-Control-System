import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getTransactions } from "@/lib/api";
import type { Transaction } from "@/lib/types";

const C = Colors.light;

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function TxCard({ item }: { item: Transaction }) {
  const isIn = item.type === "in";
  return (
    <View style={[styles.txCard, { backgroundColor: isIn ? C.surface : C.cardDark }]}>
      <View style={styles.txCardTop}>
        <View style={[styles.txTypeBadge, { backgroundColor: isIn ? C.cardYellow : C.cardOrange }]}>
          <Text style={styles.txTypeText}>{isIn ? "IN" : "OUT"}</Text>
        </View>
        <Text style={[styles.txTime, { color: isIn ? C.textMuted : "#8E8E93" }]}>
          {formatTime(item.createdAt)}
        </Text>
      </View>
      <Text style={[styles.txMaterial, { color: isIn ? C.text : "#FFFFFF" }]} numberOfLines={1}>
        {item.materialName}
      </Text>
      {item.note ? (
        <Text style={[styles.txNote, { color: isIn ? C.textMuted : "#8E8E93" }]} numberOfLines={1}>
          {item.note}
        </Text>
      ) : null}
      <Text style={[styles.txQty, { color: isIn ? C.tint : C.cardYellow }]}>
        {isIn ? "+" : "−"}{item.quantity} units
      </Text>
    </View>
  );
}

function groupByDate(transactions: Transaction[]) {
  const groups: { title: string; data: Transaction[] }[] = [];
  const map = new Map<string, Transaction[]>();

  for (const t of transactions) {
    const d = new Date(t.createdAt);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
    let key: string;
    if (diffDays === 0) key = "Today";
    else if (diffDays === 1) key = "Yesterday";
    else if (diffDays < 7) key = d.toLocaleDateString(undefined, { weekday: "long" });
    else key = d.toLocaleDateString(undefined, { month: "long", day: "numeric" });

    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  }

  for (const [title, data] of map) {
    groups.push({ title, data });
  }
  return groups;
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");

  const { data: transactions = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => getTransactions(),
  });

  const filtered = filter === "all" ? transactions : transactions.filter((t) => t.type === filter);
  const groups = groupByDate(filtered);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const flatData: Array<{ type: "header"; title: string } | { type: "item"; item: Transaction }> = [];
  for (const g of groups) {
    flatData.push({ type: "header", title: g.title });
    for (const item of g.data) {
      flatData.push({ type: "item", item });
    }
  }

  const todayIn = transactions.filter((t) => {
    const isToday = new Date(t.createdAt).toDateString() === new Date().toDateString();
    return isToday && t.type === "in";
  }).length;
  const todayOut = transactions.filter((t) => {
    const isToday = new Date(t.createdAt).toDateString() === new Date().toDateString();
    return isToday && t.type === "out";
  }).length;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <FlatList
        data={flatData}
        keyExtractor={(item, idx) =>
          item.type === "header" ? `h-${item.title}-${idx}` : `t-${item.item.id}`
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.tint} />
        }
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Platform.OS === "web" ? 120 : 100 + insets.bottom },
        ]}
        ListHeaderComponent={
          <>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Overview</Text>
                <Text style={styles.subtitle}>{transactions.length} total transactions</Text>
              </View>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push("/transaction/add");
                }}
                style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
              >
                <Feather name="plus" size={20} color={C.background} />
              </Pressable>
            </View>

            {/* Today Summary Cards */}
            <View style={styles.summaryRow}>
              <View style={[styles.summaryCard, { backgroundColor: C.cardYellow }]}>
                <Text style={styles.summaryNum}>{todayIn}</Text>
                <Text style={styles.summaryLbl}>In Today</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: C.cardDark }]}>
                <Text style={[styles.summaryNum, { color: "#FFFFFF" }]}>{todayOut}</Text>
                <Text style={[styles.summaryLbl, { color: "#8E8E93" }]}>Out Today</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: C.cardOrange }]}>
                <Text style={[styles.summaryNum, { color: "#FFFFFF" }]}>{transactions.length}</Text>
                <Text style={[styles.summaryLbl, { color: "rgba(255,255,255,0.7)" }]}>Total</Text>
              </View>
            </View>

            {/* Filter Pills */}
            <View style={styles.filterRow}>
              {(["all", "in", "out"] as const).map((f) => (
                <Pressable
                  key={f}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setFilter(f);
                  }}
                  style={[styles.pill, filter === f && styles.pillActive]}
                >
                  <Text style={[styles.pillText, filter === f && styles.pillTextActive]}>
                    {f === "all" ? "All" : f === "in" ? "Stock In" : "Stock Out"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        }
        renderItem={({ item }) => {
          if (item.type === "header") {
            return <Text style={styles.sectionHeader}>{item.title}</Text>;
          }
          return <TxCard item={item.item} />;
        }}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={C.tint} />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyBox}>
                <Feather name="clock" size={28} color={C.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No transactions yet</Text>
              <Text style={styles.emptyText}>Start tracking material movements</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  listContent: {},
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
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
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.tint,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  summaryNum: {
    fontSize: 28,
    fontWeight: "800",
    color: C.tint,
    fontFamily: "Inter_700Bold",
  },
  summaryLbl: {
    fontSize: 10,
    color: "rgba(0,0,0,0.45)",
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: C.surface,
  },
  pillActive: {
    backgroundColor: C.tint,
  },
  pillText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: C.textMuted,
  },
  pillTextActive: {
    color: C.background,
    fontFamily: "Inter_600SemiBold",
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "700",
    color: C.textMuted,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  txCard: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    gap: 6,
  },
  txCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  txTypeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  txTypeText: {
    fontSize: 10,
    fontWeight: "700",
    color: C.tint,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  txTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  txMaterial: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginTop: 2,
  },
  txNote: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  txQty: {
    fontSize: 20,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
    marginTop: 4,
  },
  centered: {
    paddingTop: 60,
    alignItems: "center",
  },
  emptyState: {
    paddingTop: 60,
    alignItems: "center",
    gap: 8,
  },
  emptyBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  emptyText: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
