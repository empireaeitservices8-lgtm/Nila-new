"use client";

import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  QrCode,
} from "lucide-react";

type PaymentMethod = "WHATSAPP_QR" | "COD";

type ConfirmedOrder = {
  orderId: string;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  whatsappUrl: string | null;
};

const OWNER_WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919072370416"
).replace(/\D/g, "");

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart } = useCart();
  const router = useRouter();

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("WHATSAPP_QR");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zip: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  function buildWhatsAppUrl(
    orderId: string,
    items: { name: string; variantName?: string; size?: string; quantity: number; price: number }[],
    finalAmount: number
  ) {
    const itemLines = items
      .map((item, idx) => {
        const variantLabel = item.variantName || item.size || "Standard";
        const lineTotal = item.price * item.quantity;
        return `${idx + 1}. ${item.name} (${variantLabel}) × ${item.quantity} — ₹${lineTotal}`;
      })
      .join("\n");

    const customerName = `${formData.firstName} ${formData.lastName}`.trim();
    const fullAddress = `${formData.address}, ${formData.city}, ${formData.state} - ${formData.zip}`;

    const message = [
      `Hello Nila Kitchen Fresh!`,
      `I have placed an order and would like to pay via QR code.`,
      ``,
      `*Order ID:* #${orderId}`,
      ``,
      `*Items:*`,
      itemLines,
      ``,
      `*Total Amount:* ₹${finalAmount}`,
      ``,
      `*Customer Details:*`,
      `Name: ${customerName}`,
      `Phone: ${formData.phone}`,
      `Email: ${formData.email}`,
      `Address: ${fullAddress}`,
      ``,
      `Please share the payment QR code to complete this order.`,
    ].join("\n");

    return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod,
          customer: formData,
          cart,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to place order");
      }

      const resolvedOrderId = data.orderId || "CONFIRMED";
      const resolvedAmount = Number(data.finalAmount ?? cartTotal);
      const resolvedItems = Array.isArray(data.items) ? data.items : cart;

      let whatsappUrl: string | null = null;
      if (paymentMethod === "WHATSAPP_QR") {
        whatsappUrl = buildWhatsAppUrl(
          resolvedOrderId,
          resolvedItems,
          resolvedAmount
        );
      }

      setConfirmedOrder({
        orderId: resolvedOrderId,
        finalAmount: resolvedAmount,
        paymentMethod,
        whatsappUrl,
      });
      clearCart();

      if (whatsappUrl) {
        // Direct navigation avoids browser popup blockers after async fetch
        window.location.assign(whatsappUrl);
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "There was an error placing your order. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="container mx-auto px-4 py-20 min-h-[65vh] flex flex-col items-center justify-center text-center">
        <CheckCircle2 className="w-20 h-20 text-green-500 mb-5" />
        <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">
          Order Placed Successfully!
        </h1>
        <p className="text-sm font-mono bg-slate-100 text-slate-700 px-4 py-2 rounded-full mb-5">
          Order ID: {confirmedOrder.orderId} • ₹{confirmedOrder.finalAmount}
        </p>

        {confirmedOrder.paymentMethod === "WHATSAPP_QR" &&
        confirmedOrder.whatsappUrl ? (
          <div className="bg-green-50 border border-green-200 rounded-3xl p-6 max-w-lg mb-8 space-y-4">
            <div className="flex items-center justify-center gap-2 text-green-800 font-bold">
              <QrCode className="w-5 h-5" />
              <span>Complete Payment via WhatsApp QR Code</span>
            </div>
            <p className="text-sm text-green-800/90 leading-relaxed">
              Redirecting you to WhatsApp with your pre-filled order details.
              If WhatsApp didn&apos;t open automatically, click the button below
              and we&apos;ll send your payment QR code right away.
            </p>
            <a
              href={confirmedOrder.whatsappUrl}
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold px-6 py-3.5 rounded-full shadow-md transition-colors w-full sm:w-auto"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Open WhatsApp to Pay</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <p className="text-lg text-slate-600 mb-8 max-w-md">
            Thank you for your purchase. We have received your Cash on Delivery
            order and will process it shortly.
          </p>
        )}

        <Button
          onClick={() => router.push("/shop")}
          variant="outline"
          className="rounded-full font-bold px-8 py-6 text-base"
        >
          Continue Shopping
        </Button>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <h1 className="text-3xl font-bold mb-4">Checkout</h1>
        <p className="mb-8 text-slate-500">Your cart is empty.</p>
        <Button onClick={() => router.push("/shop")}>Return to Shop</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 md:px-6 py-12 min-h-screen">
      <h1 className="text-4xl font-black text-slate-900 mb-8">Checkout</h1>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Checkout Form */}
        <div className="flex-1">
          <form
            onSubmit={handleSubmit}
            className="bg-white p-6 md:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6"
          >
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Shipping Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  First Name
                </label>
                <input
                  required
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Last Name
                </label>
                <input
                  required
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Email
                </label>
                <input
                  required
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Phone
                </label>
                <input
                  required
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Address
              </label>
              <input
                required
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-4 md:gap-6">
              <div className="space-y-2 col-span-1">
                <label className="text-sm font-semibold text-slate-700">
                  City
                </label>
                <input
                  required
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
              <div className="space-y-2 col-span-1">
                <label className="text-sm font-semibold text-slate-700">
                  State
                </label>
                <input
                  required
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
              <div className="space-y-2 col-span-1">
                <label className="text-sm font-semibold text-slate-700">
                  PIN / ZIP
                </label>
                <input
                  required
                  name="zip"
                  value={formData.zip}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
            </div>

            {/* Payment Method Selection */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h2 className="text-xl font-bold text-slate-900">
                Payment Method
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("WHATSAPP_QR")}
                  className={`text-left p-4 rounded-2xl border-2 transition-all ${
                    paymentMethod === "WHATSAPP_QR"
                      ? "border-orange-500 bg-orange-50/60"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-slate-900 mb-1">
                    <QrCode className="w-5 h-5 text-orange-600" />
                    <span>WhatsApp QR Payment</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Redirect to WhatsApp with your order details and receive a
                    QR code from our team to pay.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`text-left p-4 rounded-2xl border-2 transition-all ${
                    paymentMethod === "COD"
                      ? "border-orange-500 bg-orange-50/60"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-slate-900 mb-1">
                    <Banknote className="w-5 h-5 text-slate-700" />
                    <span>Cash on Delivery</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pay in cash when your order is delivered to your doorstep.
                  </p>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                {errorMessage}
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-slate-900 hover:bg-orange-500 text-white rounded-xl font-bold py-4 h-auto text-lg mt-4 transition-colors"
            >
              {isSubmitting
                ? "Processing..."
                : paymentMethod === "WHATSAPP_QR"
                  ? `Place Order & Pay via WhatsApp QR • ₹${cartTotal}`
                  : `Place Order (COD) • ₹${cartTotal}`}
            </Button>
          </form>
        </div>

        {/* Order Summary sidebar */}
        <div className="w-full lg:w-96">
          <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 sticky top-28">
            <h3 className="text-xl font-bold text-slate-900 mb-6">
              In your cart
            </h3>

            <div className="space-y-4 mb-6 max-h-[400px] overflow-y-auto pr-2">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 border-b border-slate-200 pb-4 last:border-0 last:pb-0"
                >
                  <div className="w-16 h-16 bg-white rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center border border-slate-100">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-slate-400 font-bold">
                        {item.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-slate-900 line-clamp-1">
                      {item.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {item.size ? `${item.size} • ` : ""}Qty: {item.quantity}
                    </p>
                  </div>
                  <div className="font-bold text-slate-900">
                    ₹{item.price * item.quantity}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-6">
              <div className="flex justify-between items-center text-lg font-black text-slate-900">
                <span>Total</span>
                <span className="text-2xl text-orange-600">₹{cartTotal}</span>
              </div>
              <p className="text-xs text-slate-500 text-right mt-1">
                {paymentMethod === "WHATSAPP_QR"
                  ? "Pay via QR code on WhatsApp"
                  : "Payment via Cash on Delivery"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
