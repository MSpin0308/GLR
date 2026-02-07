import React from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  ListTodo,
  MessageSquare,
  Users,
  XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export function HelpPanel({ onClose, onAskTeam }) {
  const sections = [
    {
      title: 'Traffic Light System',
      icon: Activity,
      items: [
        { status: 'green', text: 'All good - no action needed' },
        { status: 'yellow', text: 'Needs attention - click Quick Fix' },
        { status: 'red', text: 'Urgent action required - fix ASAP' }
      ]
    },
    {
      title: 'Today\'s Priorities',
      icon: ListTodo,
      text: 'Your top 3 most important tasks:',
      items: [
        'Review each priority',
        'Click Approve if it looks good',
        'Click Deny to postpone or reject',
        'All actions can be undone later'
      ]
    },
    {
      title: 'Money Numbers',
      icon: Info,
      text: 'Quick financial overview:',
      items: [
        'Green numbers = Good',
        'Red numbers = Need attention',
        'Arrows show trends vs last period',
        'Click any section for details'
      ]
    },
    {
      title: 'Approvals',
      icon: Clock,
      text: 'Requests waiting for you:',
      items: [
        'Review the impact of each request',
        'Approve if you agree with the change',
        'Deny if you need more information',
        'Click requester name to ask questions'
      ]
    },
    {
      title: 'Action Center',
      icon: Bell,
      text: 'Things that need your input:',
      items: [
        'Red dot = Urgent action needed',
        'Yellow dot = Important but not urgent',
        'Green dot = FYI, no action needed',
        'Click buttons to take action'
      ]
    },
    {
      title: 'Voice Controls',
      icon: Users,
      text: 'Talk to your team:',
      items: [
        '"Daily Standup" - Morning team meeting',
        '"Ask the Team" - Get help on any topic',
        'Creates tasks and notes automatically',
        'Everything is saved for later'
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-20 pb-8 px-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-gray-900/95 border border-white/10 rounded-xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-6 h-6 text-blue-400" />
            <h2 className="text-xl font-medium text-white">How to Use Mission Control</h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-white/60 hover:text-white"
          >
            <XCircle className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8">
          {sections.map((section, i) => (
            <div key={i} className="space-y-3">
              <div className="flex items-center gap-3">
                <section.icon className="w-5 h-5 text-blue-400" />
                <h3 className="font-medium text-white">{section.title}</h3>
              </div>
              
              {section.text && (
                <p className="text-sm text-white/60 ml-8">{section.text}</p>
              )}
              
              <div className="ml-8 space-y-2">
                {section.items.map((item, j) => (
                  <div key={j} className="flex items-start gap-2">
                    {section.title === 'Traffic Light System' ? (
                      <div className={`w-3 h-3 mt-1 rounded-full ${
                        item.status === 'green' ? 'bg-emerald-400' :
                        item.status === 'yellow' ? 'bg-amber-400' :
                        'bg-red-400'
                      }`} />
                    ) : (
                      <div className="w-1 h-1 mt-2 rounded-full bg-white/20" />
                    )}
                    <span className="text-sm text-white/80">
                      {section.title === 'Traffic Light System' ? item.text : item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Quick Actions */}
          <div className="border-t border-white/10 pt-6 mt-8">
            <h3 className="font-medium text-white mb-4">Need More Help?</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Button
                className="justify-start bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20"
                onClick={onAskTeam}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Ask the Team
              </Button>
              
              <Button
                className="justify-start bg-white/5 hover:bg-white/10 text-white border border-white/10"
                onClick={onClose}
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Got It
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}