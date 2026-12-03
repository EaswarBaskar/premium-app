import Link from "next/link";
import { ArrowLeft, RefreshCcw } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export const metadata = {
  title: "Refund & Cancellation Policy · TRAXVA",
  description: "Refund, cancellation, and digital service terms for TRAXVA invitations.",
};

export default function RefundsPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#f7f5f0", color: "#171615", padding: "40px 24px" }}>
      <div style={{ maxWidth: "780px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px" }}>
          <BrandLogo variant="compact" />
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              color: "#a7553f",
              fontWeight: 500,
            }}
          >
            <ArrowLeft size={16} /> Back to Home
          </Link>
        </div>

        <article style={{ background: "#ffffff", padding: "48px 36px", borderRadius: "16px", border: "1px solid #ded9cf" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "#a7553f", marginBottom: "16px", fontSize: "12px", letterSpacing: "1.5px", fontWeight: 700 }}>
            <RefreshCcw size={16} /> REFUND &amp; CANCELLATION POLICY
          </div>
          <h1 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "36px", marginBottom: "20px" }}>
            Refunds &amp; Cancellations
          </h1>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            TRAXVA provides instant-activation digital wedding and celebration invitations. Please review our refund and cancellation terms below before upgrading a plan.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            1. Digital Service Activation
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            Validity extensions and premium invitation upgrades are activated immediately upon payment confirmation. Because our invitations are digital products delivered instantly, orders cannot be cancelled once activated.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            2. Eligible Refunds
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            You are eligible for a full refund within <strong>7 days</strong> of payment if:
          </p>
          <ul style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px", paddingLeft: "20px" }}>
            <li>You were charged twice (duplicate transaction) for the same invitation.</li>
            <li>Your payment was debited, but the invitation validity was not extended within 24 hours.</li>
            <li>A technical issue on our side prevented your invitation from loading and could not be resolved.</li>
          </ul>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            3. Refund Timeline
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            Approved refunds are processed back to the original payment method within <strong>5–7 business days</strong>.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            4. Requesting a Refund
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            To request a refund or report a billing issue, please reach out with your invitation link/slug and transaction reference via our{" "}
            <Link href="/contact" style={{ color: "#a7553f", textDecoration: "underline" }}>
              Contact page
            </Link>
            .
          </p>
        </article>
      </div>
    </main>
  );
}
