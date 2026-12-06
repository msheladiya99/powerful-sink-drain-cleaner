import { FormState, RuntimeRazorpayConfig, UPI_PRICE } from "./orderTypes";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, callback: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

export interface RazorpayServerStatus {
  configured: boolean;
  hasKeyIdOnly: boolean;
  keyId: string | null;
  mode: "live" | "test" | null;
  hasStaticPaymentLink: boolean;
  paymentLink: string | null;
  apiAvailable: boolean;
}

export interface RazorpayCreateResult {
  ok: boolean;
  keyId?: string;
  amount?: number;
  currency?: string;
  referenceId?: string;
  razorpayOrderId?: string;
  paymentLinkId?: string | null;
  paymentLinkUrl?: string | null;
  error?: string;
  code?: string;
}

export interface RazorpayVerifyResult {
  verified: boolean;
  paymentId?: string;
  orderId?: string | null;
  paymentLinkId?: string | null;
  referenceId?: string | null;
  method?: string;
  vpa?: string | null;
  utrNumber?: string | null;
  amountPaid?: number;
  error?: string;
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function fetchRazorpayStatus(): Promise<RazorpayServerStatus> {
  try {
    const res = await fetch("/api/razorpay-status", {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("application/json")) {
      return {
        configured: false,
        hasKeyIdOnly: false,
        keyId: null,
        mode: null,
        hasStaticPaymentLink: false,
        paymentLink: null,
        apiAvailable: false,
      };
    }
    const data = await res.json();
    return {
      configured: Boolean(data.configured),
      hasKeyIdOnly: Boolean(data.hasKeyIdOnly),
      keyId: data.keyId || null,
      mode: data.mode || null,
      hasStaticPaymentLink: Boolean(data.hasStaticPaymentLink),
      paymentLink: data.paymentLink || null,
      apiAvailable: true,
    };
  } catch {
    return {
      configured: false,
      hasKeyIdOnly: false,
      keyId: null,
      mode: null,
      hasStaticPaymentLink: false,
      paymentLink: null,
      apiAvailable: false,
    };
  }
}

export async function createRazorpaySession(params: {
  orderReferenceId: string;
  customer: FormState;
  callbackUrl: string;
  runtimeConfig?: RuntimeRazorpayConfig;
}): Promise<RazorpayCreateResult> {
  try {
    const res = await fetch("/api/razorpay-create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderReferenceId: params.orderReferenceId,
        customer: params.customer,
        callbackUrl: params.callbackUrl,
        customKeyId: params.runtimeConfig?.keyId || undefined,
        customKeySecret: params.runtimeConfig?.keySecret || undefined,
      }),
    });

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return {
        ok: false,
        code: "API_UNAVAILABLE",
        error: "Serverless API route is only active on Vercel deployment.",
      };
    }

    const data = await res.json();
    return data as RazorpayCreateResult;
  } catch (err) {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      error: err instanceof Error ? err.message : "Could not reach Razorpay API endpoint.",
    };
  }
}

export async function verifyRazorpayPayment(params: {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
  razorpay_payment_link_id?: string;
  razorpay_payment_link_reference_id?: string;
  razorpay_payment_link_status?: string;
  runtimeConfig?: RuntimeRazorpayConfig;
}): Promise<RazorpayVerifyResult> {
  try {
    const res = await fetch("/api/razorpay-verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...params,
        customKeyId: params.runtimeConfig?.keyId || undefined,
        customKeySecret: params.runtimeConfig?.keySecret || undefined,
      }),
    });

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return {
        verified: Boolean(params.razorpay_payment_id),
        paymentId: params.razorpay_payment_id,
        orderId: params.razorpay_order_id || null,
        paymentLinkId: params.razorpay_payment_link_id || null,
        referenceId: params.razorpay_payment_link_reference_id || null,
        method: "upi",
      };
    }

    const data = await res.json();
    return data as RazorpayVerifyResult;
  } catch {
    return {
      verified: false,
      error: "Unable to verify payment signature.",
    };
  }
}

export async function openRazorpayStandardCheckout(params: {
  keyId: string;
  razorpayOrderId?: string;
  orderReferenceId: string;
  customer: FormState;
  onSuccess: (response: {
    razorpay_payment_id: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
  }) => void;
  onDismiss: () => void;
  onError: (description: string) => void;
}): Promise<boolean> {
  const loaded = await loadRazorpayCheckoutScript();
  if (!loaded || !window.Razorpay) {
    params.onError("Failed to load Razorpay Checkout SDK. Please check your internet connection or use the Direct Razorpay Payment Link.");
    return false;
  }

  const options: Record<string, unknown> = {
    key: params.keyId,
    amount: UPI_PRICE * 100, // ₹539.00 = 53900 paise (10% OFF)
    currency: "INR",
    name: "Shopryt",
    description: "Powerful Sink & Drain Cleaner - Buy 1 Get 3 Free (10% Off)",
    image: `${window.location.origin}/images/logo.png`,
    ...(params.razorpayOrderId ? { order_id: params.razorpayOrderId } : {}),
    prefill: {
      name: params.customer.name,
      contact: `+91${params.customer.phone}`,
    },
    notes: {
      store_order_id: params.orderReferenceId,
      address: `${params.customer.address1}, ${params.customer.city}, ${params.customer.state} - ${params.customer.pincode}`,
    },
    theme: {
      color: "#005295",
    },
    config: {
      display: {
        blocks: {
          utib: {
            name: "UPI - Instant 10% OFF Applied",
            instruments: [{ method: "upi" }],
          },
        },
        sequence: ["block.utib"],
        preferences: {
          show_default_blocks: true,
        },
      },
    },
    modal: {
      ondismiss: () => {
        params.onDismiss();
      },
    },
    handler: (response: Record<string, string>) => {
      params.onSuccess({
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_order_id: response.razorpay_order_id,
        razorpay_signature: response.razorpay_signature,
      });
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", (resp: Record<string, unknown>) => {
    const errObj = (resp?.error || {}) as Record<string, string>;
    params.onError(errObj.description || "Payment was declined or cancelled. Please retry.");
  });
  rzp.open();
  return true;
}
