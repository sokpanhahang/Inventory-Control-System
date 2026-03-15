import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getMaterial, getTransactions, deleteMaterial } from "@/lib/api";
import type { Transaction } from "@/lib/types";

const C = Colors.light;

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function TxRow({ t }: { t: Transaction }) {
  const isIn = t.type === "in";
  return (
    <View style={styles.txRow}>
      <View style={[styles.txDot, { backgroundColor: isIn ? C.successLight : C.dangerLight }]}>
        <Feather
          name={isIn ? "arrow-down" : "arrow-up"}
          size={12}
          color={isIn ? C.stockIn : C.stockOut}
        />
      </View>
      <View style={styles.txContent}>
        <Text style={[styles.txType, { color: isIn ? C.stockIn : C.stockOut }]}>
          {isIn ? "Stock In" : "Stock Out"}
        </Text>
        {t.note ? <Text style={styles.txNote}>{t.note}</Text> : null}
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txQty, { color: isIn ? C.stockIn : C.stockOut }]}>
          {isIn ? "+" : "-"}{t.quantity}
        </Text>
        <Text style={styles.txDate}>{formatDate(t.createdAt)}</Text>
      </View>
    </View>
  );
}

export default function MaterialDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const { data: material, isLoading: loadMat } = useQuery({
    queryKey: ["material", id],
    queryFn: () => getMaterial(Number(id)),
  });

  const { data: transactions = [], isLoading: loadTx } = useQuery({
    queryKey: ["transactions", id],
    queryFn: () => getTransactions(Number(id)),
  });

  const handleDelete = () => {
    Alert.alert("Delete Material", `Are you sure you want to delete "${material?.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await deleteMaterial(Number(id));
          qc.invalidateQueries({ queryKey: ["materials"] });
          router.back();
        },
      },
    ]);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (loadMat) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: topPad }]}>
        <ActivityIndicator size="large" color={C.tint} />
      </View>
    );
  }

  if (!material) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: topPad }]}>
        <Text style={styles.errorText}>Material not found</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const isLow = material.currentStock <= material.minStock;
  const isEmpty = material.currentStock === 0;
  const statusColor = isEmpty ? C.danger : isLow ? C.warning : C.success;
  const statusBg = isEmpty ? C.dangerLight : isLow ? C.warningLight : C.successLight;
  const statusLabel = isEmpty ? "Empty" : isLow ? "Low Stock" : "In Stock";

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
        >
          <Feather name="arrow-left" size={22} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{material.name}</Text>
        <Pressable
          onPress={handleDelete}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
        >
          <Feather name="trash-2" size={20} color={C.danger} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Platform.OS === "web" ? 40 : 40 + insets.bottom },
        ]}
      >
        {/* Stock Card */}
        <View style={styles.stockCard}>
          <View style={styles.stockCardTop}>
            <View style={[styles.bigIconBox, { backgroundColor: isLow ? C.warningLight : "#EBF4FF" }]}>
              <MaterialCommunityIcons
                name="package-variant-closed"
                size={32}
                color={isLow ? C.warning : C.tint}
              />
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
            </View>
          </View>
          <Text style={styles.stockNumber}>
            {material.currentStock}
            <Text style={styles.stockUnit}> {material.unit}</Text>
          </Text>
          <Text style={styles.minStockText}>Min: {material.minStock} {material.unit}</Text>
          {material.category ? (
            <View style={styles.catChip}>
              <Text style={styles.catChipText}>{material.category}</Text>
            </View>
          ) : null}
          {material.description ? (
            <Text style={styles.description}>{material.description}</Text>
          ) : null}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({ pathname: "/transaction/add", params: { materialId: id, type: "in" } });
            }}
            style={({ pressed }) => [styles.actionBtn, styles.actionBtnIn, pressed && { opacity: 0.85 }]}
          >
            <Feather name="arrow-down-circle" size={20} color="#fff" />
            <Text style={styles.actionBtnText}>Stock In</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({ pathname: "/transaction/add", params: { materialId: id, type: "out" } });
            }}
            style={({ pressed }) => [styles.actionBtn, styles.actionBtnOut, pressed && { opacity: 0.85 }]}
          >
            <Feather name="arrow-up-circle" size={20} color="#fff" />
            <Text style={styles.actionBtnText}>Stock Out</Text>
          </Pressable>
        </View>

        {/* Transaction History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transaction History</Text>
          {loadTx ? (
            <ActivityIndicator color={C.tint} style={{ marginVertical: 16 }} />
          ) : transactions.length === 0 ? (
            <View style={styles.emptyTx}>
              <Feather name="inbox" size={28} color={C.border} />
              <Text style={styles.emptyTxText}>No transactions yet</Text>
            </View>
          ) : (
            transactions.map((t) => <TxRow key={t.id} t={t} />)
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    fontSize: 16,
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
  },
  backBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: C.tint,
    borderRadius: 10,
  },
  backBtnText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    gap: 16,
  },
  stockCard: {
    backgroundColor: C.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: C.borderLight,
    gap: 8,
  },
  stockCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  bigIconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  stockNumber: {
    fontSize: 48,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
    marginTop: 4,
  },
  stockUnit: {
    fontSize: 20,
    fontWeight: "400",
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  minStockText: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  catChip: {
    alignSelf: "flex-start",
    backgroundColor: "#EBF4FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 4,
  },
  catChipText: {
    fontSize: 12,
    color: C.tint,
    fontFamily: "Inter_500Medium",
  },
  description: {
    fontSize: 14,
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  actionBtnIn: {
    backgroundColor: C.stockIn,
  },
  actionBtnOut: {
    backgroundColor: C.stockOut,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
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
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  txDot: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  txContent: {
    flex: 1,
  },
  txType: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  txNote: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  txRight: {
    alignItems: "flex-end",
    gap: 2,
  },
  txQty: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  txDate: {
    fontSize: 11,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  emptyTx: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 8,
  },
  emptyTxText: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
});
