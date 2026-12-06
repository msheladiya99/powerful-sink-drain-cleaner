export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const {
      orderReferenceId,
      customer = {},
      callbackUrl,
      customKeyId,
      customKeySecret,
    } = body;

    const envKeyId =
      process.env.RAZORPAY_KEY_ID ||
      process.env.VITE_RAZORPAY_KEY_ID ||
      "";
    const envKeySecret = process.env.RAZORPAY_KEY_SECRET || "";

    // Prefer server environment credentials; allow custom test credentials only when env vars are not set
    const keyId = envKeyId || (customKeyId || "").trim();
    const keySecret = envKeySecret || (customKeySecret || "").trim();

    if (!keyId || !keySecret) {
      return res.status(400).json({
        ok: false,
        code: "RAZORPAY_NOT_CONFIGURED",
        error:
          "Razorpay Key ID and Key Secret are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel Environment Variables.",
      });
    }

    // Fixed server-enforced UPI discounted price: ₹539.00 = 53900 paise (10% OFF ₹599)
    const AMOUNT_PAISE = 53900;
    const CURRENCY = "INR";
    const referenceId = String(orderReferenceId || `SR-${Date.now().toString().slice(-6)}`).slice(0, 40);

    const cleanPhone = String(customer.phone || "").replace(/\D/g, "").slice(-10);
    const customerName = String(customer.name || "Customer").trim().slice(0, 80);

    const authHeader =
      "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const notes = {
      store_order_id: referenceId,
      product: "Powerful Sink & Drain Cleaner - Buy 1 Get 3 Free",
      offer: "10% Instant UPI Discount (Rs 539)",
      customer_name: customerName,
      phone: cleanPhone,
      address: `${customer.address1 || ""} ${customer.address2 || ""}`.trim().slice(0, 240),
      city: String(customer.city || "").slice(0, 80),
      state: String(customer.state || "").slice(0, 80),
      pincode: String(customer.pincode || "").slice(0, 12),
    };

    // 1. Create Razorpay Order for instant Checkout.js modal
    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: AMOUNT_PAISE,
        currency: CURRENCY,
        receipt: referenceId,
        notes,
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      return res.status(orderRes.status).json({
        ok: false,
        error:
          orderData?.error?.description ||
          "Failed to create Razorpay order. Please verify your Razorpay Key ID & Secret.",
      });
    }

    // 2. Create Direct Razorpay Payment Link (rzp.io short link) with automatic callback redirect
    let paymentLinkData = null;
    try {
      const linkPayload = {
        amount: AMOUNT_PAISE,
        currency: CURRENCY,
        accept_partial: false,
        reference_id: referenceId,
        description: "Powerful Sink & Drain Cleaner - Buy 1 Get 3 Free (10% Off)",
        customer: {
          name: customerName,
          ...(cleanPhone.length === 10 ? { contact: `+91${cleanPhone}` } : {}),
        },
        notify: {
          sms: Boolean(cleanPhone.length === 10),
          email: false,
        },
        reminder_enable: true,
        notes,
      };

      if (callbackUrl && /^https?:\/\//i.test(callbackUrl)) {
        linkPayload.callback_url = callbackUrl;
        linkPayload.callback_method = "get";
      }

      const linkRes = await fetch("https://api.razorpay.com/v1/payment_links", {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(linkPayload),
      });

      if (linkRes.ok) {
        paymentLinkData = await linkRes.json();
      }
    } catch {
      // Payment link creation is optional if Razorpay Order succeeded
    }

    return res.status(200).json({
      ok: true,
      keyId,
      amount: AMOUNT_PAISE,
      currency: CURRENCY,
      referenceId,
      razorpayOrderId: orderData.id,
      paymentLinkId: paymentLinkData?.id || null,
      paymentLinkUrl: paymentLinkData?.short_url || null,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : "Unexpected server error while creating Razorpay payment.",
    });
  }
}
