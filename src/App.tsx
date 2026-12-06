import { FormEvent, useEffect, useState } from "react";
import {
  CartIcon,
  DiscountIcon,
  EyeIcon,
  FieldIcon,
  FieldIconName,
  MenuIcon,
  SocialIcon,
  StarRating,
  TimelineIcon,
} from "./icons";

const images = {
  logo: "/images/logo.png",
  product: "/images/product.jpg",
  customers: "/images/customers.png",
  trust: "/images/trust-sale.gif",
  problems: "/images/problems.avif",
  drain1: "/images/drain-1.jpg",
  drain2: "/images/drain-2.jpg",
  drain3: "/images/drain-3.jpg",
  drain4: "/images/drain-4.jpg",
  use1: "/images/use-1-slow.webp",
  use2: "/images/use-2.webp",
  payment: "/images/payment-icons.png",
};

const reviews = [
  {
    initial: "A",
    name: "Abhishek Yadav ✅",
    time: "7 days ago",
    title: "Great Quality",
    text: "The finishing and detailing are very good.",
    likes: 42,
    comments: 10,
  },
  {
    initial: "P",
    name: "Pooja Malhotra ✅",
    time: "3 days ago",
    title: "Very Happy",
    text: "Customer support was also very responsive.",
    likes: 52,
    comments: 19,
  },
  {
    initial: "R",
    name: "Rahul Yadav ✅",
    time: "6 days ago",
    title: "Very Effective",
    text: "I recommended this to my family also. Great experience.",
    likes: 33,
    comments: 9,
  },
  {
    initial: "K",
    name: "Karan Mehta ✅",
    time: "2 days ago",
    title: "Best Purchase",
    text: "One of the best online purchases I have made recently.",
    likes: 38,
    comments: 10,
  },
  {
    initial: "D",
    name: "Deepak Sharma ✅",
    time: "8 days ago",
    title: "Fast Delivery",
    text: "Received before expected date and packaging was secure.",
    likes: 41,
    comments: 8,
  },
  {
    initial: "R",
    name: "Reema Sharma ✅",
    time: "2 days ago",
    title: "Very Happy Purchase",
    text: "Completely satisfied with product and delivery.",
    likes: 64,
    comments: 22,
  },
];

type FormKey = "phone" | "name" | "address1" | "address2" | "pincode" | "city" | "state";
type FormState = Record<FormKey, string>;
type FormErrors = Partial<Record<FormKey, string>>;

const initialForm: FormState = {
  phone: "",
  name: "",
  address1: "",
  address2: "",
  pincode: "",
  city: "",
  state: "",
};

const ORDER_PRICE = 599;
const ORDER_MRP = 999;
const UPI_OFF_PERCENT = 10;

// Public Razorpay Key ID — safe for frontend. Set via VITE_RAZORPAY_KEY_ID env
// (Vercel → Settings → Environment Variables) or paste it directly below.
const RAZORPAY_KEY_ID: string = (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined) ?? "";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

let razorpayLoading: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayLoading) return razorpayLoading;
  razorpayLoading = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayLoading = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayLoading;
}

function ordinal(day: number) {
  const suffixes = ["th", "st", "nd", "rd"];
  const value = day % 100;
  return day + (suffixes[(value - 20) % 10] || suffixes[value] || suffixes[0]);
}

function formatDate(date: Date) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[date.getMonth()]} ${ordinal(date.getDate())}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getDeliveryDates() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    ordered: formatDate(today),
    ready: `${formatDate(addDays(today, 1))} - ${formatDate(addDays(today, 2))}`,
    delivered: `${formatDate(addDays(today, 10))} - ${formatDate(addDays(today, 12))}`,
  };
}

function TrustBanners({ second = false }: { second?: boolean }) {
  return (
    <div className={`trust-banners ${second ? "second" : ""}`}>
      <div>
        <img src={images.customers} alt="Over 100,000 happy customers" />
      </div>
      <div>
        <img src={images.trust} alt="Trusted secure shopping and sale offer" />
      </div>
    </div>
  );
}

