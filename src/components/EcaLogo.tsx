"use client";

import React from "react";

interface EcaLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Official Engineering College, Ajmer circular emblem without any extra box background.
 */
export function EcaLogo({
  size = 48,
  className = "",
  alt = "Engineering College Ajmer Emblem",
}: EcaLogoProps) {
  return (
    <img
      src="/eca-logo.png"
      alt={alt}
      width={size}
      height={size}
      className={`object-contain rounded-full shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
