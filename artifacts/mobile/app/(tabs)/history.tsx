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

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function TransactionRow({ item }: { item: Transaction }) {
  const isIn = item.type === "in";
  return (
    <View style={styles.row}>
      <View style={[styles.rowIndicator, { backgroundColor: isIn ? C.stockIn : C.stockOut }]} />
      <View style={styles.rowContent}>
        <Text style={styles.rowMaterial} numberOfLines={1}>{item.materialName}</Text>
        {item.note ? (
          <Text style={styles.rowNote} numberOfLines={1}>{item.note}</Text>
        ) : null}
      </View>
      <View style={styles.rowRight}>
        <Text style={[styles.qty, { color: isIn ? C.stockIn : C.stockOut }]}>
          {isIn ? "+" : "−"}{item.quantity}
        </Text>
        <Text style={styles.rowDate}>{formatDate(item.createdAt)}</Text>
      </View>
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

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>History</Text>
          <Text style={styles.subtitle}>{transactions.length} transactions</Text>
        </View>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/transaction/add");
          }}
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}
        >
          <Feather name="plus" size={18} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.divider} />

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
              {f === "all" ? "All" : f === "in" ? "In" : "Out"}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.tint} />
        </View>
      ) : (
        <FlatList
          data={flatData}
          keyExtractor={(item, idx) =>
            item.type === "header" ? `h-${item.title}` : `t-${item.item.id}`
          }
          renderItem={({ item }) => {
            if (item.type === "header") {
              return <Text style={styles.sectionHeader}>{item.title}</Text>;
            }
            return <TransactionRow item={item.item} />;
          }}
          contentContainerStyle={[
            styles.list,
            flatData.length === 0 && styles.listEmpty,
            { paddingBottom: Platform.OS === "web" ? 120 : 100 + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.tint} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Feather name="clock" size={28} color={C.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No transactions yet</Text>
              <Text style={styles.emptyText}>Start tracking material movements</Text>
            </View>
          }
        />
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: 1,
    backgroundColor: C.borderLight,
    marginHorizontal: 20,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: C.surface,
  },
  pillActive: {
    backgroundColor: C.tint,
  },
  pillText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: C.textSecondary,
  },
  pillTextActive: {
    color: "#fff",
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  listEmpty: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: C.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
  },
  rowIndicator: {
    width: 3,
    height: 36,
    borderRadius: 2,
  },
  rowContent: {
    flex: 1,
  },
  rowMaterial: {
    fontSize: 14,
    fontWeight: "500",
    color: C.text,
    fontFamily: "Inter_500Medium",
  },
  rowNote: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  rowRight: {
    alignItems: "flex-end",
    gap: 2,
  },
  qty: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  rowDate: {
    fontSize: 11,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 8,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
  },
  emptyText: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
