import React, { useState, useMemo } from 'react';
import { Bot, Crown, Shield, Briefcase, Heart, ChevronDown, ChevronRight, Send, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import './OrgChart.css';

const DEPT_COLORS = {
  executive: { bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', glow: 'shadow-amber-500/20', line: '#f59e0b' },
  core: { bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', glow: 'shadow-blue-500/20', line: '#3b82f6' },
  control: { bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', text: 'text-emerald-400', glow: 'shadow-emerald-500/20', line: '#10b981' },
  operations: { bg: 'bg-sky-500/15', border: 'border-sky-500/30', text: 'text-sky-400', glow: 'shadow-sky-500/20', line: '#0ea5e9' },
  customer_people: { bg: 'bg-rose-500/15', border: 'border-rose-500/30', text: 'text-rose-400', glow: 'shadow-rose-500/20', line: '#f43f5e' }
};

function buildTree(agents, capabilities) {
  const nodesMap = {};
  
  // Create nodes for all agents
  agents.forEach(agent => {
    const caps = capabilities[agent.id] || {};
    nodesMap[agent.id] = {
      ...agent,
      caps,
      children: [],
      dualReports: []
    };
  });

  // Also add "wednesday" as an alias for "main"
  if (nodesMap['main']) {
    nodesMap['wednesday'] = nodesMap['main'];
  }

  const roots = [];
  const processed = new Set();

  // Build parent-child relationships
  agents.forEach(agent => {
    const caps = capabilities[agent.id] || {};
    const reportsTo = caps.reportsTo || agent.reportsTo || '';
    
    if (!reportsTo || agent.id === 'main') {
      if (!processed.has(agent.id)) {
        roots.push(nodesMap[agent.id]);
        processed.add(agent.id);
      }
      return;
    }

    // Split dual reports (e.g., "friday+saturday")
    const reportTargets = reportsTo.split('+').filter(Boolean);
    const primaryTarget = reportTargets[0];

    // Find primary parent
    const parent = nodesMap[primaryTarget];
    if (parent && parent.id !== agent.id) {
      parent.children.push(nodesMap[agent.id]);
      processed.add(agent.id);

      // Track secondary reports
      reportTargets.slice(1).forEach(secondary => {
        if (nodesMap[secondary] && secondary !== 'matt') {
          nodesMap[agent.id].dualReports.push(secondary);
        }
      });
    } else if (!processed.has(agent.id)) {
      // Orphan - attach to root
      roots.push(nodesMap[agent.id]);
      processed.add(agent.id);
    }
  });

  return roots;
}

function OrgNode({ node, onSelect, selectedId, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const dept = node.caps?.department || 'core';
  const colors = DEPT_COLORS[dept] || DEPT_COLORS.core;
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = selectedId === node.id;
  const modelShort = (node.model || '').split('/').pop();

  return (
    <li className="org-tree-item" data-testid={`org-node-${node.id}`}>
      <div
        className={`org-node ${isSelected ? 'org-node-selected' : ''}`}
        onClick={() => onSelect(node)}
      >
        <div className={`org-node-inner ${colors.bg} ${colors.border} ${isSelected ? `shadow-lg ${colors.glow}` : ''}`}>
          {/* Status indicator */}
          <div className={`org-node-status ${node.status === 'active' ? 'bg-emerald-400' : 'bg-white/20'}`} />
          
          {/* Main content */}
          <div className="org-node-content">
            <div className="org-node-name">
              {node.caps?.name || node.name}
              {node.is_default && (
                <Crown className="w-3 h-3 text-amber-400 inline ml-1" />
              )}
            </div>
            {node.caps?.role && (
              <div className="org-node-role">{node.caps.role}</div>
            )}
            <div className="org-node-model">{modelShort}</div>
          </div>

          {/* Dual report indicator */}
          {node.dualReports && node.dualReports.length > 0 && (
            <div className="org-node-dual" title={`Also reports to: ${node.dualReports.join(', ')}`}>
              <Users className="w-2.5 h-2.5" />
            </div>
          )}

          {/* Expand toggle */}
          {hasChildren && (
            <button
              className="org-node-toggle"
              onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
              data-testid={`org-toggle-${node.id}`}
            >
              {expanded
                ? <ChevronDown className="w-3 h-3" />
                : <ChevronRight className="w-3 h-3" />
              }
              <span className="org-toggle-count">{node.children.length}</span>
            </button>
          )}
        </div>
      </div>

      {/* Children */}
      {hasChildren && expanded && (
        <ul className="org-tree-children">
          {node.children.map(child => (
            <OrgNode
              key={child.id}
              node={child}
              onSelect={onSelect}
              selectedId={selectedId}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function OrgChart({ agents, capabilities, onDelegate, onClearSession }) {
  const [selectedNode, setSelectedNode] = useState(null);

  const tree = useMemo(() => buildTree(agents, capabilities), [agents, capabilities]);

  const handleSelect = (node) => {
    setSelectedNode(prev => prev?.id === node.id ? null : node);
  };

  return (
    <div className="org-chart-wrapper" data-testid="org-chart">
      {/* Selected agent detail panel */}
      {selectedNode && (
        <div className="org-detail-panel" data-testid="org-detail-panel">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 rounded-xl ${DEPT_COLORS[selectedNode.caps?.department]?.bg || 'bg-blue-500/15'} flex items-center justify-center`}>
              <Bot className={`w-5 h-5 ${DEPT_COLORS[selectedNode.caps?.department]?.text || 'text-blue-400'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-white font-medium">{selectedNode.caps?.name || selectedNode.name}</h4>
              <p className="text-xs text-white/40">{selectedNode.caps?.role || selectedNode.id}</p>
            </div>
            <button onClick={() => setSelectedNode(null)} className="text-white/30 hover:text-white text-lg leading-none">&times;</button>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-white/40">Model</span>
              <span className="text-white/70 font-mono">{(selectedNode.model || '').split('/').pop()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Status</span>
              <span className={selectedNode.status === 'active' ? 'text-emerald-400' : 'text-white/50'}>{selectedNode.status}</span>
            </div>
            {selectedNode.caps?.reportsTo && (
              <div className="flex justify-between">
                <span className="text-white/40">Reports to</span>
                <span className="text-white/70">{selectedNode.caps.reportsTo}</span>
              </div>
            )}
            {selectedNode.children?.length > 0 && (
              <div className="flex justify-between">
                <span className="text-white/40">Direct reports</span>
                <span className="text-white/70">{selectedNode.children.length}</span>
              </div>
            )}
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => onDelegate(selectedNode.id)}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-xs hover:bg-emerald-500/25 transition-colors"
              data-testid={`org-delegate-${selectedNode.id}`}
            >
              <Send className="w-3 h-3" /> Delegate
            </button>
            <button
              onClick={() => onClearSession(selectedNode.id)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs hover:text-red-400 hover:bg-red-500/10 transition-colors"
              data-testid={`org-clear-${selectedNode.id}`}
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
        </div>
      )}

      {/* Tree */}
      <div className="org-tree-scroll">
        <ul className="org-tree-root">
          {tree.map(root => (
            <OrgNode
              key={root.id}
              node={root}
              onSelect={handleSelect}
              selectedId={selectedNode?.id}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

export default OrgChart;
