import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Bot,
  Cpu,
  DollarSign,
  Settings,
  FileText,
  History,
  ListTodo,
  LogOut,
  ChevronRight
} from 'lucide-react';

const navItems = [
  { path: '/mission', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/mission/agents', icon: Bot, label: 'Agents' },
  { path: '/mission/models', icon: Cpu, label: 'Models' },
  { path: '/mission/costs', icon: DollarSign, label: 'Costs' },
  { path: '/mission/logs', icon: FileText, label: 'Logs' },
  { path: '/mission/history', icon: History, label: 'ChatGPT History' },
  { path: '/mission/config', icon: Settings, label: 'Config' },
];

export const Sidebar = () => {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 backdrop-blur-xl bg-black/40 border-r border-white/10 z-50 hidden md:flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-lg font-semibold text-white tracking-tight">Mission Control</h1>
            <p className="text-xs text-white/50">MoltBot Command Center</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/mission' && location.pathname.startsWith(item.path));
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group",
                isActive
                  ? "bg-blue-500/20 text-blue-400 border border-blue-500/30 shadow-lg shadow-blue-500/10"
                  : "text-white/60 hover:text-white hover:bg-white/5 border border-transparent"
              )}
            >
              <item.icon className={cn(
                "w-5 h-5 transition-colors",
                isActive ? "text-blue-400" : "text-white/40 group-hover:text-white/70"
              )} />
              <span>{item.label}</span>
              {isActive && (
                <ChevronRight className="w-4 h-4 ml-auto text-blue-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/5">
        <Link
          to="/"
          data-testid="nav-back-to-setup"
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/40 hover:text-white hover:bg-white/5 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span>Back to Setup</span>
        </Link>
      </div>
    </aside>
  );
};

export default Sidebar;
