import { Link, NavLink, useLocation } from 'react-router-dom';
import { TopBar } from './TopBar';

const sectionLabel = (pathname: string): string => {
  if (pathname.startsWith('/projects/new')) return 'Create Project';
  if (pathname.startsWith('/project/')) return 'Project Detail';
  if (pathname.startsWith('/planning')) return 'Weekly Planning';
  if (pathname.startsWith('/review')) return 'Weekly Review';
  if (pathname.startsWith('/data')) return 'Data Import / Export';
  if (pathname.startsWith('/settings')) return 'Settings';
  if (pathname.startsWith('/debug')) return 'Debug';
  if (pathname.startsWith('/checkin')) return 'Check-in';
  return 'Dashboard';
};

export const Layout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const current = sectionLabel(location.pathname);

  return (
    <div className="app-shell">
      <aside className="hier-nav" data-testid="hier-nav">
        <Link to="/" className="brand" data-testid="nav-home">Momentum OS</Link>
        <p className="brand-sub">Plan goals, execute steps, sync calendar.</p>

        <div className="nav-group">
          <p className="nav-label">Overview</p>
          <NavLink to="/" end data-testid="nav-dashboard">Dashboard</NavLink>
          <NavLink to="/projects/new" data-testid="nav-create-project">Create Project</NavLink>
        </div>

        <div className="nav-group">
          <p className="nav-label">Execution</p>
          <NavLink to="/planning" data-testid="nav-planning">Weekly Planning</NavLink>
          <NavLink to="/review" data-testid="nav-review">Weekly Review</NavLink>
        </div>

        <div className="nav-group">
          <p className="nav-label">Data + System</p>
          <NavLink to="/data" data-testid="nav-data">Data Import / Export</NavLink>
          <NavLink to="/settings" data-testid="nav-settings">Settings</NavLink>
          <NavLink to="/debug" data-testid="nav-debug">Debug Logs</NavLink>
        </div>
      </aside>

      <div className="content-shell">
        <TopBar />
        <header className="content-head">
          <p className="crumb">Momentum OS / {current}</p>
          <h1 className="section-title">{current}</h1>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
};
