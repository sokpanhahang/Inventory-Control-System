import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Alert,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { getMaterials, createTransaction } from "@/lib/api";

const C = Colors.light;

export default function AddTransactionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ materialId?: string; type?: string }>();

  const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(
    params.materialId ? parseInt(params.materialId) : null
  );
  const [type, setType] = useState<"in" | "out">(
    params.type === "out" ? "out" : "in"
  );
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ["materials"],
    queryFn: getMaterials,
  });

  const selectedMaterial = materials.find((m) => m.id === selectedMaterialId);

  const handleSubmit = async () => {
    if (!selectedMaterialId) {
      Alert.alert("Required", "Please select a material.");
      return;
    }
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert("Invalid", "Please enter a valid quantity.");
      return;
    }
    if (type === "out" && selectedMaterial && qty > selectedMaterial.currentStock) {
      Alert.alert("Insufficient Stock", `Only ${selectedMaterial.currentStock} ${selectedMaterial.unit} available.`);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSubmitting(true);
    try {
      await createTransaction({
        materialId: selectedMaterialId,
        type,
        quantity: qty,
        note: note.trim() || undefined,
      });
      qc.invalidateQueries({ queryKey: ["materials"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["material", String(selectedMaterialId)] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to create transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
        >
          <Feather name="x" size={22} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Record Movement</Text>
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: type === "in" ? C.stockIn : C.stockOut },
            pressed && { opacity: 0.8 },
            submitting && { opacity: 0.5 },
          ]}
        >
          <Text style={styles.saveBtnText}>{submitting ? "..." : "Save"}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: Platform.OS === "web" ? 40 : 40 + insets.bottom },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Type Selector */}
          <View style={styles.field}>
            <Text style={styles.label}>Type</Text>
            <View style={styles.typeRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setType("in");
                }}
                style={[
                  styles.typeBtn,
                  type === "in" && styles.typeBtnActiveIn,
                ]}
              >
                <Feather
                  name="arrow-down-circle"
                  size={18}
                  color={type === "in" ? "#fff" : C.stockIn}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    type === "in" && styles.typeBtnTextActive,
                    { color: type === "in" ? "#fff" : C.stockIn },
                  ]}
                >
                  Stock In
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setType("out");
                }}
                style={[
                  styles.typeBtn,
                  type === "out" && styles.typeBtnActiveOut,
                ]}
              >
                <Feather
                  name="arrow-up-circle"
                  size={18}
                  color={type === "out" ? "#fff" : C.stockOut}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    { color: type === "out" ? "#fff" : C.stockOut },
                  ]}
                >
                  Stock Out
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Material Selector */}
          <View style={styles.field}>
            <Text style={styles.label}>Material *</Text>
            {isLoading ? (
              <ActivityIndicator color={C.tint} />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.materialList}
              >
                {materials.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedMaterialId(m.id);
                    }}
                    style={[
                      styles.materialChip,
                      selectedMaterialId === m.id && styles.materialChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.materialChipText,
                        selectedMaterialId === m.id && styles.materialChipTextActive,
                      ]}
                    >
                      {m.name}
                    </Text>
                    <Text
                      style={[
                        styles.materialChipStock,
                        selectedMaterialId === m.id && { color: "rgba(255,255,255,0.8)" },
                      ]}
                    >
                      {m.currentStock} {m.unit}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Selected Material Info */}
          {selectedMaterial && (
            <View style={styles.selectedInfo}>
              <Text style={styles.selectedInfoLabel}>Current Stock</Text>
              <Text style={styles.selectedInfoValue}>
                {selectedMaterial.currentStock} {selectedMaterial.unit}
              </Text>
            </View>
          )}

          {/* Quantity */}
          <View style={styles.field}>
            <Text style={styles.label}>
              Quantity *{selectedMaterial ? ` (${selectedMaterial.unit})` : ""}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Enter quantity"
              placeholderTextColor={C.textMuted}
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
          </View>

          {/* Note */}
          <View style={styles.field}>
            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="e.g. Received from supplier, Used for project A"
              placeholderTextColor={C.textMuted}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
  },
  scroll: {
    paddingHorizontal: 20,
    gap: 16,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: C.textSecondary,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  typeRow: {
    flexDirection: "row",
    gap: 12,
  },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
  },
  typeBtnActiveIn: {
    backgroundColor: C.stockIn,
    borderColor: C.stockIn,
  },
  typeBtnActiveOut: {
    backgroundColor: C.stockOut,
    borderColor: C.stockOut,
  },
  typeBtnText: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  typeBtnTextActive: {
    color: "#fff",
  },
  materialList: {
    gap: 8,
    paddingBottom: 4,
  },
  materialChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    gap: 2,
  },
  materialChipActive: {
    backgroundColor: C.tint,
    borderColor: C.tint,
  },
  materialChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: C.text,
    fontFamily: "Inter_600SemiBold",
  },
  materialChipTextActive: {
    color: "#fff",
  },
  materialChipStock: {
    fontSize: 11,
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
  },
  selectedInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#EBF4FF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  selectedInfoLabel: {
    fontSize: 13,
    color: C.tint,
    fontFamily: "Inter_500Medium",
  },
  selectedInfoValue: {
    fontSize: 13,
    fontWeight: "700",
    color: C.tint,
    fontFamily: "Inter_700Bold",
  },
  input: {
    backgroundColor: C.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: C.text,
    fontFamily: "Inter_400Regular",
    borderWidth: 1,
    borderColor: C.border,
  },
  textarea: {
    height: 80,
    textAlignVertical: "top",
    paddingTop: 12,
  },
});
