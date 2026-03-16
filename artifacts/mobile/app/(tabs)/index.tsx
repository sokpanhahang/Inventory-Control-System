import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
  RefreshControl,
  ActivityIndicator,
  Image,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getMaterials } from "@/lib/api";
import type { Material } from "@/lib/types";

const C = Colors.light;

function MaterialRow({ item, onPress }: { item: Material; onPress: () => void }) {
  const isEmpty = item.currentStock === 0;
  const isLow = item.currentStock <= item.minStock;
  const statusColor = isEmpty ? C.danger : isLow ? C.warning : C.success;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.matRow, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.matThumb}>
        {item.imageBase64 ? (
          <Image source={{ uri: item.imageBase64 }} style={styles.matImg} />
        ) : (
          <Feather name="box" size={20} color={C.textMuted} />
        )}
      </View>
      <View style={styles.matInfo}>
        <Text style={styles.matName} numberOfLines={1}>{item.name}</Text>
        {item.category ? (
          <Text style={styles.matCat}>{item.category}</Text>
        ) : null}
      </View>
      <View style={styles.matRight}>
        <Text style={styles.matStock}>{item.currentStock}</Text>
        <Text style={styles.matUnit}>{item.unit}</Text>
      </View>
      <View style={[styles.matDot, { backgroundColor: statusColor }]} />
    </Pressable>
  );
}

export default function InventoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [search, setSearch] = useState("");

  const { data: materials = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["materials"],
    queryFn: getMaterials,
  });

  const filtered = search.trim()
    ? materials.filter(
        (m) =>
          m.name.toLowerCase().includes(search.toLowerCase()) ||
          (m.category ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : materials;

  const lowStock = materials.filter((m) => m.currentStock <= m.minStock && m.currentStock > 0);
  const emptyStock = materials.filter((m) => m.currentStock === 0);
  const okStock = materials.filter((m) => m.currentStock > m.minStock);

  const handleAdd = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/material/add");
  }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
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
              <View style={styles.headerTop}>
                <View>
                  <Image
                    source={require("@/assets/images/logo.png")}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                  <Text style={styles.pageLabel}>INVENTORY TRACKING</Text>
                </View>
                <Pressable
                  onPress={handleAdd}
                  style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
                >
                  <Feather name="plus" size={20} color={C.background} />
                </Pressable>
              </View>
            </View>

            {/* Stat Cards */}
            <View style={styles.cardsRow}>
              {/* Yellow Card — Stock OK */}
              <View style={[styles.bigCard, { backgroundColor: C.cardYellow }]}>
                <Text style={styles.bigCardLabel}>In Stock</Text>
                <Text style={styles.bigCardNumber}>{okStock.length}</Text>
                <View style={styles.bigCardBottom}>
                  <View style={styles.bigCardStat}>
                    <Text style={styles.bigCardStatNum}>{lowStock.length}</Text>
                    <Text style={styles.bigCardStatLabel}>Low</Text>
                  </View>
                  <View style={styles.bigCardStat}>
                    <Text style={styles.bigCardStatNum}>{emptyStock.length}</Text>
                    <Text style={styles.bigCardStatLabel}>Empty</Text>
                  </View>
                </View>
              </View>

              {/* Dark Card — Total */}
              <View style={[styles.bigCard, { backgroundColor: C.cardDark }]}>
                <Text style={[styles.bigCardLabel, { color: "#8E8E93" }]}>Total</Text>
                <Text style={[styles.bigCardNumber, { color: "#FFFFFF" }]}>{materials.length}</Text>
                <View style={styles.stockDots}>
                  <View style={styles.dotRow}>
                    <View style={[styles.dotSmall, { backgroundColor: C.success }]} />
                    <Text style={styles.dotLabel}>In stock</Text>
                  </View>
                  <View style={styles.dotRow}>
                    <View style={[styles.dotSmall, { backgroundColor: C.warning }]} />
                    <Text style={styles.dotLabel}>Low stock</Text>
                  </View>
                  <View style={styles.dotRow}>
                    <View style={[styles.dotSmall, { backgroundColor: C.danger }]} />
                    <Text style={styles.dotLabel}>Empty</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Search */}
            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Feather name="search" size={15} color={C.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search materials..."
                  placeholderTextColor={C.textMuted}
                  value={search}
                  onChangeText={setSearch}
                  returnKeyType="search"
                />
                {search.length > 0 && (
                  <Pressable onPress={() => setSearch("")}>
                    <Feather name="x" size={15} color={C.textMuted} />
                  </Pressable>
                )}
              </View>
            </View>

            <Text style={styles.listLabel}>All Materials</Text>
          </>
        }
        renderItem={({ item }) => (
          <MaterialRow
            item={item}
            onPress={() => {
              Haptics.selectionAsync();
              router.push(`/material/${item.id}`);
            }}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={C.tint} />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyBox}>
                <Feather name="box" size={28} color={C.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>{search ? "No results" : "No materials yet"}</Text>
              <Text style={styles.emptyText}>
                {search ? "Try a different search" : "Tap + to add your first material"}
              </Text>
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
  listContent: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  logo: {
    width: 140,
    height: 42,
  },
  pageLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: C.textMuted,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.2,
    marginTop: 4,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  cardsRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  bigCard: {
    flex: 1,
    borderRadius: 20,
    padding: 18,
    minHeight: 160,
    justifyContent: "space-between",
  },
  bigCardLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(0,0,0,0.5)",
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  bigCardNumber: {
    fontSize: 52,
    fontWeight: "800",
    color: C.tint,
    fontFamily: "Inter_700Bold",
    lineHeight: 60,
  },
  bigCardBottom: {
    flexDirection: "row",
    gap: 12,
  },
  bigCardStat: {
    gap: 1,
  },
  bigCardStatNum: {
    fontSize: 18,
    fontWeight: "700",
    color: C.tint,
    fontFamily: "Inter_700Bold",
  },
  bigCardStatLabel: {
    fontSize: 10,
    color: "rgba(0,0,0,0.45)",
    fontFamily: "Inter_400Regular",
  },
  stockDots: {
    gap: 6,
  },
  dotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  dotSmall: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotLabel: {
    fontSize: 11,
    color: "#8E8E93",
    fontFamily: "Inter_400Regular",
  },
  searchRow: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: C.text,
    fontFamily: "Inter_400Regular",
    paddingVertical: 0,
  },
  listLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: C.textMuted,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  matRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: C.background,
    gap: 12,
  },
  sep: {
    height: 1,
    backgroundColor: C.borderLight,
    marginHorizontal: 20,
  },
  matThumb: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  matImg: {
    width: 46,
    height: 46,
    resizeMode: "cover",
  },
  matInfo: {
    flex: 1,
  },
  matName: {
    fontSize: 14,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
  },
  matCat: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  matRight: {
    alignItems: "flex-end",
  },
  matStock: {
    fontSize: 18,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  matUnit: {
    fontSize: 10,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  matDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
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
