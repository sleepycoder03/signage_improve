import { BadgeCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { primaryNavigation } from "./navigation";

interface SidebarProps {
  pathname: string;
}

function isCurrentPath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === href;
  return pathname.startsWith(href);
}

export function Sidebar({ pathname }: SidebarProps) {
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
        {primaryNavigation.map(({ label, href, icon: Icon }) => {
          const current = isCurrentPath(pathname, href);
          return (
            <Link
              className={`nav-link${current ? " nav-link--current" : ""}`}
              href={href}
              key={href}
              aria-current={current ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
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
