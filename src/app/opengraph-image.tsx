import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "GT ECA Meena Educational & Welfare Association — Official Digital Platform";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#142157",
          color: "#FFFFFF",
          padding: "56px 64px",
          borderTop: "12px solid #C89B3C",
          borderBottom: "12px solid #C89B3C",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              padding: "10px 22px",
              borderRadius: "999px",
              border: "2px solid #C89B3C",
              color: "#C89B3C",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              fontFamily: "sans-serif",
            }}
          >
            EDUCATION · EMPOWERMENT · WELFARE
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#C89B3C",
              fontFamily: "sans-serif",
            }}
          >
            SANGAM—2026
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "980px" }}>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.12, color: "#FFFFFF" }}>
            GT ECA Meena Educational & Welfare Association
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.4,
              color: "rgba(255,255,255,0.86)",
              fontFamily: "sans-serif",
            }}
          >
            Scholarships · Confidential Student Welfare · Verified Alumni Directory · Career Referrals · Audited Transparency
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(200, 155, 60, 0.45)",
            paddingTop: "24px",
            fontFamily: "sans-serif",
            fontSize: 20,
            color: "rgba(255,255,255,0.8)",
          }}
        >
          <span>Engineering College Ajmer Community Platform · Batches 1998–2027</span>
          <span style={{ color: "#C89B3C", fontWeight: 700 }}>One Association · One Digital Platform</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
