import { FormEvent, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { FieldIcon, FieldIconName } from "./icons";
import {
  clearPendingCheckout,
  COD_PRICE,
  FormErrors,
  FormKey,
  FormState,
  loadRuntimeRazorpayConfig,
  MRP_PRICE,
  PaymentMethod,
  PlacedOrder,
  PRODUCT_DISCOUNT,
  RuntimeRazorpayConfig,
  savePendingCheckout,
  saveRuntimeRazorpayConfig,
  UPI_DISCOUNT_AMOUNT,
  UPI_DISCOUNT_PERCENT,
  UPI_PRICE,
} from "./orderTypes";
import {
  createRazorpaySession,
  fetchRazorpayStatus,
  loadRazorpayCheckoutScript,
  openRazorpayStandardCheckout,
  RazorpayServerStatus,
  verifyRazorpayPayment,
} from "./razorpayClient";

interface DeliveryDates {
  ordered: string;
  ready: string;
  delivered: string;
}

interface CheckoutModalProps {
  productImage: string;
  paymentIconsImage: string;
  deliveryDates: DeliveryDates;
  initialConfirmedOrder?: PlacedOrder | null;
  onClose: () => void;
  onOrderPlaced: (order: PlacedOrder) => void;
  onOpenMyOrders: () => void;
}

const initialForm: FormState = {
  phone: "",
  name: "",
  address1: "",
  address2: "",
  pincode: "",
  city: "",
  state: "",
};

function generateOrderId() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `SR-${num}`;
}

