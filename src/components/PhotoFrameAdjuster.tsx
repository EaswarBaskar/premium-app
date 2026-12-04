"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, RotateCcw, SlidersHorizontal, X, ZoomIn } from "lucide-react";

export type FrameShape = "watercolor" | "arch" | "polaroid" | "circle" | "card";

export interface PhotoFrameAdjusterProps {
  imageSrc: string;
  frameShape: FrameShape;
  title?: string;
  isSaving?: boolean;
  onCancel: () => void;
  onApply: (croppedFile: File) => void | Promise<void>;
}

export function getFrameShapeForLayout(layoutType?: string, slot: "cover" | "gallery" = "cover"): FrameShape {
  const norm = (layoutType || "classic").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (norm === "watercolor" || norm === "watercolorromance") {
    return slot === "cover" ? "watercolor" : "circle";
  }
  if (norm === "botanical3d" || norm === "floatingbotanicals") {
    return "arch";
  }
  if (norm === "polaroid" || norm === "scrapbookpolaroid") {
    return "polaroid";
  }
  return "card";
}

function getFrameStyle(shape: FrameShape): React.CSSProperties {
  switch (shape) {
    case "watercolor":
      return {
        width: "100%",
        maxWidth: "360px",
        height: "240px",
        borderRadius: "44% 56% 52% 48% / 38% 42% 58% 62%",
        border: "5px solid #ffffff",
        boxShadow: "0 16px 36px rgba(130, 95, 95, 0.2)",
      };
    case "arch":
      return {
        width: "240px",
        height: "280px",
        borderRadius: "140px 140px 14px 14px",
        border: "5px solid #ffffff",
        boxShadow: "0 16px 36px rgba(41, 56, 45, 0.18)",
      };
    case "circle":
      return {
        width: "240px",
        height: "240px",
        borderRadius: "50%",
        border: "5px solid #ffffff",
        boxShadow: "0 16px 36px rgba(95, 70, 85, 0.18)",
      };
    case "polaroid":
      return {
        width: "270px",
        height: "270px",
        borderRadius: "4px",
        border: "12px solid #ffffff",
        borderBottomWidth: "38px",
        boxShadow: "0 18px 40px rgba(45, 34, 24, 0.22)",
        transform: "rotate(-2deg)",
      };
    default:
      return {
        width: "100%",
        maxWidth: "360px",
        height: "230px",
        borderRadius: "16px",
        border: "3px solid #ffffff",
        boxShadow: "0 16px 36px rgba(24, 20, 15, 0.18)",
      };
  }
}

export default function PhotoFrameAdjuster({
  imageSrc,
  frameShape,
  title = "Adjust Photo in Frame",
  isSaving = false,
  onCancel,
  onApply,
}: PhotoFrameAdjusterProps) {
  const [zoom, setZoom] = useState(1);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragStart({ x: e.clientX, y: e.clientY, startX: posX, startY: posY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    const sensitivity = 0.28 / zoom;
    setPosX(Math.min(100, Math.max(0, dragStart.startX - dx * sensitivity)));
    setPosY(Math.min(100, Math.max(0, dragStart.startY - dy * sensitivity)));
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  const handleReset = () => {
    setZoom(1);
    setPosX(50);
    setPosY(50);
  };

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    if (!img || !imgDims) return;

    const isSquareOrTall = frameShape === "circle" || frameShape === "arch" || frameShape === "polaroid";
    const targetW = isSquareOrTall ? 1000 : 1200;
    const targetH = frameShape === "arch" ? 1160 : isSquareOrTall ? 1000 : 800;

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgAspect = imgDims.w / imgDims.h;
    const targetAspect = targetW / targetH;

    // Compute cover-fit source rectangle, then apply zoom & posX/posY
    let baseCropW = imgDims.w;
    let baseCropH = imgDims.h;
    if (imgAspect > targetAspect) {
      baseCropW = imgDims.h * targetAspect;
    } else {
      baseCropH = imgDims.w / targetAspect;
    }

    const cropW = baseCropW / zoom;
    const cropH = baseCropH / zoom;
    const maxOffsetX = Math.max(0, imgDims.w - cropW);
    const maxOffsetY = Math.max(0, imgDims.h - cropH);
    const sx = maxOffsetX * (posX / 100);
    const sy = maxOffsetY * (posY / 100);

    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9)
    );
    if (!blob) return;
    const file = new File([blob], `adjusted-photo-${Date.now()}.jpg`, { type: "image/jpeg" });
    await onApply(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1200,
        background: "rgba(20, 16, 13, 0.72)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        style={{
          background: "#fffdf9",
          borderRadius: "20px",
          width: "100%",
          maxWidth: "460px",
          padding: "22px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.35)",
          border: "1px solid rgba(180, 148, 91, 0.35)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "15px", color: "#2b241d" }}>
            <SlidersHorizontal size={16} /> {title}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close adjuster"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#6b5f52",
              padding: "4px",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: "12px", color: "#736658", margin: "0 0 16px" }}>
          Drag inside the frame or use the sliders below to position &amp; zoom your photo.
        </p>

        {/* Frame Preview */}
        <div
          style={{
            background: "radial-gradient(circle, rgba(235, 198, 206, 0.25), rgba(247, 243, 236, 0.8))",
            borderRadius: "14px",
            padding: "20px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            marginBottom: "16px",
            overflow: "hidden",
          }}
        >
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              ...getFrameStyle(frameShape),
              backgroundImage: `url(${imageSrc})`,
              backgroundSize: `${zoom * 100}%`,
              backgroundPosition: `${posX}% ${posY}%`,
              backgroundRepeat: "no-repeat",
              cursor: dragStart ? "grabbing" : "grab",
              touchAction: "none",
              userSelect: "none",
            }}
          />
        </div>

        {/* Sliders */}
        <div style={{ display: "grid", gap: "10px", marginBottom: "18px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: "#4e4338" }}>
            <span style={{ width: "86px", display: "flex", alignItems: "center", gap: "5px" }}>
              <ZoomIn size={13} /> Zoom ({zoom.toFixed(1)}x)
            </span>
            <input
              type="range"
              min={1}
              max={2.5}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              style={{ flex: 1 }}
            />
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: "#4e4338" }}>
            <span style={{ width: "86px" }}>Horizontal</span>
            <input
              type="range"
              min={0}
              max={100}
              value={posX}
              onChange={(e) => setPosX(Number(e.target.value))}
              style={{ flex: 1 }}
            />
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: "#4e4338" }}>
            <span style={{ width: "86px" }}>Vertical</span>
            <input
              type="range"
              min={0}
              max={100}
              value={posY}
              onChange={(e) => setPosY(Number(e.target.value))}
              style={{ flex: 1 }}
            />
          </label>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              background: "transparent",
              border: "1px solid #d5cab9",
              color: "#574b3e",
              padding: "9px 14px",
              borderRadius: "999px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <RotateCcw size={13} /> Reset
          </button>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              onClick={onCancel}
              style={{
                background: "#f2ece2",
                border: "none",
                color: "#4d4236",
                padding: "9px 16px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving || !imgDims}
              onClick={handleApplyCrop}
              style={{
                background: "#8b6f47",
                border: "none",
                color: "#ffffff",
                padding: "9px 18px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: isSaving ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                opacity: isSaving ? 0.7 : 1,
              }}
            >
              <Check size={14} /> {isSaving ? "Saving..." : "Apply to Frame"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
