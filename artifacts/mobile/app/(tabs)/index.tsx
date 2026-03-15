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
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getMaterials } from "@/lib/api";
import type { Material } from "@/lib/types";

const C = Colors.light;

function StockBadge({ current, min }: { current: number; min: number }) {
  const isLow = current <= min;
  const isEmpty = current === 0;
  const color = isEmpty ? C.danger : isLow ? C.warning : C.success;
  const bg = isEmpty ? C.dangerLight : isLow ? C.warningLight : C.successLight;
  const label = isEmpty ? "Empty" : isLow ? "Low" : "OK";
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function MaterialCard({ item, onPress }: { item: Material; onPress: () => void }) {
  const isLow = item.currentStock <= item.minStock;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardLeft}>
        {item.imageBase64 ? (
          <Image source={{ uri: item.imageBase64 }} style={styles.cardImage} />
        ) : (
          <View style={[styles.iconBox, { backgroundColor: isLow ? C.warningLight : "#EBF4FF" }]}>
            <MaterialCommunityIcons
              name="package-variant-closed"
              size={22}
              color={isLow ? C.warning : C.tint}
            />
          </View>
        )}
        <View style={styles.cardContent}>
          <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
          {item.category ? (
            <Text style={styles.cardCategory}>{item.category}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.stockValue}>
          {item.currentStock} <Text style={styles.stockUnit}>{item.unit}</Text>
        </Text>
        <StockBadge current={item.currentStock} min={item.minStock} />
      </View>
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
        <View style={styles.logoRow}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.pageTitle}>GID's INVENTORY TRACKING</Text>
          <Text style={styles.subtitle}>
            {materials.length} materials
            {lowStockCount > 0 ? ` · ${lowStockCount} low stock` : ""}
          </Text>
        </View>
        <Pressable
          onPress={handleAdd}
          style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.8 }]}
        >
          <Feather name="plus" size={20} color="#fff" />
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={C.textMuted} style={styles.searchIcon} />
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
              <Feather name="x" size={16} color={C.textMuted} />
            </Pressable>
          )}
        </View>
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
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={C.tint}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="package-variant" size={52} color={C.border} />
              <Text style={styles.emptyTitle}>
                {search ? "No results found" : "No materials yet"}
              </Text>
              <Text style={styles.emptyText}>
                {search ? "Try a different search" : "Tap + to add your first material"}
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
    paddingBottom: 12,
    paddingTop: 8,
  },
  logoRow: {
    flex: 1,
    gap: 2,
  },
  logo: {
    width: 160,
    height: 48,
  },
  pageTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: C.tint,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 13,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.tint,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  searchRow: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: C.borderLight,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: C.text,
    fontFamily: "Inter_400Regular",
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 10,
  },
  listEmpty: {
    flex: 1,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.borderLight,
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardImage: {
    width: 44,
    height: 44,
    borderRadius: 12,
    resizeMode: "cover",
  },
  cardContent: {
    flex: 1,
  },
  cardName: {
    fontSize: 15,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
  },
  cardCategory: {
    fontSize: 12,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  cardRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  stockValue: {
    fontSize: 16,
    fontWeight: "700",
    color: C.text,
    fontFamily: "Inter_700Bold",
  },
  stockUnit: {
    fontSize: 12,
    fontWeight: "400",
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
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
    gap: 8,
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: C.textSecondary,
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
