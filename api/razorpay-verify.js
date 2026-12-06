import crypto from "crypto";

function safeEqualHex(expectedHex, actualHex) {
  if (!expectedHex || !actualHex) return false;
  const a = Buffer.from(String(expectedHex), "utf8");
  const b = Buffer.from(String(actualHex), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      razorpay_payment_link_id,
      razorpay_payment_link_reference_id,
      razorpay_payment_link_status,
      customKeyId,
      customKeySecret,
    } = body;

    if (!razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        verified: false,
        error: "Missing razorpay_payment_id or razorpay_signature.",
      });
    }

    const envKeyId =
      process.env.RAZORPAY_KEY_ID ||
      process.env.VITE_RAZORPAY_KEY_ID ||
      "";
    const envKeySecret = process.env.RAZORPAY_KEY_SECRET || "";

    const keyId = envKeyId || (customKeyId || "").trim();
    const keySecret = envKeySecret || (customKeySecret || "").trim();

    if (!keySecret) {
      return res.status(400).json({
        verified: false,
        code: "RAZORPAY_SECRET_MISSING",
        error: "Razorpay Key Secret is not configured on server.",
      });
    }

    let payload = "";
    if (razorpay_order_id) {
      payload = `${razorpay_order_id}|${razorpay_payment_id}`;
    } else if (razorpay_payment_link_id) {
      payload = `${razorpay_payment_link_id}|${razorpay_payment_link_reference_id || ""}|${
        razorpay_payment_link_status || ""
      }|${razorpay_payment_id}`;
    } else {
      return res.status(400).json({
        verified: false,
        error: "Missing razorpay_order_id or razorpay_payment_link_id.",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(payload)
      .digest("hex");

    const isSignatureValid = safeEqualHex(expectedSignature, razorpay_signature);
    if (!isSignatureValid) {
      return res.status(400).json({
        verified: false,
        error: "Razorpay signature verification failed.",
      });
    }

    // Optionally fetch payment details from Razorpay API for real UTR / VPA / method
    let paymentDetails = null;
    if (keyId) {
      try {
        const authHeader =
          "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const payRes = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`,
          {
            method: "GET",
            headers: { Authorization: authHeader },
          }
        );
        if (payRes.ok) {
          paymentDetails = await payRes.json();
        }
      } catch {
        // Ignore enrichment errors since cryptographic signature already succeeded
      }
    }

    return res.status(200).json({
      verified: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id || null,
      paymentLinkId: razorpay_payment_link_id || null,
      referenceId: razorpay_payment_link_reference_id || null,
      method: paymentDetails?.method || "upi",
      vpa: paymentDetails?.vpa || null,
      utrNumber:
        paymentDetails?.acquirer_data?.rrn ||
        paymentDetails?.acquirer_data?.upi_transaction_id ||
        null,
      amountPaid: paymentDetails?.amount ? Math.round(paymentDetails.amount / 100) : 539,
    });
  } catch (err) {
    return res.status(500).json({
      verified: false,
      error: err instanceof Error ? err.message : "Server error during payment verification.",
    });
  }
}
