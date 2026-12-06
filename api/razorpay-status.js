export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const keyId =
    process.env.RAZORPAY_KEY_ID ||
    process.env.VITE_RAZORPAY_KEY_ID ||
    "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  const paymentLink =
    process.env.RAZORPAY_PAYMENT_LINK ||
    process.env.VITE_RAZORPAY_PAYMENT_LINK ||
    "";

  return res.status(200).json({
    configured: Boolean(keyId && keySecret),
    hasKeyIdOnly: Boolean(keyId && !keySecret),
    keyId: keyId || null,
    mode: keyId.startsWith("rzp_live_") ? "live" : keyId ? "test" : null,
    hasStaticPaymentLink: Boolean(paymentLink),
    paymentLink: paymentLink || null,
  });
}
