import { CircleHelp, Cloud, FlaskConical, Menu } from "lucide-react";

interface TopbarProps {
  cloudConfigured: boolean;
}

export function Topbar({ cloudConfigured }: TopbarProps) {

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
        <div
          className={`cloud-state${cloudConfigured ? "" : " cloud-state--unconfigured"}`}
          title={cloudConfigured ? "云端模型密钥已在服务端配置" : "需要在服务端配置 AI_API_KEY 和 AI_BASE_URL"}
        >
          <Cloud size={16} aria-hidden="true" />
          <span>{cloudConfigured ? "云端能力已配置" : "云端能力待配置"}</span>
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
