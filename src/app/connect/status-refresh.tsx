"use client";

import { useEffect } from "react";

export function ConnectStatusRefresh({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => window.location.reload(), 5000);
    return () => window.clearTimeout(timer);
  }, [active]);
  return null;
}
