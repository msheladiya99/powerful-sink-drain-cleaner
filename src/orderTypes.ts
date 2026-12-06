export type PaymentMethod = "cod" | "upi";

export type FormKey = "phone" | "name" | "address1" | "address2" | "pincode" | "city" | "state";
export type FormState = Record<FormKey, string>;
export type FormErrors = Partial<Record<FormKey, string>>;

export interface PlacedOrder {
  orderId: string;
  createdAt: string;
  orderedDateLabel: string;
  readyDateLabel: string;
  deliveredDateLabel: string;
  paymentMethod: PaymentMethod;
  mrp: number;
  productDiscount: number;
  upiDiscount: number;
  finalAmount: number;
  upiApp?: string;
  upiId?: string;
  utrNumber?: string;
  customer: FormState;
}

export const MRP_PRICE = 999;
export const COD_PRICE = 599;
export const PRODUCT_DISCOUNT = MRP_PRICE - COD_PRICE; // 400
export const UPI_DISCOUNT_PERCENT = 10;
export const UPI_DISCOUNT_AMOUNT = Math.round((COD_PRICE * UPI_DISCOUNT_PERCENT) / 100); // 60
export const UPI_PRICE = COD_PRICE - UPI_DISCOUNT_AMOUNT; // 539

export const MERCHANT_UPI_ID = import.meta.env.VITE_UPI_ID || "shopryt@upi";
export const MERCHANT_NAME = import.meta.env.VITE_MERCHANT_NAME || "Shopryt Store";

const STORAGE_KEY = "shopryt_orders_v1";

export function loadPlacedOrders(): PlacedOrder[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePlacedOrder(order: PlacedOrder): PlacedOrder[] {
  const existing = loadPlacedOrders();
  const updated = [order, ...existing];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}
