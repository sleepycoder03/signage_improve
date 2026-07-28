import { CircleHelp, Cloud, FlaskConical, Menu } from "lucide-react";

export function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar__mobile-brand">
        <button className="icon-button" aria-label="打开导航菜单" type="button">
          <Menu size={21} />
        </button>
        <span>安全标识评估</span>
      </div>
      <div className="environment-badge">
        <FlaskConical size={16} aria-hidden="true" />
        <span>研究演示环境</span>
      </div>
      <div className="topbar__actions">
        <div className="cloud-state" title="部分分析步骤将调用云端模型">
          <Cloud size={16} aria-hidden="true" />
          <span>云端能力已连接</span>
          <i aria-hidden="true" />
        </div>
        <button className="icon-button" aria-label="查看帮助" type="button">
          <CircleHelp size={20} />
        </button>
        <div className="researcher-avatar" aria-label="本地研究用户">研</div>
      </div>
    </header>
  );
}
