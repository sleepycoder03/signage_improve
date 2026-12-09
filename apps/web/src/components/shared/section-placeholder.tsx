import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface SectionPlaceholderProps {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  children: ReactNode;
}

export function SectionPlaceholder({
  eyebrow,
  title,
  description,
  icon: Icon,
  badge = "功能结构预览",
  children,
}: SectionPlaceholderProps) {
  return (
    <div className="foundation-page">
      <header className="foundation-hero">
        <div>
          <p className="page-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="phase-chip"><Icon size={16} /><span>{badge}</span></div>
      </header>
      {children}
    </div>
  );
}
