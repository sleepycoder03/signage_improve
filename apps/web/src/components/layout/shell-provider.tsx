"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "./app-shell";

export function ShellProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <AppShell pathname={pathname}>{children}</AppShell>;
}
