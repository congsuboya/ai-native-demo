import { Link } from 'react-router-dom';
import { GALLERY_DEMOS } from '../lib/demoData.ts';

export function HomePage() {
  return (
    <section className="page-stack">
      <div className="hero-card">
        <p className="eyebrow">Overview</p>
        <h3>在一个工程里演示 7 类 CopilotKit / AG-UI 能力</h3>
        <p>
          这个 gallery 不是复刻旧版仓库代码，而是用你当前项目的新版
          runtime 和 UI 架构，重做 v1 官方示例的核心体验，并补充 shared state
          双向同步演示。
        </p>
      </div>

      <div className="page-grid">
        {GALLERY_DEMOS.map((demo) => (
          <article key={demo.path} className="feature-card">
            <p className="eyebrow">Demo</p>
            <h3>{demo.title}</h3>
            <p>{demo.description}</p>
            <ul>
              {demo.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            <Link className="primary-link" to={demo.path}>
              打开演示
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
