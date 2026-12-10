import type { ReactNode } from 'react'

interface AuthPageLayoutProps {
  children: ReactNode
}

function AuthPageLayout({ children }: AuthPageLayoutProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-visual">
        <div className="auth-visual-brand">
          <span aria-hidden="true">🎓</span>
          <strong>校园寻物平台</strong>
        </div>

        <div className="auth-visual-content">
          <div className="auth-visual-copy">
            <span>LOST &amp; FOUND</span>
            <h1>让遗失物品更快回归</h1>
            <p>发布信息，验证归属，沟通归还</p>
          </div>

          <div className="auth-connection" aria-hidden="true">
            <span className="auth-connection-node">遗失</span>
            <span className="auth-connection-line" />
            <span className="auth-connection-node">招领</span>
          </div>
        </div>
      </aside>

      <main className="auth-main">{children}</main>
    </div>
  )
}

export default AuthPageLayout
