"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root layout error caught by global-error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0d1512",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "440px",
            width: "100%",
            textAlign: "center",
            padding: "36px 24px",
            borderRadius: "20px",
            border: "1px solid rgba(223, 183, 108, 0.35)",
            background: "rgba(255, 255, 255, 0.04)",
          }}
        >
          <h2 style={{ margin: "0 0 12px", fontSize: "1.4rem" }}>Something went wrong</h2>
          <p style={{ margin: "0 0 24px", color: "rgba(255, 255, 255, 0.72)", fontSize: "0.95rem" }}>
            An unexpected error occurred while rendering this page.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: "#dfb76c",
              color: "#0d1512",
              border: "none",
              borderRadius: "999px",
              padding: "10px 22px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
