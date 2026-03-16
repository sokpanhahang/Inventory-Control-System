import type {
  Material,
  CreateMaterialRequest,
  Transaction,
  CreateTransactionRequest,
} from "./types";

const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "";
const BASE = `${domain && !domain.startsWith("http") ? `https://${domain}` : domain}/api`;

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error ?? `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

export function getMaterials(): Promise<Material[]> {
  return request<Material[]>("/materials");
}

export function getMaterial(id: number): Promise<Material> {
  return request<Material>(`/materials/${id}`);
}

export function createMaterial(data: CreateMaterialRequest): Promise<Material> {
  return request<Material>("/materials", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateMaterial(id: number, data: Partial<CreateMaterialRequest> & { imageBase64?: string | null }): Promise<Material> {
  return request<Material>(`/materials/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteMaterial(id: number): Promise<void> {
  return request<void>(`/materials/${id}`, { method: "DELETE" });
}

export function getTransactions(materialId?: number, limit?: number): Promise<Transaction[]> {
  const params = new URLSearchParams();
  if (materialId !== undefined) params.set("materialId", String(materialId));
  if (limit !== undefined) params.set("limit", String(limit));
  const qs = params.toString();
  return request<Transaction[]>(`/transactions${qs ? "?" + qs : ""}`);
}

export function createTransaction(data: CreateTransactionRequest): Promise<Transaction> {
  return request<Transaction>("/transactions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