function MarketingSection() {
  return (
    <div className="marketing-section">
      <div className="marketing-copy">
        <div className="problem-intro">
          <h2>
            <strong>Are you still feeling affected by these problems?</strong>
          </h2>
          <p>
            <strong>
              <img src={images.problems} alt="Common sink and drain problems" loading="lazy" />
            </strong>
          </p>
        </div>

        <h3>
          <strong>Remove any standing water from the sink or drain opening</strong>
        </h3>
        <p>
          <strong>
            <img src={images.drain1} alt="Drain cleaner being used in a sink" loading="lazy" />
          </strong>
        </p>
        <ul>
          <li>
            <p>Instantly dissolves tough clogs caused by grease, hair, soap scum, food waste, and organic buildup</p>
          </li>
          <li>
            <p>Penetrates deep into pipes to break down blockages at the source</p>
          </li>
          <li>
            <p>Fast-acting formula starts working within minutes</p>
          </li>
          <li>
            <p>Restores smooth water flow and helps prevent future clogs</p>
          </li>
          <li>
            <p>
              Safe for use on kitchen sinks, bathroom drains, tubs, and showers
              <img className="small-diagram" src={images.use1} alt="Safe for multiple drains" loading="lazy" />
            </p>
          </li>
        </ul>
        <p className="spacer">&nbsp;</p>
        <p>
          <img src={images.drain2} alt="Powerful sink and drain cleaning action" loading="lazy" />
        </p>

        <h3>
          <strong>How to Use</strong>
        </h3>
        <ul>
          <li>
            <p>Remove any standing water from the sink or drain opening</p>
          </li>
          <li>
            <p>Slowly pour the recommended amount of cleaner directly into the drain</p>
          </li>
          <li>
            <p>Allow the formula to work for the specified time (usually 5–30 minutes, depending on blockage severity)</p>
          </li>
          <li>
            <p>Flush thoroughly with hot water to clear dissolved debris</p>
          </li>
          <li>
            <p>For stubborn clogs, repeat the process if necessary</p>
          </li>
        </ul>
        <p className="spacer">&nbsp;</p>
        <p>
          <img className="small-diagram" src={images.use2} alt="How to use the drain cleaner" loading="lazy" />
        </p>
        <p>
          <img src={images.drain3} alt="Drain cleaner usage instructions" loading="lazy" />
        </p>
        <p>
          <img src={images.drain4} alt="Product benefits and clean drain" loading="lazy" />
        </p>
        <p className="spacer">&nbsp;</p>
      </div>
    </div>
  );
}

