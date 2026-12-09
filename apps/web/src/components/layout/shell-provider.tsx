"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "./app-shell";

interface ShellProviderProps {
  children: ReactNode;
  cloudConfigured: boolean;
}

export function ShellProvider({ children, cloudConfigured }: ShellProviderProps) {
  const pathname = usePathname();
  return <AppShell pathname={pathname} cloudConfigured={cloudConfigured}>{children}</AppShell>;
}
