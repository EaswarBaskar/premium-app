import Link from "next/link";
import { ArrowLeft, Mail, MessageCircle, MapPin } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export const metadata = {
  title: "Contact Us · Inviterax",
  description: "Get in touch with the Inviterax support team for invitation help, extensions, or billing.",
};

export default function ContactPage() {
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@traxva.in";
  const supportWa = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(/\D/g, "");
  const waHref = `https://wa.me/${supportWa}?text=${encodeURIComponent(
    "Hi Inviterax team, I need help with my digital invitation."
  )}`;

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
            <Mail size={16} /> CONTACT &amp; SUPPORT
          </div>
          <h1 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "36px", marginBottom: "20px" }}>
            We&apos;re here to help
          </h1>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "32px" }}>
            Have a question about extending your invitation, recovering an expired link, or billing? Reach out to our team and we&apos;ll respond within 24 hours.
          </p>

          <div style={{ display: "grid", gap: "16px", marginBottom: "32px" }}>
            <div style={{ padding: "18px 20px", background: "#faf7f2", border: "1px solid #e5dfd5", borderRadius: "10px", display: "flex", alignItems: "center", gap: "14px" }}>
              <Mail size={20} color="#a7553f" />
              <div>
                <strong style={{ display: "block", fontSize: "14px", marginBottom: "2px" }}>Email Support</strong>
                <a href={`mailto:${supportEmail}`} style={{ color: "#a7553f", fontSize: "14px" }}>
                  {supportEmail}
                </a>
              </div>
            </div>

            {supportWa && (
              <div style={{ padding: "18px 20px", background: "#faf7f2", border: "1px solid #e5dfd5", borderRadius: "10px", display: "flex", alignItems: "center", gap: "14px" }}>
                <MessageCircle size={20} color="#a7553f" />
                <div>
                  <strong style={{ display: "block", fontSize: "14px", marginBottom: "2px" }}>WhatsApp Support</strong>
                  <a href={waHref} target="_blank" rel="noreferrer" style={{ color: "#a7553f", fontSize: "14px" }}>
                    Chat with Inviterax Support on WhatsApp
                  </a>
                </div>
              </div>
            )}

            <div style={{ padding: "18px 20px", background: "#faf7f2", border: "1px solid #e5dfd5", borderRadius: "10px", display: "flex", alignItems: "center", gap: "14px" }}>
              <MapPin size={20} color="#a7553f" />
              <div>
                <strong style={{ display: "block", fontSize: "14px", marginBottom: "2px" }}>Operated By</strong>
                <span style={{ color: "#544f49", fontSize: "14px" }}>Eantrax · India</span>
              </div>
            </div>
          </div>

          <p style={{ color: "#746f68", fontSize: "13px", lineHeight: "1.6" }}>
            Support hours: Monday – Saturday, 10:00 AM – 7:00 PM IST. Please include your invitation link or slug when contacting us about an active celebration.
          </p>
        </article>
      </div>
    </main>
  );
}