function OrderButton({
  loading,
  onClick,
  sticky = false,
}: {
  loading: boolean;
  onClick: () => void;
  sticky?: boolean;
}) {
  return (
    <button className={`order-button ${sticky ? "sticky-order-button" : ""}`} type="button" onClick={onClick}>
      <span className="button-content">
        {sticky ? (
          <>
            Order Now - Cash On Delivery <br /> ₹ 599
          </>
        ) : (
          "Order Now - Cash On Delivery - ₹ 599"
        )}
      </span>
      {loading && <span className="button-loader" aria-label="Loading" />}
    </button>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [viewerCount, setViewerCount] = useState(68);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "upi">("cod");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentId, setPaymentId] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const deliveryDates = getDeliveryDates();

  const upiDiscount = Math.round((ORDER_PRICE * UPI_OFF_PERCENT) / 100);
  const orderTotal = paymentMethod === "upi" ? ORDER_PRICE - upiDiscount : ORDER_PRICE;
  const totalSaving = ORDER_MRP - orderTotal;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setViewerCount(Math.floor(Math.random() * 37) + 62);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => setStickyVisible(window.scrollY > 990);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen || checkoutOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, checkoutOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setCheckoutOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openCheckout = () => {
    if (loading) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setCheckoutOpen(true);
    }, 650);
  };

  const closeCheckout = () => {
    setCheckoutOpen(false);
    if (orderPlaced) {
      setOrderPlaced(false);
      setForm(initialForm);
      setPaymentMethod("cod");
      setPaymentId("");
      setPaymentError("");
    }
  };

  const updateField = (key: FormKey, value: string) => {
    let nextValue = value;
    if (key === "phone") nextValue = value.replace(/\D/g, "").slice(0, 10);
    if (key === "pincode") nextValue = value.replace(/\D/g, "").slice(0, 6);

    setForm((current) => ({ ...current, [key]: nextValue }));
    if (errors[key]) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const finalizeOrder = (paidPaymentId = "") => {
    setOrderNumber(`SR${Date.now().toString().slice(-8)}`);
    setPaymentId(paidPaymentId);
    setOrderPlaced(true);
    setPlacingOrder(false);
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    if (!/^\d{10}$/.test(form.phone)) nextErrors.phone = "Enter a valid 10-digit phone number.";
    if (!form.name.trim()) nextErrors.name = "Please enter your full name.";
    if (!form.address1.trim()) nextErrors.address1 = "Please enter your delivery address.";
    if (!/^\d{6}$/.test(form.pincode)) nextErrors.pincode = "Enter a valid 6-digit pincode.";
    if (!form.city.trim()) nextErrors.city = "Please enter your city.";
    if (!form.state.trim()) nextErrors.state = "Please enter your state.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setPaymentError("");

    // UPI → real Razorpay checkout (when Key ID is configured)
    if (paymentMethod === "upi" && RAZORPAY_KEY_ID) {
      setPlacingOrder(true);
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setPlacingOrder(false);
        setPaymentError("Payment gateway could not load. Check your internet and try again, or choose Cash on Delivery.");
        return;
      }
      const razorpay = new window.Razorpay({
        key: RAZORPAY_KEY_ID,
        amount: orderTotal * 100, // paise
        currency: "INR",
        name: "Shopryt",
        description: "Powerful Sink & Drain Cleaner - Buy 1 Get 3 Free",
        prefill: { name: form.name, contact: form.phone },
        notes: {
          address: `${form.address1}${form.address2 ? ", " + form.address2 : ""}, ${form.city}, ${form.state} - ${form.pincode}`,
          order_for: "Powerful Sink & Drain Cleaner - Buy 1 Get 3 Free",
        },
        theme: { color: "#005295" },
        modal: { ondismiss: () => setPlacingOrder(false) },
        handler: (response: { razorpay_payment_id?: string }) => {
          finalizeOrder(response.razorpay_payment_id ?? "");
        },
      });
      razorpay.open();
      return;
    }

    // COD (or UPI fallback until Key ID is configured)
    setPlacingOrder(true);
    window.setTimeout(() => finalizeOrder(), 1100);
  };

  const formFields: Array<{
    key: FormKey;
    label: string;
    placeholder: string;
    icon: FieldIconName;
    required?: boolean;
    inputMode?: "numeric" | "text";
  }> = [
    { key: "phone", label: "Phone No.", placeholder: "Phone Number", icon: "phone", required: true, inputMode: "numeric" },
    { key: "name", label: "Full Name", placeholder: "Full Name", icon: "user", required: true },
    {
      key: "address1",
      label: "Address1",
      placeholder: "Full Address-House No. & Colony/Apartment",
      icon: "pin",
      required: true,
    },
    {
      key: "address2",
      label: "Address 2",
      placeholder: "Nearby School/Shop/Hospital",
      icon: "home",
    },
    { key: "pincode", label: "Pincode", placeholder: "Pincode", icon: "mail", required: true, inputMode: "numeric" },
    { key: "city", label: "City", placeholder: "City", icon: "city", required: true },
    { key: "state", label: "State", placeholder: "State", icon: "state", required: true },
  ];

  return (
    <div className="site-shell">
      <div className="announcement-bar">⭐ Over 100,000 Happy Customers &amp; Counting ⭐</div>

      <nav className="main-nav" aria-label="Main navigation">
        <button className="nav-icon-button menu-button" type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
          <MenuIcon />
        </button>

        <div className="logo">
          <a href="#" aria-label="Shopryt home">
            <img src={images.logo} alt="Shopryt" />
          </a>
        </div>

        <button className="nav-icon-button cart-button" type="button" aria-label="Shopping cart">
          <CartIcon />
        </button>
      </nav>

      <div className={`offcanvas ${menuOpen ? "open" : "closed"}`} aria-hidden={!menuOpen}>
        <div className="offcanvas-header">
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
            ×
          </button>
        </div>
        <ul className="offcanvas-list">
          <li>
            <a href="https://shop1.shopryt.in/about-us">About Us</a>
          </li>
          <li>
            <a href="https://shop1.shopryt.in/collection">Shop All</a>
          </li>
          <li>
            <a href="https://shop1.shopryt.in/faqs">Faqs</a>
          </li>
          <li>
            <a href="https://shop1.shopryt.in/contact-us">Contact Us</a>
          </li>
        </ul>
      </div>

      <main>
        <div className="product-hero">
          <img src={images.product} alt="Powerful Sink and Drain Cleaner" />
        </div>
        <div className="product-thumbnail">
          <img src={images.product} alt="Product thumbnail" />
        </div>

        <div className="product-info">
          <h1 className="product-title">
            <strong>Powerful Sink &amp; Drain Cleaner - Buy 1 Get 3 Free</strong>
          </h1>

          <div className="rating">
            <StarRating />
            <span className="reviews">(41,894 Reviews)</span>
          </div>

          <div className="fake-view" aria-live="polite">
            <span className="eye-icon">
              <EyeIcon />
            </span>
            <span className="viewer-count" key={viewerCount}>
              {viewerCount}
            </span>
            <span className="viewer-label">customers are viewing this product</span>
          </div>

          <div className="price-row">
            <span className="current-price">₹599.00</span>
            <span className="old-price">
              <del>₹999.00</del>
            </span>
            <span className="save-badge" aria-label="Save 40 percent">
              <DiscountIcon />
              SAVE 40%
            </span>
          </div>

          <OrderButton loading={loading} onClick={openCheckout} />

          <section className="delivery-timeline" aria-label="Delivery timeline">
            <div className="timeline-inner">
              <div className="timeline-bar" aria-hidden="true" />
              <div className="timeline-steps">
                <div className="timeline-step">
                  <div className="timeline-dot">
                    <TimelineIcon type="cart" />
                  </div>
                  <div className="timeline-date">{deliveryDates.ordered}</div>
                  <div className="timeline-label">Ordered</div>
                </div>
                <div className="timeline-step">
                  <div className="timeline-dot">
                    <TimelineIcon type="truck" />
                  </div>
                  <div className="timeline-date">{deliveryDates.ready}</div>
                  <div className="timeline-label">Order Ready</div>
                </div>
                <div className="timeline-step">
                  <div className="timeline-dot">
                    <TimelineIcon type="bag" />
                  </div>
                  <div className="timeline-date">{deliveryDates.delivered}</div>
                  <div className="timeline-label">Delivered</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <TrustBanners />
        <MarketingSection />
        <TrustBanners second />

        <div className="reviews-heading">SOME REVIEWS FROM OUR HAPPY CUSTOMERS</div>
        <div className="reviews-grid">
          {reviews.map((review) => (
            <article className="review-card" key={review.name}>
              <div className="review-body">
                <div className="user-detail">
                  <span className="profile-text">{review.initial}</span>
                  <span className="review-name">{review.name}</span>
                </div>
                <div className="review-stars">★★★★★</div>
                <span className="review-date">{review.time}</span>
                <span className="review-title">{review.title}</span>
                <div className="review-text-wrap">
                  <span className="review-text">{review.text}</span>
                </div>
                <div className="review-actions">
                  <button type="button">👍 {review.likes}</button>
                  <button type="button">💬 {review.comments}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      <footer className="footer">
        <div className="footer-row">
          <div className="footer-col">
            <h4>Information</h4>
            <ul>
              <li>
                <a href="https://shop1.shopryt.in/refund-policy">Refund &amp; Return Policy</a>
              </li>
              <li>
                <a href="https://shop1.shopryt.in/shipping-policy">Shipping Policy</a>
              </li>
              <li>
                <a href="https://shop1.shopryt.in/privacy-policy">Privacy Policy</a>
              </li>
              <li>
                <a href="https://shop1.shopryt.in/terms-of-service">Terms of Service</a>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li>
                <a href="https://shop1.shopryt.in/about-us">About Us</a>
              </li>
              <li>
                <a href="https://shop1.shopryt.in/faqs">FAQ's</a>
              </li>
              <li>
                <a href="https://shop1.shopryt.in/contact-us">Contact Us</a>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>follow us</h4>
            <div className="social-links">
              <a href="https://www.facebook.com" aria-label="Facebook">
                <SocialIcon name="facebook" />
              </a>
              <a href="https://www.twitter.com" aria-label="X (Twitter)">
                <SocialIcon name="x" />
              </a>
              <a href="https://www.instagram.com" aria-label="Instagram">
                <SocialIcon name="instagram" />
              </a>
              <a href="https://www.linkedin.com" aria-label="LinkedIn">
                <SocialIcon name="linkedin" />
              </a>
            </div>
          </div>
        </div>
        <p className="footer-email">
          <span className="email-icon">✉</span>Email: <a href="mailto:support@shopryt.in">support@shopryt.in</a>
        </p>
      </footer>

      {stickyVisible && !checkoutOpen && (
        <div className="sticky-order">
          <OrderButton loading={loading} onClick={openCheckout} sticky />
        </div>
      )}

      {checkoutOpen && (
        <div className="checkout-modal" role="dialog" aria-modal="true" aria-label="Checkout">
          <div className="checkout-dialog">
            <div className="checkout-body">
              {orderPlaced ? (
                <div className="order-success">
                  <button className="success-close" type="button" aria-label="Close" onClick={closeCheckout}>
                    ×
                  </button>
                  <div className="success-icon">✓</div>
                  <h2>Order Placed Successfully!</h2>
                  <p>
                    Thank you, {form.name}. Your order has been received
                    {paymentMethod === "upi" ? " — complete your UPI payment to confirm it." : " and will be delivered soon."}
                  </p>
                  <div className="success-order-number">Order ID: {orderNumber}</div>
                  <div className="success-summary">
                    <img src={images.product} alt="Powerful Sink and Drain Cleaner" />
                    <div>
                      <strong>Powerful Sink &amp; Drain Cleaner</strong>
                      <span>Buy 1 Get 3 Free</span>
                      <b>₹{orderTotal}.00</b>
                    </div>
                  </div>
                  <div className="success-details">
                    <div>
                      <span>Payment Method</span>
                      <b>{paymentMethod === "upi" ? "UPI (Prepaid)" : "Cash on Delivery"}</b>
                    </div>
                    <div>
                      <span>Payment Status</span>
                      <b className={paymentId ? "paid" : ""}>
                        {paymentMethod === "upi"
                          ? paymentId
                            ? `₹${orderTotal}.00 Paid ✓`
                            : `₹${orderTotal}.00 Pending`
                          : `₹${orderTotal}.00 Due`}
                      </b>
                    </div>
                    {paymentId && (
                      <div>
                        <span>Payment ID</span>
                        <b>{paymentId}</b>
                      </div>
                    )}
                    <div>
                      <span>Expected Delivery</span>
                      <b>{deliveryDates.delivered}</b>
                    </div>
                    <div>
                      <span>Deliver To</span>
                      <b>
                        {form.city}, {form.state} - {form.pincode}
                      </b>
                    </div>
                  </div>
                  <p className="success-note">
                    {paymentMethod === "upi"
                      ? paymentId
                        ? `Payment of ₹${orderTotal}.00 received successfully via Razorpay. Your order is confirmed — our team will contact you on ${form.phone} before dispatch.`
                        : `A secure UPI payment link has been sent via SMS & WhatsApp to ${form.phone}. Pay ₹${orderTotal}.00 to confirm your order (10% OFF already applied).`
                      : `Our team will contact you on ${form.phone} to confirm your order. Please keep ₹${orderTotal}.00 ready at the time of delivery.`}
                  </p>
                  <button type="button" className="continue-button" onClick={closeCheckout}>
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <form autoComplete="off" onSubmit={submitOrder}>
                  <div className="shipping-banner">
                    <span>👉Please Enter your Full and Correct Delivery Address</span>
                    <button type="button" className="form-close-button" aria-label="Close checkout" onClick={closeCheckout}>
                      ×
                    </button>
                  </div>

                  <div className="saving-banner">🎉 You're saving ₹{totalSaving} 🎉!</div>

                  <div className="checkout-product">
                    <div className="checkout-product-image">
                      <img src={images.product} alt="Product" />
                    </div>
                    <div className="checkout-product-info">
                      <h6>
                        <strong>Powerful Sink &amp; Drain Cle...</strong>
                      </h6>
                      <div className="checkout-prices">
                        <span className="checkout-old-price">₹999.00</span>
                        <span className="checkout-current-price">₹599.00</span>
                      </div>
                      <p className="discount-label">40% Off</p>
                    </div>
                  </div>

                  <div className="offer-wrap">
                    <label className="offer-option active">
                      <span className="radio-wrap">
                        <input type="radio" name="quantity" value="buy 1" defaultChecked readOnly />
                      </span>
                      <span className="offer-text">
                        <strong>BUY 1 GET 3</strong> - <span>₹ 599</span>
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
                            required={field.required}
                            value={form[field.key]}
                            onChange={(event) => updateField(field.key, event.target.value)}
                          />
                        </div>
                        {errors[field.key] && <p className="field-error">{errors[field.key]}</p>}
                      </div>
                    ))}

                    <h4 className="shipping-details-title payment-title">Select Payment Method</h4>
                    <div className="payment-methods">
                      <label className={`payment-option ${paymentMethod === "cod" ? "active" : ""}`}>
                        <span className="radio-wrap">
                          <input
                            type="radio"
                            name="payment-method"
                            checked={paymentMethod === "cod"}
                            onChange={() => setPaymentMethod("cod")}
                          />
                        </span>
                        <span className="payment-text">
                          <strong>Cash on Delivery</strong>
                          <span>Pay full amount when your order arrives</span>
                        </span>
                        <b className="payment-price">₹{ORDER_PRICE}</b>
                      </label>

                      <label className={`payment-option upi ${paymentMethod === "upi" ? "active" : ""}`}>
                        <span className="radio-wrap">
                          <input
                            type="radio"
                            name="payment-method"
                            checked={paymentMethod === "upi"}
                            onChange={() => setPaymentMethod("upi")}
                          />
                        </span>
                        <span className="payment-text">
                          <strong>
                            UPI Payment <em className="upi-badge">10% OFF</em>
                          </strong>
                          <span>Pay now via GPay / PhonePe / Paytm</span>
                        </span>
                        <b className="payment-price">
                          <del>₹{ORDER_PRICE}</del> ₹{ORDER_PRICE - upiDiscount}
                        </b>
                      </label>
                    </div>

                    <div className="price-summary">
                      <div>
                        <span>Order Total (Buy 1 Get 3 Free)</span>
                        <span>₹{ORDER_PRICE}.00</span>
                      </div>
                      {paymentMethod === "upi" && (
                        <div className="summary-discount">
                          <span>UPI Discount (10% OFF)</span>
                          <span>− ₹{upiDiscount}.00</span>
                        </div>
                      )}
                      <div>
                        <span>Delivery Charges</span>
                        <span className="free">FREE</span>
                      </div>
                      <div className="summary-total">
                        <span>{paymentMethod === "upi" ? "Pay Now" : "Pay on Delivery"}</span>
                        <b>₹{orderTotal}.00</b>
                      </div>
                    </div>

                    {paymentError && <p className="field-error payment-error">{paymentError}</p>}
                    <button
                      type="submit"
                      className={`cod-button ${paymentMethod === "upi" ? "upi-pay" : ""}`}
                      disabled={placingOrder}
                    >
                      <span>
                        {placingOrder
                          ? "Processing Your Order..."
                          : paymentMethod === "upi"
                            ? `Pay ₹${orderTotal}.00 via UPI`
                            : `Cash On Delivery - ₹${ORDER_PRICE}.00`}
                      </span>
                      {placingOrder && <span className="button-loader" aria-label="Processing" />}
                    </button>
                  </div>

                  <div className="payment-icons">
                    <img src={images.payment} alt="Accepted payment methods" />
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}