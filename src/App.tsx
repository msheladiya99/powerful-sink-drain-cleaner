import { useEffect, useState } from "react";
import { CheckoutModal, MyOrdersModal } from "./CheckoutModal";
import {
  CartIcon,
  DiscountIcon,
  EyeIcon,
  MenuIcon,
  SocialIcon,
  StarRating,
  TimelineIcon,
} from "./icons";
import {
  clearPendingCheckout,
  loadPendingCheckout,
  loadPlacedOrders,
  loadRuntimeRazorpayConfig,
  MRP_PRICE,
  PlacedOrder,
  PRODUCT_DISCOUNT,
  savePlacedOrder,
  UPI_DISCOUNT_AMOUNT,
  UPI_PRICE,
} from "./orderTypes";
import { verifyRazorpayPayment } from "./razorpayClient";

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
  const [callbackConfirmedOrder, setCallbackConfirmedOrder] = useState<PlacedOrder | null>(null);
  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [placedOrders, setPlacedOrders] = useState<PlacedOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewerCount, setViewerCount] = useState(68);
  const [stickyVisible, setStickyVisible] = useState(false);
  const deliveryDates = getDeliveryDates();

  useEffect(() => {
    setPlacedOrders(loadPlacedOrders());

    // Handle automatic redirect return from Direct Razorpay Payment Link
    const params = new URLSearchParams(window.location.search);
    const paymentId = params.get("razorpay_payment_id");
    const linkId = params.get("razorpay_payment_link_id") || undefined;
    const linkRefId = params.get("razorpay_payment_link_reference_id") || undefined;
    const linkStatus = params.get("razorpay_payment_link_status") || undefined;
    const orderId = params.get("razorpay_order_id") || undefined;
    const signature = params.get("razorpay_signature") || undefined;

    if (paymentId && (!linkStatus || linkStatus === "paid")) {
      const runtimeConfig = loadRuntimeRazorpayConfig();
      const pending = loadPendingCheckout();

      // Clean callback query params from URL bar
      window.history.replaceState({}, "", window.location.pathname);

      void (async () => {
        const verifyRes = await verifyRazorpayPayment({
          razorpay_payment_id: paymentId,
          razorpay_order_id: orderId,
          razorpay_signature: signature,
          razorpay_payment_link_id: linkId,
          razorpay_payment_link_reference_id: linkRefId,
          razorpay_payment_link_status: linkStatus,
          runtimeConfig,
        });

        if (!verifyRes.verified && signature) {
          return;
        }

        const dates = getDeliveryDates();
        const confirmed: PlacedOrder = {
          orderId: linkRefId || pending?.orderId || `SR-${Date.now().toString().slice(-6)}`,
          createdAt: new Date().toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          orderedDateLabel: dates.ordered,
          readyDateLabel: dates.ready,
          deliveredDateLabel: dates.delivered,
          paymentMethod: "upi",
          mrp: MRP_PRICE,
          productDiscount: PRODUCT_DISCOUNT,
          upiDiscount: UPI_DISCOUNT_AMOUNT,
          finalAmount: UPI_PRICE,
          upiApp: "Razorpay Payment Link",
          upiId: verifyRes.vpa || undefined,
          utrNumber: verifyRes.utrNumber || undefined,
          razorpayPaymentId: paymentId,
          razorpayOrderId: orderId,
          razorpayPaymentLinkId: linkId,
          customer: pending?.customer || {
            phone: "",
            name: "Verified Customer",
            address1: "Confirmed via Razorpay Payment Link",
            address2: "",
            pincode: "",
            city: "",
            state: "",
          },
        };

        clearPendingCheckout();
        const updated = savePlacedOrder(confirmed);
        setPlacedOrders(updated);
        setCallbackConfirmedOrder(confirmed);
        setCheckoutOpen(true);
      })();
    }
  }, []);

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
    document.body.style.overflow = menuOpen || checkoutOpen || ordersModalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, checkoutOpen, ordersModalOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setCheckoutOpen(false);
        setOrdersModalOpen(false);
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

  const handleOrderPlaced = (order: PlacedOrder) => {
    const updated = savePlacedOrder(order);
    setPlacedOrders(updated);
  };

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

        <button
          className="nav-icon-button cart-button"
          type="button"
          aria-label="My orders"
          onClick={() => setOrdersModalOpen(true)}
        >
          <CartIcon />
          {placedOrders.length > 0 && <span className="cart-order-badge">{placedOrders.length}</span>}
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

      {stickyVisible && !checkoutOpen && !ordersModalOpen && (
        <div className="sticky-order">
          <OrderButton loading={loading} onClick={openCheckout} sticky />
        </div>
      )}

      {checkoutOpen && (
        <CheckoutModal
          productImage={images.product}
          paymentIconsImage={images.payment}
          deliveryDates={deliveryDates}
          initialConfirmedOrder={callbackConfirmedOrder}
          onClose={() => {
            setCallbackConfirmedOrder(null);
            setCheckoutOpen(false);
          }}
          onOrderPlaced={handleOrderPlaced}
          onOpenMyOrders={() => {
            setCallbackConfirmedOrder(null);
            setCheckoutOpen(false);
            setOrdersModalOpen(true);
          }}
        />
      )}

      {ordersModalOpen && (
        <MyOrdersModal
          orders={placedOrders}
          productImage={images.product}
          onClose={() => setOrdersModalOpen(false)}
          onStartOrder={() => {
            setOrdersModalOpen(false);
            setCheckoutOpen(true);
          }}
        />
      )}
    </div>
  );
}
