import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { THREAD_OPTIONS } from '../copilot/copilotConfig.ts';
import type { ThreadId } from '../copilot/copilotConfig.ts';

const NAV_ITEMS = [
  { to: '/', label: 'Gallery', end: true },
  { to: '/playground', label: 'Playground', end: false },
  { to: '/chat-with-data', label: 'Chat With Data', end: false },
  { to: '/form-filling', label: 'Form Filling', end: false },
  { to: '/research-canvas', label: 'Research Canvas', end: false },
  { to: '/shared-state', label: 'Shared State', end: false },
  { to: '/state-machine', label: 'State Machine', end: false },
  { to: '/travel-planner', label: 'Travel Planner', end: false },
] as const;

export function AppShell({
  threadId,
  onThreadChange,
  children,
}: {
  threadId: ThreadId;
  onThreadChange: (threadId: ThreadId) => void;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand-block">
          <p className="eyebrow">CopilotKit Demo Gallery</p>
          <h1>新版能力重做 v1 功能体验</h1>
          <p className="brand-copy">
            同一个 Vite + Express 工程里演示多种 CopilotKit 交互模式与
            agent 工作流。
          </p>
        </div>

        <nav className="app-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <section className="thread-panel">
          <span className="thread-label">Conversation Thread</span>
          <div className="thread-grid">
            {THREAD_OPTIONS.map(({ id, label }) => (
              <button
                key={id}
                className={`thread-btn ${threadId === id ? 'active' : ''}`}
                onClick={() => onThreadChange(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="thread-help">
            用来快速演示同一套 UI 在不同线程上下文中的切换效果。
          </p>
        </section>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <div>
            <p className="eyebrow">Runtime</p>
            <h2>CopilotKit Next + Express</h2>
          </div>
          <div className="header-badge">{threadId}</div>
        </header>
        <div className="app-content">{children}</div>
      </div>
    </div>
  );
}
