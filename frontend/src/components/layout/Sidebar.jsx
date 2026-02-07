import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Bot,
  Cpu,
  DollarSign,
  Settings,
  FileText,
  History,
  LogOut,
  ChevronRight,
  ExternalLink,
  Terminal,
  Key,
  ListTodo,
  Mic,
  Activity,
  Shield,
  BookOpen,
  Calendar,
  BarChart3,
  Search,
  Menu,
  X,
  Users,
  GitFork
} from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/voice', icon: Mic, label: 'Voice Chat' },
  { path: '/workshop', icon: ListTodo, label: 'Workshop' },
  { path: '/docs', icon: BookOpen, label: 'DocuDigest' },
  { path: '/agents', icon: Bot, label: 'Agent Hub' },
  { path: '/subagents', icon: GitFork, label: 'Sub-Agents' },
  { path: '/research', icon: Search, label: 'Research' },
  { path: '/scheduler', icon: Calendar, label: 'Scheduler' },
  { path: '/models', icon: Cpu, label: 'Models' },
  { path: '/providers', icon: Key, label: 'API Providers' },
  { path: '/costs', icon: DollarSign, label: 'Cost Control' },
  { path: '/insights', icon: BarChart3, label: 'BI Insights' },
  { path: '/monitoring', icon: Activity, label: 'Monitoring' },
  { path: '/security', icon: Shield, label: 'Security' },
  { path: '/logs', icon: FileText, label: 'Logs' },
  { path: '/history', icon: History, label: 'ChatGPT History' },
  { path: '/team', icon: Users, label: 'Team Access' },
  { path: '/config', icon: Settings, label: 'Config' },
];

export const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/auth/me`, { withCredentials: true });
        setUser(response.data);
      } catch (e) {}
    };
    fetchUser();
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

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
    try {
      await axios.post(`${API_URL}/api/auth/logout`, {}, { withCredentials: true });
    } catch (e) {}
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-base font-semibold text-white tracking-tight">Mission Control</h1>
            <p className="text-[10px] text-white/50">Weekly AI</p>
          </div>
          {/* Mobile close button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto md:hidden text-white/40 hover:text-white"
            data-testid="close-mobile-nav"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* User Info */}
      {user && (
        <div className="px-4 py-2.5 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            {user.picture ? (
              <img src={user.picture} alt={user.name} className="w-7 h-7 rounded-full" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
                <span className="text-[10px] text-white/60">{user.name?.[0]?.toUpperCase()}</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-[10px] text-white/40 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/' && location.pathname.startsWith(item.path));
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group",
                isActive
                  ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                  : "text-white/60 hover:text-white hover:bg-white/5 border border-transparent"
              )}
            >
              <item.icon className={cn(
                "w-4 h-4 transition-colors shrink-0",
                isActive ? "text-blue-400" : "text-white/40 group-hover:text-white/70"
              )} />
              <span className="truncate">{item.label}</span>
              {isActive && (
                <ChevronRight className="w-3.5 h-3.5 ml-auto text-blue-400 shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-white/5 space-y-1.5">
        <button
          onClick={handleOpenControlUI}
          data-testid="nav-control-ui"
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all"
        >
          <Terminal className="w-4 h-4" />
          <span>OpenClaw Control UI</span>
          <ExternalLink className="w-3.5 h-3.5 ml-auto" />
        </button>
        
        <button
          onClick={handleLogout}
          data-testid="nav-logout"
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-white/40 hover:text-white hover:bg-white/5 transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-50 md:hidden w-10 h-10 rounded-xl bg-black/60 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/70 hover:text-white"
        data-testid="mobile-nav-toggle"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-full w-64 backdrop-blur-xl bg-[#0a0a0c]/95 border-r border-white/10 z-50 flex flex-col transition-transform duration-200 md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 backdrop-blur-xl bg-black/40 border-r border-white/10 z-50 hidden md:flex flex-col">
        {sidebarContent}
      </aside>
    </>
  );
};

export default Sidebar;
