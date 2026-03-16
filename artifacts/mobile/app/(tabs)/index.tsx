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

function StatusDot({ current, min }: { current: number; min: number }) {
  const isEmpty = current === 0;
  const isLow = current <= min;
  const color = isEmpty ? C.danger : isLow ? C.warning : C.success;
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

function MaterialCard({ item, onPress }: { item: Material; onPress: () => void }) {
  const isLow = item.currentStock <= item.minStock;
  const isEmpty = item.currentStock === 0;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {item.imageBase64 ? (
        <Image source={{ uri: item.imageBase64 }} style={styles.cardImage} />
      ) : (
        <View style={[styles.cardThumb, isEmpty ? styles.thumbEmpty : isLow ? styles.thumbLow : styles.thumbOk]}>
          <Feather name="box" size={18} color={isEmpty ? C.danger : isLow ? C.warning : C.tint} />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
        {item.category ? (
          <Text style={styles.cardCategory}>{item.category}</Text>
        ) : null}
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.stockNum}>{item.currentStock}</Text>
        <Text style={styles.stockUnit}>{item.unit}</Text>
      </View>
      <StatusDot current={item.currentStock} min={item.minStock} />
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

  const lowStockCount = materials.filter((m) => m.currentStock <= m.minStock).length;

  const handleAdd = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/material/add");
  }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.pageTitle}>GID's INVENTORY TRACKING</Text>
          <Text style={styles.subtitle}>
            {materials.length} items
            {lowStockCount > 0 ? (
              <Text style={{ color: C.warning }}> · {lowStockCount} low</Text>
            ) : null}
          </Text>
        </View>
        <Pressable
          onPress={handleAdd}
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}
        >
          <Feather name="plus" size={18} color="#fff" />
        </Pressable>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Search */}
      <View style={styles.searchWrap}>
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

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.tint} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <MaterialCard
              item={item}
              onPress={() => {
                Haptics.selectionAsync();
                router.push(`/material/${item.id}`);
              }}
            />
          )}
          contentContainerStyle={[
            styles.list,
            filtered.length === 0 && styles.listEmpty,
            { paddingBottom: Platform.OS === "web" ? 120 : 100 + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.tint} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Feather name="box" size={28} color={C.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>
                {search ? "No results" : "No materials yet"}
              </Text>
              <Text style={styles.emptyText}>
                {search ? "Try a different search term" : "Tap + to add your first material"}
              </Text>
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
    paddingTop: 12,
    paddingBottom: 14,
  },
  headerLeft: {
    flex: 1,
    gap: 2,
  },
  logo: {
    width: 150,
    height: 44,
  },
  pageTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: C.tint,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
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
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: C.text,
    fontFamily: "Inter_400Regular",
    paddingVertical: 0,
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  listEmpty: {
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: C.borderLight,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
    backgroundColor: C.background,
  },
  cardPressed: {
    opacity: 0.6,
  },
  cardThumb: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbOk: { backgroundColor: "#EFF6FF" },
  thumbLow: { backgroundColor: C.warningLight },
  thumbEmpty: { backgroundColor: C.dangerLight },
  cardImage: {
    width: 42,
    height: 42,
    borderRadius: 10,
    resizeMode: "cover",
  },
  cardBody: {
    flex: 1,
  },
  cardName: {
    fontSize: 15,
    fontWeight: "500",
    color: C.text,
    fontFamily: "Inter_500Medium",
  },
  cardCategory: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  cardRight: {
    alignItems: "flex-end",
  },
  stockNum: {
    fontSize: 17,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
  },
  stockUnit: {
    fontSize: 11,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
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
