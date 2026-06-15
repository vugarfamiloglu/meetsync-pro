import { useState } from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { Icon } from './icons.jsx';
import { useUi } from './theme.jsx';
import Toaster from './components/Toaster.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';
import MeetingModal from './components/MeetingModal.jsx';
import Dashboard from './views/Dashboard.jsx';
import Meetings from './views/Meetings.jsx';
import CalendarView from './views/CalendarView.jsx';
import Team from './views/Team.jsx';
import Logs from './views/Logs.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', group: 'Overview' },
  { to: '/calendar', label: 'Calendar', icon: 'calendar', group: 'Planning' },
  { to: '/meetings', label: 'Meetings', icon: 'meetings', group: 'Planning' },
  { to: '/team', label: 'Team & Availability', icon: 'team', group: 'People' },
  { to: '/logs', label: 'System Log', icon: 'logs', group: 'Operations' },
];
const TITLES = {
  '/': ['Overview', 'Dashboard'], '/calendar': ['Planning', 'Calendar'],
  '/meetings': ['Planning', 'Meetings'], '/team': ['People', 'Team & Availability'],
  '/logs': ['Operations', 'System Log'],
};

export default function App() {
  const ui = useUi();
  const loc = useLocation();
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('ms-nav') !== '0'; } catch { return true; } });
  const toggleNav = () => setOpen((o) => { const n = !o; try { localStorage.setItem('ms-nav', n ? '1' : '0'); } catch {} return n; });
  const [crumb, title] = TITLES[loc.pathname] || ['MeetSync', 'MeetSync Pro'];

  const groups = [...new Set(NAV.map((n) => n.group))];

  return (
    <div className={'shell' + (open ? '' : ' closed')}>
      <div className="backdrop" onClick={toggleNav} />
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Icon name="calendar" size={20} /></span>
          <div><div className="brand-word">MeetSync Pro</div><div className="brand-sub">SCHEDULER</div></div>
        </div>
        <nav style={{ flex: 1 }}>
          {groups.map((g) => (
            <div key={g}>
              <div className="nav-label">{g}</div>
              {NAV.filter((n) => n.group === g).map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                  <Icon name={n.icon} /><span>{n.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">Meeting scheduler with calendar sync.<br />Node · React · SQLite</div>
      </aside>

      <header className="topbar">
        <button className="hamb" onClick={toggleNav} title="Toggle sidebar"><Icon name="menu" /></button>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span className="crumb">{crumb}</span><span className="ttitle">{title}</span>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-primary" onClick={() => ui.openMeeting({})}><Icon name="plus" size={16} /> Schedule</button>
          <button className="icon-btn" onClick={ui.toggleTheme} title="Toggle theme">
            <Icon name={ui.theme === 'dark' ? 'sun' : 'moon'} size={17} />
          </button>
        </div>
      </header>

      <main className="work">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/calendar" element={<CalendarView />} />
          <Route path="/meetings" element={<Meetings />} />
          <Route path="/team" element={<Team />} />
          <Route path="/logs" element={<Logs />} />
        </Routes>
      </main>

      <Toaster />
      <ConfirmModal />
      {ui.meetingModal && <MeetingModal />}
    </div>
  );
}
