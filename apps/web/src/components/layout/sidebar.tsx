"use client";

import { useState } from "react";
import { BadgeCheck, ChevronDown, ChevronRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { primaryNavigation, type NavigationSection } from "./navigation";

interface SidebarProps {
  pathname: string;
}

function isCurrentPath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === href;
  return pathname.startsWith(href);
}

function isSectionActive(section: NavigationSection, pathname: string): boolean {
  if (section.href) return isCurrentPath(pathname, section.href);
  return section.children?.some((child) => isCurrentPath(pathname, child.href)) ?? false;
}

export function Sidebar({ pathname }: SidebarProps) {
  const initiallyOpen = primaryNavigation
    .filter((section) => section.children?.some((child) => isCurrentPath(pathname, child.href)))
    .map((section) => section.label);

  const [openGroups, setOpenGroups] = useState<string[]>(initiallyOpen);

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  return (
    <aside className="sidebar">
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true">
          <ShieldCheck size={25} strokeWidth={1.8} />
        </div>
        <div>
          <p className="brand-kicker">SIGN STUDY</p>
          <p className="brand-name">适老化安全标识<br />评估平台</p>
        </div>
      </div>

      <nav className="primary-nav" aria-label="主导航">
        <p className="nav-eyebrow">研究工作区</p>
        {primaryNavigation.map((section) => {
          if (section.children?.length) {
            const expanded = openGroups.includes(section.label);
            const Icon = section.icon;
            return (
              <div className="nav-group" key={section.label}>
                <button
                  type="button"
                  className={`nav-group__toggle${
                    isSectionActive(section, pathname) ? " nav-group__toggle--current" : ""
                  }`}
                  aria-expanded={expanded}
                  onClick={() => toggleGroup(section.label)}
                >
                  <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  <span>{section.label}</span>
                  <span className="nav-group__chevron" aria-hidden="true">
                    {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </span>
                </button>
                {expanded && (
                  <div className="nav-group__items">
                    {section.children.map((child) => {
                      const current = isCurrentPath(pathname, child.href);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          className={`nav-sublink${current ? " nav-sublink--current" : ""}`}
                          aria-current={current ? "page" : undefined}
                        >
                          <span>{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          const Icon = section.icon;
          const current = isCurrentPath(pathname, section.href ?? "#");
          return (
            <Link
              key={section.label}
              href={section.href ?? "#"}
              className={`nav-link${current ? " nav-link--current" : ""}`}
              aria-current={current ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              <span>{section.label}</span>
            </Link>
          );
        })}
      </nav>

      <section className="version-card" aria-labelledby="version-card-title">
        <div className="version-card__heading">
          <BadgeCheck size={17} aria-hidden="true" />
          <h2 id="version-card-title">当前研究基线</h2>
        </div>
        <dl className="version-list">
          <div>
            <dt>评分体系</dt>
            <dd>适老化指南 v1.2</dd>
          </div>
          <div>
            <dt>标准规则包</dt>
            <dd>GB 规则包 2026.07</dd>
          </div>
        </dl>
        <Link className="version-link" href="/scoring-profiles">查看版本依据 →</Link>
      </section>
    </aside>
  );
}
