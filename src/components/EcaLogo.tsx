"use client";

import React from "react";
import Image from "next/image";

interface EcaLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Official GT ECA Meena Educational & Welfare Association emblem.
 */
export function EcaLogo({
  size = 48,
  className = "",
  alt = "GT ECA Meena Educational and Welfare Association Logo",
}: EcaLogoProps) {
  return (
    <Image
      src="/eca-logo.jpg"
      alt={alt}
      width={size}
      height={size}
      className={`object-contain rounded-xl bg-white p-0.5 ring-1 ring-gold/45 shadow-sm shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
