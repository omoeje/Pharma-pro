export type Role = "seller" | "admin" | "super_admin";

export interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  password?: string;
  role: Role;
  token?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: "Drug" | "Non-Drug";
  stock: number;
  minThreshold: number;
  price: number;
}

export interface Sale {
  id: string;
  date: string;
  amount: number;
  items: number;
  customerName: string;
  sellerName: string;
}

export interface AuditLog {
  action: string;
  item: string;
  quantity?: number;
  timestamp: Date;
}
