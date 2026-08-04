import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Bot, Cpu, DollarSign, Settings, FileText, History,
  LogOut, ChevronRight, ExternalLink, Terminal, Key, ListTodo, Mic,
  Activity, Shield, BookOpen, Calendar, BarChart3, Search, Menu, X,
  Users, GitFork, Gauge, Network
} from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const navSections = [
  {
    label: 'Core',
    items: [
      { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
      { path: '/voice', icon: Mic, label: 'Voice Chat' },
      { path: '/workshop', icon: ListTodo, label: 'Workshop' },
      { path: '/docs', icon: BookOpen, label: 'DocuDigest' },
    ]
  },
  {
    label: 'Agents',
    items: [
      { path: '/agents', icon: Bot, label: 'Agent Hub' },
      { path: '/subagents', icon: GitFork, label: 'Sub-Agents' },
      { path: '/research', icon: Search, label: 'Research' },
    ]
  },
  {
    label: 'Operations',
    items: [
      { path: '/scheduler', icon: Calendar, label: 'Scheduler' },
      { path: '/models', icon: Cpu, label: 'Models' },
      { path: '/providers', icon: Key, label: 'API Providers' },
      { path: '/costs', icon: DollarSign, label: 'Cost Control' },
      { path: '/insights', icon: BarChart3, label: 'BI Insights' },
    ]
  },
  {
    label: 'System',
    items: [
      { path: '/monitoring', icon: Activity, label: 'Monitoring' },
      { path: '/security', icon: Shield, label: 'Security' },
      { path: '/logs', icon: FileText, label: 'Logs' },
      { path: '/team', icon: Users, label: 'Team Access' },
      { path: '/history', icon: History, label: 'ChatGPT History' },
      { path: '/config', icon: Settings, label: 'Config' },
    ]
  }
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/auth/me`, { withCredentials: true });
        setUser(res.data);
      } catch (e) {}
    };
    fetchUser();
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const handleOpenControlUI = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/openclaw/token`, { withCredentials: true });
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const gatewayWsUrl = `${wsProtocol}//${window.location.host}/api/openclaw/ws`;
      window.location.href = `${API_URL}/api/openclaw/ui/?gatewayUrl=${encodeURIComponent(gatewayWsUrl)}&token=${encodeURIComponent(res.data.token)}`;
    } catch (e) {
      console.error('Failed to get token');
    }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API_URL}/api/auth/logout`, {}, { withCredentials: true }); } catch (e) {}
    navigate('/login', { replace: true });
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="font-heading text-sm font-semibold text-white tracking-tight">Mission Control</h1>
            <p className="text-[10px] text-white/40">Weekly AI</p>
          </div>
          <button onClick={() => setMobileOpen(false)} className="md:hidden text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* User */}
      {user && (
        <div className="px-4 py-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            {user.picture ? (
              <img src={user.picture} alt="" className="w-6 h-6 rounded-full" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                <span className="text-[9px] text-white/50">{user.name?.[0]?.toUpperCase()}</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white truncate">{user.name}</p>
            </div>
          </div>
        </div>
      )}

      {/* Cockpit Link */}
      <div className="px-3 pt-3">
        <a
          href={`${API_URL}/api/cockpit/ui`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
          data-testid="nav-cockpit"
        >
          <Gauge className="w-4 h-4 shrink-0" />
          Operator Cockpit
          <ExternalLink className="ml-auto w-3 h-3 text-emerald-400/40" />
        </a>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {navSections.map(section => (
          <div key={section.label}>
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-wider px-3 mb-1">{section.label}</p>
            <div className="space-y-0.5">
              {section.items.map(item => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all ${
                      active
                        ? 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                        : 'text-white/50 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <item.icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-400' : 'text-white/30'}`} />
                    <span className="truncate">{item.label}</span>
                    {active && <ChevronRight className="w-3 h-3 ml-auto text-blue-400/50" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/5 space-y-1">
        <button
          onClick={handleOpenControlUI}
          data-testid="nav-control-ui"
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-amber-400 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/15 transition-colors"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>OpenClaw UI</span>
          <ExternalLink className="w-3 h-3 ml-auto text-amber-400/40" />
        </button>
        <button
          onClick={handleLogout}
          data-testid="nav-logout"
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-white/30 hover:text-white hover:bg-white/5 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-3 left-3 z-50 md:hidden w-9 h-9 rounded-lg bg-black/60 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/60 hover:text-white"
        data-testid="mobile-nav-toggle"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Mobile sidebar */}
      <aside className={`fixed left-0 top-0 h-full w-60 bg-[#0a0a0c]/95 backdrop-blur-xl border-r border-white/10 z-50 flex flex-col transition-transform duration-200 md:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="fixed left-0 top-0 h-full w-60 bg-black/40 backdrop-blur-xl border-r border-white/10 z-50 hidden md:flex flex-col">
        {sidebarContent}
      </aside>
    </>
  );
}

export default Sidebar;
