import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

interface AppShellProps {
  children: ReactNode;
  pathname: string;
  cloudConfigured?: boolean;
}

export function AppShell({ children, pathname, cloudConfigured = false }: AppShellProps) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <Sidebar pathname={pathname} />
      <div className="app-frame">
        <Topbar cloudConfigured={cloudConfigured} />
        <main className="main-content" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
