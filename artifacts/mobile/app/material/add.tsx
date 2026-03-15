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
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { createMaterial } from "@/lib/api";

const C = Colors.light;

const CATEGORIES = ["Raw Material", "Finished Goods", "Packaging", "Supplies", "Equipment", "Other"];

function FormField({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>
      {children}
    </View>
  );
}

export default function AddMaterialScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("");
  const [currentStock, setCurrentStock] = useState("");
  const [minStock, setMinStock] = useState("");
  const [category, setCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert("Required", "Please enter a material name.");
      return;
    }
    if (!unit.trim()) {
      Alert.alert("Required", "Please enter a unit.");
      return;
    }
    const cs = parseFloat(currentStock);
    const ms = parseFloat(minStock);
    if (isNaN(cs) || cs < 0) {
      Alert.alert("Invalid", "Current stock must be a non-negative number.");
      return;
    }
    if (isNaN(ms) || ms < 0) {
      Alert.alert("Invalid", "Min stock must be a non-negative number.");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSubmitting(true);
    try {
      await createMaterial({
        name: name.trim(),
        description: description.trim() || undefined,
        unit: unit.trim(),
        currentStock: cs,
        minStock: ms,
        category: category.trim() || undefined,
      });
      qc.invalidateQueries({ queryKey: ["materials"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (err) {
      Alert.alert("Error", "Failed to create material.");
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
        <Text style={styles.headerTitle}>Add Material</Text>
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.saveBtn,
            pressed && { opacity: 0.8 },
            submitting && { opacity: 0.5 },
          ]}
        >
          <Text style={styles.saveBtnText}>{submitting ? "Saving..." : "Save"}</Text>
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
          <FormField label="Name" required>
            <TextInput
              style={styles.input}
              placeholder="e.g. Steel Pipe"
              placeholderTextColor={C.textMuted}
              value={name}
              onChangeText={setName}
              returnKeyType="next"
            />
          </FormField>

          <FormField label="Description">
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="Optional description..."
              placeholderTextColor={C.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
          </FormField>

          <FormField label="Unit" required>
            <TextInput
              style={styles.input}
              placeholder="e.g. kg, pcs, m, L"
              placeholderTextColor={C.textMuted}
              value={unit}
              onChangeText={setUnit}
              returnKeyType="next"
            />
          </FormField>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <FormField label="Current Stock" required>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={C.textMuted}
                  value={currentStock}
                  onChangeText={setCurrentStock}
                  keyboardType="decimal-pad"
                  returnKeyType="next"
                />
              </FormField>
            </View>
            <View style={{ flex: 1 }}>
              <FormField label="Min Stock" required>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={C.textMuted}
                  value={minStock}
                  onChangeText={setMinStock}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                />
              </FormField>
            </View>
          </View>

          <FormField label="Category">
            <View style={styles.catGrid}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setCategory(category === cat ? "" : cat);
                  }}
                  style={[styles.catPill, category === cat && styles.catPillActive]}
                >
                  <Text
                    style={[styles.catPillText, category === cat && styles.catPillTextActive]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>
          </FormField>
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
    backgroundColor: C.tint,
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
  required: {
    color: C.danger,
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
  row: {
    flexDirection: "row",
    gap: 12,
  },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  catPillActive: {
    backgroundColor: C.tint,
    borderColor: C.tint,
  },
  catPillText: {
    fontSize: 13,
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
  },
  catPillTextActive: {
    color: "#fff",
  },
});
