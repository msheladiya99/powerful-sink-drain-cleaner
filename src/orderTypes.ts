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
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  razorpayPaymentLinkId?: string;
  customer: FormState;
}

export interface PendingCheckoutSession {
  orderId: string;
  customer: FormState;
  savedAt: number;
}

export const MRP_PRICE = 999;
export const COD_PRICE = 599;
export const PRODUCT_DISCOUNT = MRP_PRICE - COD_PRICE; // 400
export const UPI_DISCOUNT_PERCENT = 10;
export const UPI_DISCOUNT_AMOUNT = Math.round((COD_PRICE * UPI_DISCOUNT_PERCENT) / 100); // 60
export const UPI_PRICE = COD_PRICE - UPI_DISCOUNT_AMOUNT; // 539

export const ENV_RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || "";
export const ENV_RAZORPAY_PAYMENT_LINK = import.meta.env.VITE_RAZORPAY_PAYMENT_LINK || "";

const STORAGE_KEY = "shopryt_orders_v1";
const PENDING_CHECKOUT_KEY = "shopryt_pending_checkout_v1";
const RUNTIME_RZP_CONFIG_KEY = "shopryt_rzp_config_v1";

export interface RuntimeRazorpayConfig {
  keyId: string;
  keySecret: string;
  paymentLinkUrl: string;
}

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
  const deduped = existing.filter(
    (item) =>
      item.orderId !== order.orderId &&
      (!order.razorpayPaymentId || item.razorpayPaymentId !== order.razorpayPaymentId)
  );
  const updated = [order, ...deduped];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function savePendingCheckout(session: PendingCheckoutSession) {
  try {
    window.localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function loadPendingCheckout(): PendingCheckoutSession | null {
  try {
    const raw = window.localStorage.getItem(PENDING_CHECKOUT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingCheckoutSession;
  } catch {
    return null;
  }
}

export function clearPendingCheckout() {
  try {
    window.localStorage.removeItem(PENDING_CHECKOUT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadRuntimeRazorpayConfig(): RuntimeRazorpayConfig {
  try {
    const raw = window.localStorage.getItem(RUNTIME_RZP_CONFIG_KEY);
    if (!raw) {
      return {
        keyId: ENV_RAZORPAY_KEY_ID,
        keySecret: "",
        paymentLinkUrl: ENV_RAZORPAY_PAYMENT_LINK,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      keyId: parsed.keyId || ENV_RAZORPAY_KEY_ID || "",
      keySecret: parsed.keySecret || "",
      paymentLinkUrl: parsed.paymentLinkUrl || ENV_RAZORPAY_PAYMENT_LINK || "",
    };
  } catch {
    return {
      keyId: ENV_RAZORPAY_KEY_ID,
      keySecret: "",
      paymentLinkUrl: ENV_RAZORPAY_PAYMENT_LINK,
    };
  }
}

export function saveRuntimeRazorpayConfig(config: RuntimeRazorpayConfig) {
  try {
    window.localStorage.setItem(RUNTIME_RZP_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}
