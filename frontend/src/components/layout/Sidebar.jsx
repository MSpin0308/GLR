import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Activity,
  ListTodo,
  Bot,
  Mic,
  Settings,
  FileText,
  Bell,
  Shield,
  DollarSign,
  Users,
  ChevronRight,
  HelpCircle,
  Gauge,
  ExternalLink
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const navigation = [
  {
    name: 'Mission Control',
    href: '/',
    icon: LayoutDashboard,
    title: 'Your command center - see everything at a glance'
  },
  {
    name: 'Tasks & Projects',
    href: '/workshop',
    icon: ListTodo,
    title: 'Review and manage all ongoing work'
  },
  {
    name: 'Team Chat',
    href: '/voice',
    icon: Mic,
    title: 'Talk to Wednesday and the team'
  },
  {
    name: 'Agent Hub',
    href: '/agents',
    icon: Bot,
    title: 'Manage all 21 agents and org chart'
  },
  {
    name: 'Approvals',
    href: '/approvals',
    icon: Activity,
    title: 'Review and approve pending requests'
  },
  {
    name: 'System Health',
    href: '/health',
    icon: Shield,
    title: 'Check system status and security'
  },
  {
    name: 'Financial Overview',
    href: '/financials',
    icon: DollarSign,
    title: 'Track revenue, costs and budgets'
  },
  {
    name: 'Notifications',
    href: '/notifications',
    icon: Bell,
    title: 'See actions that need your attention'
  }
];

const secondaryNavigation = [
  {
    name: 'Settings',
    href: '/settings',
    icon: Settings,
    title: 'Configure your preferences'
  },
  {
    name: 'Help & Support',
    href: '/help',
    icon: HelpCircle,
    title: 'Get help using Mission Control'
  }
];

export function Sidebar() {
  const location = useLocation();

  const isActive = (href) => {
    if (href === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(href);
  };

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-72 lg:flex-col">
      <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-gray-900/75 backdrop-blur-md px-6 pb-4 border-r border-white/10">
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-heading font-bold text-white">
              Mission Control
            </span>
          </Link>
        </div>

        {/* Operator Cockpit - External Link */}
        <a
          href={`${API_URL}/api/cockpit/ui`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-x-3 rounded-lg p-2.5 text-sm font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
          data-testid="nav-cockpit"
        >
          <Gauge className="h-5 w-5 shrink-0" />
          Operator Cockpit
          <ExternalLink className="ml-auto h-4 w-4 text-emerald-400/50" />
        </a>

        {/* Main Navigation */}
        <nav className="flex flex-1 flex-col">
          <ul role="list" className="flex flex-1 flex-col gap-y-7">
            <li>
              <ul role="list" className="-mx-2 space-y-1">
                {navigation.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.name}>
                      <Link
                        to={item.href}
                        className={`
                          group flex gap-x-3 rounded-lg p-2 text-sm leading-6
                          ${active
                            ? 'bg-white/10 text-white'
                            : 'text-white/60 hover:text-white hover:bg-white/5'
                          }
                        `}
                        title={item.title}
                      >
                        <item.icon className={`h-6 w-6 shrink-0 ${active ? 'text-blue-400' : 'text-white/40'}`} />
                        {item.name}
                        {active && <ChevronRight className="ml-auto h-5 w-5 text-white/20" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>

            {/* Secondary Navigation */}
            <li>
              <div className="text-xs font-semibold leading-6 text-white/40">Support</div>
              <ul role="list" className="-mx-2 mt-2 space-y-1">
                {secondaryNavigation.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.name}>
                      <Link
                        to={item.href}
                        className={`
                          group flex gap-x-3 rounded-lg p-2 text-sm leading-6
                          ${active
                            ? 'bg-white/10 text-white'
                            : 'text-white/60 hover:text-white hover:bg-white/5'
                          }
                        `}
                        title={item.title}
                      >
                        <item.icon className={`h-6 w-6 shrink-0 ${active ? 'text-blue-400' : 'text-white/40'}`} />
                        {item.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}