function formatTimestamp(date: Date) {
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CheckoutModal({
  productImage,
  paymentIconsImage,
  deliveryDates,
  initialConfirmedOrder = null,
  onClose,
  onOrderPlaced,
  onOpenMyOrders,
}: CheckoutModalProps) {
  const [step, setStep] = useState<"address" | "razorpay" | "confirmed">(
    initialConfirmedOrder ? "confirmed" : "address"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [form, setForm] = useState<FormState>(
    initialConfirmedOrder ? initialConfirmedOrder.customer : initialForm
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [pincodeStatus, setPincodeStatus] = useState<"idle" | "loading" | "verified" | "manual">("idle");
  const [submitting, setSubmitting] = useState(false);
  const [submittingMessage, setSubmittingMessage] = useState("");

  const [pendingOrderId] = useState(() => initialConfirmedOrder?.orderId || generateOrderId());
  const [serverStatus, setServerStatus] = useState<RazorpayServerStatus | null>(null);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeRazorpayConfig>(() =>
    loadRuntimeRazorpayConfig()
  );
  const [showGatewayConfig, setShowGatewayConfig] = useState(false);

  // Active Razorpay session details
  const [activeKeyId, setActiveKeyId] = useState("");
  const [activeRzpOrderId, setActiveRzpOrderId] = useState<string | undefined>(undefined);
  const [activePaymentLinkUrl, setActivePaymentLinkUrl] = useState<string | null>(null);
  const [linkQrDataUrl, setLinkQrDataUrl] = useState("");
  const [rzpError, setRzpError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOrder, setCopiedOrder] = useState(false);

  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrder | null>(initialConfirmedOrder);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    loadRazorpayCheckoutScript();
    fetchRazorpayStatus().then((status) => {
      setServerStatus(status);
      if (status.keyId) {
        setActiveKeyId(status.keyId);
      }
      if (status.paymentLink) {
        setActivePaymentLinkUrl(status.paymentLink);
      }
    });
  }, []);

  useEffect(() => {
    if (!activePaymentLinkUrl) {
      setLinkQrDataUrl("");
      return;
    }
    QRCode.toDataURL(activePaymentLinkUrl, {
      width: 190,
      margin: 1,
      color: { dark: "#005295", light: "#ffffff" },
    })
      .then((url) => setLinkQrDataUrl(url))
      .catch(() => setLinkQrDataUrl(""));
  }, [activePaymentLinkUrl]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  // Real India Post Pincode auto-lookup
  useEffect(() => {
    if (form.pincode.length !== 6) {
      setPincodeStatus("idle");
      return;
    }

    let cancelled = false;
    setPincodeStatus("loading");

    fetch(`https://api.postalpincode.in/pincode/${form.pincode}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const postOffice = data?.[0]?.PostOffice?.[0];
        if (data?.[0]?.Status === "Success" && postOffice) {
          setForm((curr) => ({
            ...curr,
            city: postOffice.District || postOffice.Block || curr.city,
            state: postOffice.State || curr.state,
          }));
          setErrors((curr) => ({ ...curr, city: undefined, state: undefined, pincode: undefined }));
          setPincodeStatus("verified");
        } else {
          setPincodeStatus("manual");
        }
      })
      .catch(() => {
        if (!cancelled) setPincodeStatus("manual");
      });

    return () => {
      cancelled = true;
    };
  }, [form.pincode]);

  const updateField = (key: FormKey, value: string) => {
    let nextValue = value;
    if (key === "phone") nextValue = value.replace(/\D/g, "").slice(0, 10);
    if (key === "pincode") nextValue = value.replace(/\D/g, "").slice(0, 6);

    setForm((current) => ({ ...current, [key]: nextValue }));
    if (errors[key]) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const validateAddress = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (form.name.trim().length < 2) {
      nextErrors.name = "Please enter your full name.";
    }
    if (form.address1.trim().length < 5) {
      nextErrors.address1 = "Please enter your house/flat no. & full street address.";
    }
    if (!/^\d{6}$/.test(form.pincode)) {
      nextErrors.pincode = "Enter a valid 6-digit pincode.";
    }
    if (!form.city.trim()) {
      nextErrors.city = "Please enter your city.";
    }
    if (!form.state.trim()) {
      nextErrors.state = "Please enter your state.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const finalizeOrder = (
    method: PaymentMethod,
    extra?: {
      upiApp?: string;
      upiId?: string;
      utrNumber?: string;
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpayPaymentLinkId?: string;
    }
  ) => {
    const isUpi = method === "upi";
    const order: PlacedOrder = {
      orderId: pendingOrderId,
      createdAt: formatTimestamp(new Date()),
      orderedDateLabel: deliveryDates.ordered,
      readyDateLabel: deliveryDates.ready,
      deliveredDateLabel: deliveryDates.delivered,
      paymentMethod: method,
      mrp: MRP_PRICE,
      productDiscount: PRODUCT_DISCOUNT,
      upiDiscount: isUpi ? UPI_DISCOUNT_AMOUNT : 0,
      finalAmount: isUpi ? UPI_PRICE : COD_PRICE,
      upiApp: extra?.upiApp,
      upiId: extra?.upiId,
      utrNumber: extra?.utrNumber,
      razorpayPaymentId: extra?.razorpayPaymentId,
      razorpayOrderId: extra?.razorpayOrderId,
      razorpayPaymentLinkId: extra?.razorpayPaymentLinkId,
      customer: { ...form },
    };

    clearPendingCheckout();
    onOrderPlaced(order);
    setConfirmedOrder(order);
    setSubmitting(false);
    setSubmittingMessage("");
    setStep("confirmed");
  };

  const launchCheckoutPopup = async (keyIdToUse: string, rzpOrderIdToUse?: string, cfg?: RuntimeRazorpayConfig) => {
    setRzpError("");
    await openRazorpayStandardCheckout({
      keyId: keyIdToUse,
      razorpayOrderId: rzpOrderIdToUse,
      orderReferenceId: pendingOrderId,
      customer: form,
      onSuccess: async (response) => {
        setSubmitting(true);
        setSubmittingMessage("Verifying Razorpay payment signature...");

        if (response.razorpay_order_id && response.razorpay_signature) {
          const verification = await verifyRazorpayPayment({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
            runtimeConfig: cfg || runtimeConfig,
          });

          if (!verification.verified) {
            setSubmitting(false);
            setSubmittingMessage("");
            setRzpError(verification.error || "Payment verification failed. Please contact support with Payment ID: " + response.razorpay_payment_id);
            return;
          }

          finalizeOrder("upi", {
            upiApp: "Razorpay UPI",
            upiId: verification.vpa || undefined,
            utrNumber: verification.utrNumber || undefined,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
          });
        } else {
          // Client-key mode without server order_id
          finalizeOrder("upi", {
            upiApp: "Razorpay UPI",
            razorpayPaymentId: response.razorpay_payment_id,
          });
        }
      },
      onDismiss: () => {
        setSubmitting(false);
        setSubmittingMessage("");
      },
      onError: (description) => {
        setSubmitting(false);
        setSubmittingMessage("");
        setRzpError(description);
      },
    });
  };

  const initiateRazorpayFlow = async (overrideConfig?: RuntimeRazorpayConfig) => {
    const cfg = overrideConfig || runtimeConfig;
    setRzpError("");
    savePendingCheckout({
      orderId: pendingOrderId,
      customer: { ...form },
      savedAt: Date.now(),
    });

    setSubmitting(true);
    setSubmittingMessage("Connecting to Razorpay Secure Gateway...");

    const callbackUrl = `${window.location.origin}${window.location.pathname}`;
    const createRes = await createRazorpaySession({
      orderReferenceId: pendingOrderId,
      customer: form,
      callbackUrl,
      runtimeConfig: cfg,
    });

    if (createRes.ok && createRes.keyId) {
      setActiveKeyId(createRes.keyId);
      setActiveRzpOrderId(createRes.razorpayOrderId);
      if (createRes.paymentLinkUrl) {
        setActivePaymentLinkUrl(createRes.paymentLinkUrl);
      }
      setShowGatewayConfig(false);
      setSubmitting(false);
      setSubmittingMessage("");
      setStep("razorpay");

      await launchCheckoutPopup(createRes.keyId, createRes.razorpayOrderId, cfg);
      return;
    }

    // Fallback 1: Client Key ID available (e.g. VITE_RAZORPAY_KEY_ID or entered Key ID)
    const fallbackKeyId = serverStatus?.keyId || cfg.keyId.trim();
    const fallbackLink = serverStatus?.paymentLink || cfg.paymentLinkUrl.trim();

    if (fallbackKeyId) {
      setActiveKeyId(fallbackKeyId);
      setActiveRzpOrderId(undefined);
      if (fallbackLink) setActivePaymentLinkUrl(fallbackLink);
      setShowGatewayConfig(false);
      setSubmitting(false);
      setSubmittingMessage("");
      setStep("razorpay");

      await launchCheckoutPopup(fallbackKeyId, undefined, cfg);
      return;
    }

    // Fallback 2: Direct Razorpay Payment Link URL configured
    if (fallbackLink && /^https?:\/\//i.test(fallbackLink)) {
      setActivePaymentLinkUrl(fallbackLink);
      setShowGatewayConfig(false);
      setSubmitting(false);
      setSubmittingMessage("");
      setStep("razorpay");
      window.location.href = fallbackLink;
      return;
    }

    // Credentials not configured yet -> Open Razorpay step with direct credential input
    setSubmitting(false);
    setSubmittingMessage("");
    setShowGatewayConfig(true);
    if (createRes.error && createRes.code !== "RAZORPAY_NOT_CONFIGURED" && createRes.code !== "API_UNAVAILABLE") {
      setRzpError(createRes.error);
    }
    setStep("razorpay");
  };

  const triggerOrderFlow = (method: PaymentMethod) => {
    if (submitting) return;
    setPaymentMethod(method);
    if (!validateAddress()) return;

    if (method === "cod") {
      setSubmitting(true);
      setSubmittingMessage("Confirming your Cash on Delivery order...");
      window.setTimeout(() => {
        finalizeOrder("cod");
      }, 1100);
    } else {
      void initiateRazorpayFlow();
    }
  };

  const handleAddressSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    triggerOrderFlow(paymentMethod);
  };

  const handleSaveAndConnectRazorpay = () => {
    const trimmed: RuntimeRazorpayConfig = {
      keyId: runtimeConfig.keyId.trim(),
      keySecret: runtimeConfig.keySecret.trim(),
      paymentLinkUrl: runtimeConfig.paymentLinkUrl.trim(),
    };

    if (!trimmed.keyId && !trimmed.paymentLinkUrl) {
      setRzpError("Please enter your Razorpay Key ID (rzp_live_... or rzp_test_...) or a Razorpay Payment Link URL.");
      return;
    }

    saveRuntimeRazorpayConfig(trimmed);
    setRuntimeConfig(trimmed);
    void initiateRazorpayFlow(trimmed);
  };

  const handleOpenDirectPaymentLink = () => {
    if (!activePaymentLinkUrl) return;
    savePendingCheckout({
      orderId: pendingOrderId,
      customer: { ...form },
      savedAt: Date.now(),
    });
    window.location.href = activePaymentLinkUrl;
  };

  const handleSwitchToCod = () => {
    if (submitting) return;
    setPaymentMethod("cod");
    setSubmitting(true);
    setSubmittingMessage("Switching & confirming Cash on Delivery order...");
    window.setTimeout(() => {
      finalizeOrder("cod");
    }, 1000);
  };

  const copyPaymentLink = () => {
    if (!activePaymentLinkUrl) return;
    navigator.clipboard?.writeText(activePaymentLinkUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyOrderId = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedOrder(true);
    window.setTimeout(() => setCopiedOrder(false), 2000);
  };

  const formFields: Array<{
    key: FormKey;
    label: string;
    placeholder: string;
    icon: FieldIconName;
    required?: boolean;
    inputMode?: "numeric" | "text";
  }> = [
    { key: "phone", label: "Phone No.", placeholder: "10-Digit Mobile Number", icon: "phone", required: true, inputMode: "numeric" },
    { key: "name", label: "Full Name", placeholder: "Full Name", icon: "user", required: true },
    {
      key: "address1",
      label: "Address1",
      placeholder: "Full Address - House No. & Colony/Apartment",
      icon: "pin",
      required: true,
    },
    {
      key: "address2",
      label: "Address 2",
      placeholder: "Nearby Landmark / School / Shop (Optional)",
      icon: "home",
    },
    { key: "pincode", label: "Pincode", placeholder: "6-Digit Pincode", icon: "mail", required: true, inputMode: "numeric" },
    { key: "city", label: "City", placeholder: "City / District", icon: "city", required: true },
    { key: "state", label: "State", placeholder: "State", icon: "state", required: true },
  ];

  const isUpiSelected = paymentMethod === "upi";
  const activePrice = isUpiSelected ? UPI_PRICE : COD_PRICE;
  const totalSaving = isUpiSelected ? PRODUCT_DISCOUNT + UPI_DISCOUNT_AMOUNT : PRODUCT_DISCOUNT;
  const isGatewayReady = Boolean(activeKeyId || activePaymentLinkUrl || serverStatus?.configured);

  return (
    <div className="checkout-modal" role="dialog" aria-modal="true" aria-label="Checkout">
      <div className="checkout-dialog">
        {submitting && (
          <div className="processing-overlay" aria-live="assertive">
            <div className="processing-card">
              <div className="processing-spinner" />
              <p>{submittingMessage}</p>
              <span>Please do not close or press back</span>
            </div>
          </div>
        )}
        <div className="checkout-body" ref={bodyRef}>
          {step === "confirmed" && confirmedOrder ? (
            <div className="order-receipt">
              <div className="receipt-topbar">
                <span className="receipt-brand">✓ Official Order Receipt</span>
                <button className="receipt-close-btn" type="button" aria-label="Close" onClick={onClose}>
                  ×
                </button>
              </div>

              <div className="receipt-hero">
                <div className="receipt-check-circle">✓</div>
                <h2>Order Placed Successfully!</h2>
                <p>
                  Thank you, <strong>{confirmedOrder.customer.name}</strong>! Your order is confirmed and being prepared for dispatch.
                </p>

                <div className="receipt-order-meta">
                  <div className="receipt-id-pill">
                    <span>Order ID: <strong>#{confirmedOrder.orderId}</strong></span>
                    <button type="button" onClick={() => copyOrderId(confirmedOrder.orderId)}>
                      {copiedOrder ? "Copied ✓" : "Copy"}
                    </button>
                  </div>
                  <span className="receipt-timestamp">Placed on {confirmedOrder.createdAt}</span>
                </div>

                {confirmedOrder.paymentMethod === "upi" ? (
                  <div className="receipt-payment-banner paid">
                    <div className="payment-banner-title">✓ RAZORPAY / UPI PAYMENT VERIFIED (10% OFF)</div>
                    <div className="payment-banner-sub">
                      Paid <strong>₹{confirmedOrder.finalAmount}.00</strong>
                      {confirmedOrder.upiId ? ` (${confirmedOrder.upiId})` : ""} • Amount Due on Delivery: <strong>₹0.00</strong>
                    </div>
                    {confirmedOrder.razorpayPaymentId && (
                      <div className="payment-banner-utr">
                        Razorpay Payment ID: {confirmedOrder.razorpayPaymentId}
                      </div>
                    )}
                    {confirmedOrder.utrNumber && (
                      <div className="payment-banner-utr">Bank RRN / UTR: {confirmedOrder.utrNumber}</div>
                    )}
                  </div>
                ) : (
                  <div className="receipt-payment-banner cod">
                    <div className="payment-banner-title">🚚 CASH ON DELIVERY (FULL PAYMENT)</div>
                    <div className="payment-banner-sub">
                      Pay <strong>₹{confirmedOrder.finalAmount}.00</strong> in cash or UPI at your doorstep upon delivery.
                    </div>
                  </div>
                )}
              </div>

              <div className="receipt-section">
                <h4 className="receipt-section-title">Live Delivery Schedule</h4>
                <div className="receipt-tracker">
                  <div className="tracker-step done">
                    <div className="tracker-dot">✓</div>
                    <div className="tracker-info">
                      <strong>Order Confirmed</strong>
                      <span>{confirmedOrder.orderedDateLabel} (Today)</span>
                    </div>
                  </div>
                  <div className="tracker-step">
                    <div className="tracker-dot">2</div>
                    <div className="tracker-info">
                      <strong>Packed &amp; Ready</strong>
                      <span>{confirmedOrder.readyDateLabel}</span>
                    </div>
                  </div>
                  <div className="tracker-step">
                    <div className="tracker-dot">3</div>
                    <div className="tracker-info">
                      <strong>Expected Delivery</strong>
                      <span>{confirmedOrder.deliveredDateLabel}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="receipt-section">
                <h4 className="receipt-section-title">Order &amp; Payment Summary</h4>
                <div className="receipt-item-row">
                  <img src={productImage} alt="Powerful Sink & Drain Cleaner" />
                  <div className="receipt-item-details">
                    <strong>Powerful Sink &amp; Drain Cleaner</strong>
                    <span>Offer Pack: Buy 1 Get 3 Free (Total 4 Units)</span>
                    <b>₹{confirmedOrder.finalAmount}.00</b>
                  </div>
                </div>

                <div className="receipt-bill-rows">
                  <div className="bill-line">
                    <span>Item MRP (Incl. of taxes)</span>
                    <span>₹{confirmedOrder.mrp}.00</span>
                  </div>
                  <div className="bill-line discount">
                    <span>Product Offer Discount (40% OFF)</span>
                    <span>- ₹{confirmedOrder.productDiscount}.00</span>
                  </div>
                  {confirmedOrder.paymentMethod === "upi" && (
                    <div className="bill-line discount">
                      <span>UPI / Razorpay Instant Discount ({UPI_DISCOUNT_PERCENT}% OFF)</span>
                      <span>- ₹{confirmedOrder.upiDiscount}.00</span>
                    </div>
                  )}
                  <div className="bill-line">
                    <span>Shipping &amp; Handling</span>
                    <span className="free-tag">FREE</span>
                  </div>
                  <div className="bill-line total">
                    <span>
                      {confirmedOrder.paymentMethod === "upi"
                        ? "Total Paid via Razorpay"
                        : "Total Payable on Delivery (COD)"}
                    </span>
                    <span>₹{confirmedOrder.finalAmount}.00</span>
                  </div>
                </div>
              </div>

              <div className="receipt-section">
                <h4 className="receipt-section-title">Delivery Address</h4>
                <div className="receipt-address-box">
                  <strong>{confirmedOrder.customer.name}</strong>
                  <span>Mobile: +91 {confirmedOrder.customer.phone}</span>
                  <span>
                    {confirmedOrder.customer.address1}
                    {confirmedOrder.customer.address2 ? `, ${confirmedOrder.customer.address2}` : ""}
                  </span>
                  <span>
                    {confirmedOrder.customer.city}, {confirmedOrder.customer.state} - {confirmedOrder.customer.pincode}
                  </span>
                </div>
              </div>

              <div className="receipt-actions">
                <button type="button" className="receipt-secondary-btn" onClick={() => window.print()}>
                  🖨️ Print / Save Receipt
                </button>
                <button type="button" className="receipt-secondary-btn" onClick={onOpenMyOrders}>
                  📦 View My Orders
                </button>
              </div>

              <button type="button" className="continue-button" onClick={onClose}>
                Continue Shopping
              </button>
            </div>
          ) : step === "razorpay" ? (
            <div className="upi-step-wrap">
              <div className="upi-header">
                <button type="button" className="upi-back-btn" onClick={() => setStep("address")}>
                  ← Back
                </button>
                <span className="upi-header-title">🔒 Razorpay Secure UPI</span>
                <button type="button" className="form-close-button upi-close" aria-label="Close" onClick={onClose}>
                  ×
                </button>
              </div>

              <div className="upi-amount-banner">
                <div className="upi-amount-row">
                  <div>
                    <span className="upi-pay-label">Razorpay Payable (10% OFF)</span>
                    <div className="upi-pay-figures">
                      <strong>₹{UPI_PRICE}.00</strong>
                      <del>₹{COD_PRICE}.00</del>
                    </div>
                  </div>
                  <div className="upi-timer-pill">
                    {activeKeyId?.startsWith("rzp_live_") ? "🟢 LIVE" : "🔒 SECURE"}
                  </div>
                </div>
                <div className="upi-saving-note">
                  🎉 Extra ₹{UPI_DISCOUNT_AMOUNT} Instant UPI Discount Applied • Order #{pendingOrderId}
                </div>
              </div>

              <div className="upi-body-inner">
                {rzpError && <p className="upi-error-msg">{rzpError}</p>}

                {isGatewayReady && !showGatewayConfig ? (
                  <div className="rzp-live-actions">
                    {activeKeyId && (
                      <button
                        type="button"
                        className="upi-confirm-btn"
                        onClick={() => void launchCheckoutPopup(activeKeyId, activeRzpOrderId)}
                      >
                        ⚡ Pay ₹{UPI_PRICE}.00 via Razorpay UPI (GPay / PhonePe / Paytm)
                      </button>
                    )}

                    {activePaymentLinkUrl && (
                      <div className="rzp-link-card">
                        <div className="rzp-link-badge">Direct Razorpay Payment Link</div>
                        {linkQrDataUrl && (
                          <div className="upi-qr-frame">
                            <img src={linkQrDataUrl} alt="Razorpay Payment Link QR" />
                          </div>
                        )}
                        <p className="upi-qr-caption">
                          Tap below or scan QR to open your direct Razorpay payment page (₹{UPI_PRICE}.00)
                        </p>

                        <button
                          type="button"
                          className="rzp-direct-link-btn"
                          onClick={handleOpenDirectPaymentLink}
                        >
                          Open Razorpay Payment Link - ₹{UPI_PRICE}.00 ↗
                        </button>

                        <div className="upi-merchant-row">
                          <span className="rzp-url-truncate">{activePaymentLinkUrl}</span>
                          <button type="button" onClick={copyPaymentLink}>
                            {copiedLink ? "Copied ✓" : "Copy Link"}
                          </button>
                        </div>
                      </div>
                    )}

                    {!serverStatus?.configured && (
                      <button
                        type="button"
                        className="rzp-edit-keys-link"
                        onClick={() => setShowGatewayConfig(true)}
                      >
                        ⚙️ Update Razorpay Key ID / Token
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rzp-config-card">
                    <div className="rzp-config-header">
                      <strong>🔑 Connect Razorpay ID &amp; Secret</strong>
                      <span>
                        Enter your Razorpay API credentials below (or set <code>RAZORPAY_KEY_ID</code> &amp;{" "}
                        <code>RAZORPAY_KEY_SECRET</code> in Vercel Environment Variables).
                      </span>
                    </div>

                    <div className="rzp-config-field">
                      <label>Razorpay Key ID *</label>
                      <input
                        type="text"
                        placeholder="rzp_live_xxxxxxxxxxxxxx or rzp_test_..."
                        value={runtimeConfig.keyId}
                        onChange={(e) => {
                          setRuntimeConfig((prev) => ({ ...prev, keyId: e.target.value }));
                          setRzpError("");
                        }}
                      />
                    </div>

                    <div className="rzp-config-field">
                      <label>Razorpay Key Secret (Token)</label>
                      <input
                        type="password"
                        placeholder="Enter Razorpay Key Secret"
                        value={runtimeConfig.keySecret}
                        onChange={(e) => {
                          setRuntimeConfig((prev) => ({ ...prev, keySecret: e.target.value }));
                          setRzpError("");
                        }}
                      />
                    </div>

                    <div className="rzp-config-divider">
                      <span>OR DIRECT PAYMENT LINK</span>
                    </div>

                    <div className="rzp-config-field">
                      <label>Razorpay Payment Link URL (Optional)</label>
                      <input
                        type="url"
                        placeholder="https://rzp.io/l/..."
                        value={runtimeConfig.paymentLinkUrl}
                        onChange={(e) => {
                          setRuntimeConfig((prev) => ({ ...prev, paymentLinkUrl: e.target.value }));
                          setRzpError("");
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className="upi-confirm-btn"
                      onClick={handleSaveAndConnectRazorpay}
                    >
                      Save &amp; Pay ₹{UPI_PRICE}.00 via Razorpay
                    </button>
                  </div>
                )}

                <button type="button" className="switch-cod-link" onClick={handleSwitchToCod}>
                  Prefer paying on delivery? Place Cash on Delivery Order (Full Payment ₹{COD_PRICE})
                </button>
              </div>
            </div>
          ) : (
            <form autoComplete="off" onSubmit={handleAddressSubmit}>
              <div className="shipping-banner">
                <span>👉Please Enter your Full and Correct Delivery Address</span>
                <button type="button" className="form-close-button" aria-label="Close checkout" onClick={onClose}>
                  ×
                </button>
              </div>

              <div className="saving-banner">
                {isUpiSelected
                  ? `🎉 You're saving ₹${totalSaving} (Extra 10% UPI Off) 🎉!`
                  : `🎉 You're saving ₹${totalSaving} 🎉!`}
              </div>

              <div className="checkout-product">
                <div className="checkout-product-image">
                  <img src={productImage} alt="Product" />
                </div>
                <div className="checkout-product-info">
                  <h6>
                    <strong>Powerful Sink &amp; Drain Cle...</strong>
                  </h6>
                  <div className="checkout-prices">
                    <span className="checkout-old-price">₹{MRP_PRICE}.00</span>
                    <span className="checkout-current-price">₹{activePrice}.00</span>
                  </div>
                  <p className="discount-label">
                    {isUpiSelected ? "40% + 10% UPI Off" : "40% Off"}
                  </p>
                </div>
              </div>

              <div className="offer-wrap">
                <label className="offer-option active">
                  <span className="radio-wrap">
                    <input type="radio" name="quantity" value="buy 1" defaultChecked readOnly />
                  </span>
                  <span className="offer-text">
                    <strong>BUY 1 GET 3</strong> -{" "}
                    <span>
                      ₹ {activePrice}
                      {isUpiSelected ? " (10% UPI Off)" : ""}
                    </span>
                  </span>
                </label>
              </div>

              <div className="checkout-form">
                <h4 className="shipping-details-title">Enter Shipping Details</h4>
                {formFields.map((field) => (
                  <div className="form-field" key={field.key}>
                    <label className="form-label">
                      {field.label}
                      {field.required && <span className="required">*</span>}
                    </label>
                    <div className={`input-group ${errors[field.key] ? "has-error" : ""}`}>
                      <span className="input-icon">
                        <FieldIcon name={field.icon} />
                      </span>
                      <input
                        type="text"
                        inputMode={field.inputMode}
                        className="form-control"
                        placeholder={field.placeholder}
                        aria-label={field.label}
                        value={form[field.key]}
                        onChange={(event) => updateField(field.key, event.target.value)}
                      />
                      {field.key === "pincode" && pincodeStatus === "loading" && (
                        <span className="pincode-badge loading">Checking...</span>
                      )}
                      {field.key === "pincode" && pincodeStatus === "verified" && (
                        <span className="pincode-badge verified">✓ Verified</span>
                      )}
                    </div>
                    {errors[field.key] && <p className="field-error">{errors[field.key]}</p>}
                  </div>
                ))}

                <div className="payment-methods-block">
                  <h4 className="payment-methods-title">Select Payment Method</h4>

                  <label
                    className={`payment-method-card upi-card ${paymentMethod === "upi" ? "selected" : ""}`}
                    onClick={() => setPaymentMethod("upi")}
                  >
                    <div className="pm-left">
                      <input
                        type="radio"
                        name="payment_mode"
                        value="upi"
                        checked={paymentMethod === "upi"}
                        onChange={() => setPaymentMethod("upi")}
                      />
                      <div className="pm-texts">
                        <div className="pm-title-row">
                          <strong>UPI Payment (Razorpay)</strong>
                          <span className="pm-badge green">10% OFF</span>
                        </div>
                        <span className="pm-sub">GPay, PhonePe, Paytm, BHIM • Save ₹{UPI_DISCOUNT_AMOUNT} Extra</span>
                      </div>
                    </div>
                    <div className="pm-price">
                      <del>₹{COD_PRICE}</del>
                      <strong>₹{UPI_PRICE}</strong>
                    </div>
                  </label>

                  <label
                    className={`payment-method-card cod-card ${paymentMethod === "cod" ? "selected" : ""}`}
                    onClick={() => setPaymentMethod("cod")}
                  >
                    <div className="pm-left">
                      <input
                        type="radio"
                        name="payment_mode"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                      />
                      <div className="pm-texts">
                        <div className="pm-title-row">
                          <strong>Cash On Delivery</strong>
                          <span className="pm-badge blue">Full Payment</span>
                        </div>
                        <span className="pm-sub">Pay full amount in cash when delivered</span>
                      </div>
                    </div>
                    <div className="pm-price">
                      <strong>₹{COD_PRICE}</strong>
                    </div>
                  </label>
                </div>

                <div className="checkout-bill-box">
                  <div className="bill-row">
                    <span>Total MRP</span>
                    <span>₹{MRP_PRICE}.00</span>
                  </div>
                  <div className="bill-row green">
                    <span>Offer Discount (40% Off)</span>
                    <span>- ₹{PRODUCT_DISCOUNT}.00</span>
                  </div>
                  {isUpiSelected && (
                    <div className="bill-row green">
                      <span>UPI Instant Discount (10% Off)</span>
                      <span>- ₹{UPI_DISCOUNT_AMOUNT}.00</span>
                    </div>
                  )}
                  <div className="bill-row">
                    <span>Shipping</span>
                    <span className="free-text">FREE</span>
                  </div>
                  <div className="bill-row final">
                    <span>{isUpiSelected ? "Payable via Razorpay UPI (10% OFF)" : "Payable on Delivery (Full)"}</span>
                    <span>₹{activePrice}.00</span>
                  </div>
                </div>

                <div className="checkout-dual-actions">
                  <button
                    type="button"
                    className="cod-button upi-submit-btn"
                    onClick={() => triggerOrderFlow("upi")}
                  >
                    <span>Pay via UPI / Razorpay (10% OFF) - ₹{UPI_PRICE}.00</span>
                  </button>

                  <button
                    type="button"
                    className="cod-button cod-submit-btn"
                    onClick={() => triggerOrderFlow("cod")}
                  >
                    <span>Cash On Delivery (Full Payment) - ₹{COD_PRICE}.00</span>
                  </button>
                </div>
              </div>

              <div className="payment-icons">
                <img src={paymentIconsImage} alt="Accepted payment methods" />
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function MyOrdersModal({
  orders,
  productImage,
  onClose,
  onStartOrder,
}: {
  orders: PlacedOrder[];
  productImage: string;
  onClose: () => void;
  onStartOrder: () => void;
}) {
  return (
    <div className="checkout-modal" role="dialog" aria-modal="true" aria-label="My Orders">
      <div className="checkout-dialog">
        <div className="checkout-body">
          <div className="shipping-banner">
            <span>📦 My Placed Orders ({orders.length})</span>
            <button type="button" className="form-close-button" aria-label="Close orders" onClick={onClose}>
              ×
            </button>
          </div>

          <div className="orders-list-wrap">
            {orders.length === 0 ? (
              <div className="empty-orders-box">
                <div className="empty-orders-icon">🛍️</div>
                <h3>No Orders Placed Yet</h3>
                <p>Order Powerful Sink &amp; Drain Cleaner (Buy 1 Get 3 Free) with Cash on Delivery or get 10% OFF via Razorpay UPI!</p>
                <button type="button" className="cod-button" onClick={onStartOrder}>
                  <span>Order Now - Starting ₹{UPI_PRICE}.00</span>
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <div className="saved-order-card" key={`${order.orderId}-${order.createdAt}`}>
                  <div className="saved-order-top">
                    <div>
                      <strong>Order #{order.orderId}</strong>
                      <span>{order.createdAt}</span>
                    </div>
                    <span className={`saved-order-badge ${order.paymentMethod}`}>
                      {order.paymentMethod === "upi" ? "RAZORPAY PAID • 10% OFF" : "COD • FULL PAYMENT"}
                    </span>
                  </div>

                  <div className="saved-order-item">
                    <img src={productImage} alt="Powerful Sink & Drain Cleaner" />
                    <div>
                      <strong>Powerful Sink &amp; Drain Cleaner (Buy 1 Get 3 Free)</strong>
                      <span>
                        {order.paymentMethod === "upi"
                          ? `Paid via Razorpay: ₹${order.finalAmount}.00 (Saved ₹${order.productDiscount + order.upiDiscount})`
                          : `Payable on Delivery: ₹${order.finalAmount}.00`}
                      </span>
                      {order.razorpayPaymentId && <small>Payment ID: {order.razorpayPaymentId}</small>}
                      {order.utrNumber && <small>UTR: {order.utrNumber}</small>}
                    </div>
                  </div>

                  <div className="saved-order-meta">
                    <div>
                      <b>Deliver To:</b> {order.customer.name} (+91 {order.customer.phone}), {order.customer.address1},{" "}
                      {order.customer.city}, {order.customer.state} - {order.customer.pincode}
                    </div>
                    <div>
                      <b>Status:</b> <span className="status-confirmed">✓ Order Confirmed</span> • Est. Delivery:{" "}
                      {order.deliveredDateLabel}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
