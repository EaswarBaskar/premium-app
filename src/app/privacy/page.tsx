import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export const metadata = {
  title: "Privacy Policy · Inviterax",
  description: "How Inviterax handles your celebration information, contact details, and guest RSVP privacy.",
};

export default function PrivacyPage() {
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
            <Shield size={16} /> PRIVACY POLICY
          </div>
          <h1 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "36px", marginBottom: "20px" }}>
            Your celebration privacy matters to us.
          </h1>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            Last updated: December 2026. Inviterax (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) is a digital invitation product by Eantrax. We take the privacy of hosts and guests seriously.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            1. Information We Collect
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "16px" }}>
            When you create an invitation or submit an RSVP:
          </p>
          <ul style={{ paddingLeft: "20px", color: "#544f49", lineHeight: "1.8", marginBottom: "24px" }}>
            <li>Event details: celebrant names, date, venue address, and personal notes.</li>
            <li>Host contacts: mobile phone/WhatsApp number for delivery and guest management.</li>
            <li>Guest RSVP details: guest names, attendance count, and celebratory wishes.</li>
            <li>Host-managed guest lists: guest names, phone numbers, group, meal preferences, and check-in status.</li>
            <li>Optional payment markers: UPI IDs provided voluntarily for digital Shagun.</li>
            <li>Invitation visit totals and approximate location, such as city or country, when the hosting platform supplies it.</li>
          </ul>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            2. How We Use Information
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            We use this information to render invitation pages, collect RSVPs, provide the host dashboard, and send WhatsApp messages when a host chooses that feature. We do not sell personal information. Authentication, file storage, advertising, optional messaging, and content delivery may be provided by Supabase, Google, Meta, Twilio, or the storage/CDN provider configured by Inviterax.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            3. Advertising &amp; Cookies (Google AdSense)
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "16px" }}>
            Eligible free-tier (&quot;Starter&quot;) invitation pages may display advertisements served by Google AdSense. Paid invitations (&quot;Signature&quot; and &quot;Keepsake&quot; plans) and white-label invitations do not display third-party advertisements.
          </p>
          <ul style={{ paddingLeft: "20px", color: "#544f49", lineHeight: "1.8", marginBottom: "24px" }}>
            <li>
              Third-party vendors, including Google, use cookies to serve ads based on a visitor&apos;s prior visits to this website or other websites.
            </li>
            <li>
              Google&apos;s use of advertising cookies enables it and its partners to serve ads to guests based on their visit to our site and/or other sites on the Internet.
            </li>
            <li>
              Guests may opt out of personalized advertising by visiting{" "}
              <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" style={{ color: "#a7553f", textDecoration: "underline" }}>
                Google Ads Settings
              </a>{" "}
              or{" "}
              <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" style={{ color: "#a7553f", textDecoration: "underline" }}>
                aboutads.info
              </a>
              . You can also learn more in{" "}
              <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" style={{ color: "#a7553f", textDecoration: "underline" }}>
                Google&apos;s Partner Sites Policy
              </a>
              .
            </li>
          </ul>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            4. Data Security
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            Host passwords are handled by Supabase authentication. Administrative sessions are signed by the application. HTTPS protection depends on the production hosting and TLS configuration.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            5. Retention &amp; Deletion
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7", marginBottom: "24px" }}>
            Expiring an invitation disables its guest link but does not automatically erase its records. Invitation and guest data remain stored until the host requests deletion or deletion is otherwise required. Hosts can contact support with the invitation link to request removal.
          </p>

          <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "22px", marginTop: "32px", marginBottom: "12px" }}>
            6. Contact
          </h2>
          <p style={{ color: "#544f49", lineHeight: "1.7" }}>
            Questions regarding this policy can be directed to <a href="mailto:support@traxva.in" style={{ color: "#a7553f", textDecoration: "underline" }}>support@traxva.in</a> or through Eantrax at <a href="https://eantrax.com" target="_blank" rel="noopener noreferrer" style={{ color: "#a7553f", textDecoration: "underline" }}>eantrax.com</a>.
          </p>
        </article>
      </div>
    </main>
  );
}
