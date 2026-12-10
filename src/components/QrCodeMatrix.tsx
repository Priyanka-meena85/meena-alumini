"use client";

import React from "react";

interface QrCodeMatrixProps {
  value: string;
  size?: number;
  inverted?: boolean;
}

/**
 * Deterministic visual QR-style verification matrix strictly using Navy (#0B1F3A) and Ivory (#FAF7F0)
 * with Muted Gold (#C89B3C) corner alignment markers.
 */
export function QrCodeMatrix({ value, size = 96, inverted = false }: QrCodeMatrixProps) {
  const grid = 15;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const fg = inverted ? "#FFFFFF" : "#142157";
  const bg = inverted ? "#142157" : "#FFFFFF";
  const accent = "#C89B3C";

  const isFinderZone = (r: number, c: number) => {
    const topLeft = r < 4 && c < 4;
    const topRight = r < 4 && c >= grid - 4;
    const bottomLeft = r >= grid - 4 && c < 4;
    return topLeft || topRight || bottomLeft;
  };

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      if (isFinderZone(r, c)) continue;
      const bitSeed = (hash ^ (r * 31 + c * 17)) >>> 0;
      const active = bitSeed % 2 === 0 || (r + c + value.length) % 5 === 0;
      if (active) {
        cells.push(
          <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={0.86} height={0.86} rx={0.14} fill={fg} />
        );
      }
    }
  }

  const renderFinder = (x: number, y: number) => (
    <g>
      <rect x={x} y={y} width={3.6} height={3.6} rx={0.4} fill="none" stroke={accent} strokeWidth={0.55} />
      <rect x={x + 1.05} y={y + 1.05} width={1.5} height={1.5} rx={0.2} fill={fg} />
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid + 2} ${grid + 2}`}
      aria-label={`Verification QR matrix for ${value}`}
      className="rounded-md border border-gold/50 shrink-0"
      style={{ backgroundColor: bg }}
    >
      {renderFinder(1.1, 1.1)}
      {renderFinder(grid - 2.7, 1.1)}
      {renderFinder(1.1, grid - 2.7)}
      {cells}
    </svg>
  );
}
