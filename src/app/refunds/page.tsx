import Link from "next/link";
import { ArrowLeft, RefreshCcw } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export const metadata = {
  title: "Refund & Cancellation Policy · Inviterax",
  description: "Current payment and refund information for Inviterax invitations.",
};

export default function RefundsPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#f7f5f0", color: "#171615", padding: "40px 24px" }}>
      <div style={{ maxWidth: "780px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px" }}>
          <BrandLogo variant="compact" />
          <Link
            href="/"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#a7553f", fontWeight: 500 }}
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
            Inviterax currently offers invitation creation on the free Starter plan. Paid upgrades and product payments are not available through this website, so Inviterax does not currently accept payments for invitation plans.
          </p>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            If you believe you were charged by Inviterax in error, include the invitation link and transaction reference when contacting us through the{" "}
            <Link href="/contact" style={{ color: "#a7553f", textDecoration: "underline" }}>Contact page</Link>.
          </p>
          <p style={{ color: "#544f49", lineHeight: "1.7" }}>
            This page does not apply to direct payments guests may choose to send to a host using the host&apos;s own UPI application. Inviterax does not receive or process those payments.
          </p>
        </article>
      </div>
    </main>
  );
}
