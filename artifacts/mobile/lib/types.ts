export interface Material {
  id: number;
  name: string;
  description?: string;
  unit: string;
  currentStock: number;
  minStock: number;
  category?: string;
  imageBase64?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMaterialRequest {
  name: string;
  description?: string;
  unit: string;
  currentStock: number;
  minStock: number;
  category?: string;
  imageBase64?: string;
}

export interface Transaction {
  id: number;
  materialId: number;
  materialName: string;
  type: "in" | "out";
  quantity: number;
  note?: string;
  createdAt: string;
}

export interface CreateTransactionRequest {
  materialId: number;
  type: "in" | "out";
  quantity: number;
  note?: string;
}
