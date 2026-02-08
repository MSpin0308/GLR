// Operator Cockpit JavaScript
// Loads data from /root/clawd/state/cockpit-state.json and renders UI

const STATE_FILE = '/root/clawd/state/cockpit-state.json';
let cockpitState = null;

// Initialize cockpit on page load
document.addEventListener('DOMContentLoaded', () => {
    loadCockpitState();
    // Auto-refresh every 30 seconds
    setInterval(loadCockpitState, 30000);
});

// Load cockpit state from JSON file
async function loadCockpitState() {
    try {
        const response = await fetch(STATE_FILE);
        if (!response.ok) {
            throw new Error(`Failed to load state: ${response.statusText}`);
        }
        cockpitState = await response.json();
        renderAllSections();
    } catch (error) {
        console.error('Error loading cockpit state:', error);
        showErrorState();
    }
}

// Render all 8 sections
function renderAllSections() {
    if (!cockpitState) return;
    
    renderPriorities();
    renderSafetyStatus();
    renderMissions();
    renderTasks();
    renderApprovals();
    renderMoney();
    renderNotifications();
    // Help panel is static HTML, no rendering needed
}

// Section 1: Today's Priorities
function renderPriorities() {
    const container = document.getElementById('priorities-content');
    const priorities = cockpitState.priorities || [];
    
    if (priorities.length === 0) {
        container.innerHTML = '<div class="priorities-empty">No priorities for today. You\'re all caught up! 🎉</div>';
        return;
    }
    
    container.innerHTML = priorities.map((priority, index) => `
        <div class="priority-item">
            <div class="priority-header">
                <div class="priority-title">${index + 1}. ${escapeHtml(priority.title)}</div>
                <span class="priority-status ${priority.status}">${priority.status.toUpperCase()}</span>
            </div>
            <div class="priority-actions">
                ${renderPriorityActions(priority)}
            </div>
        </div>
    `).join('');
}

function renderPriorityActions(priority) {
    const actions = priority.actions || [];
    const actionButtons = {
        'approve': `<button class="btn-approve" onclick="handlePriorityAction(${priority.id}, 'approve')" title="Allow this work to proceed immediately">✅ Approve</button>`,
        'reject': `<button class="btn-reject" onclick="handlePriorityAction(${priority.id}, 'reject')" title="Stop this work from proceeding">❌ Reject</button>`,
        'review': `<button class="btn-secondary" onclick="handlePriorityAction(${priority.id}, 'review')" title="See full details before making a decision">📝 Review</button>`,
        'view_spend': `<button class="btn-action" onclick="handlePriorityAction(${priority.id}, 'view_spend')" title="See detailed breakdown of AI costs today">💰 View Spend</button>`,
        'activate_breakglass': `<button class="btn-action" onclick="handlePriorityAction(${priority.id}, 'activate_breakglass')" title="Override budget limits for urgent work (30-60 min window)">🚨 Activate Breakglass</button>`,
        'create_task': `<button class="btn-action" onclick="handlePriorityAction(${priority.id}, 'create_task')" title="Start a new business task">➕ Create Task</button>`
    };
    
    return actions.map(action => actionButtons[action] || '').join('');
}

// Section 2: Safety Status
function renderSafetyStatus() {
    const container = document.getElementById('safety-content');
    const safety = cockpitState.safety || {};
    
    container.innerHTML = `
        ${renderSafetyItem('💰 Cost Mode', safety.cost)}
        ${renderSafetyItem('🔒 Security', safety.security)}
        ${renderSafetyItem('⚙️ System', safety.system)}
    `;
}

function renderSafetyItem(label, item) {
    if (!item) return '';
    
    const statusColor = item.status;
    const indicator = {
        'green': '🟢',
        'yellow': '🟡',
        'red': '🔴'
    }[statusColor] || '⚪';
    
    return `
        <div class="safety-item">
            <div class="safety-header">
                <span class="safety-indicator ${statusColor}">${indicator}</span>
                <div>
                    <span class="safety-label">${label}:</span>
                    <span class="safety-status ${statusColor}">${escapeHtml(item.mode || item.message || 'Unknown')}</span>
                </div>
            </div>
            <div class="safety-description">
                <strong>What it means:</strong> ${escapeHtml(item.message)}
            </div>
            <div class="safety-action">
                <strong>Fix:</strong> ${escapeHtml(item.action)}
            </div>
        </div>
    `;
}

// Section 3: Active Missions
function renderMissions() {
    const container = document.getElementById('missions-content');
    const missions = cockpitState.missions || [];
    
    if (missions.length === 0) {
        container.innerHTML = `
            <div class="missions-empty">
                <p>(None active - click "+ Start Mission" to begin)</p>
                <button class="btn-action" onclick="startMission()" title="Begin tracking a new long-term project">➕ Start Mission</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = missions.map(mission => `
        <div class="mission-item">
            <div class="mission-title">${escapeHtml(mission.name)}</div>
            <div class="mission-progress">Progress: ${mission.progress || 0}%</div>
        </div>
    `).join('');
}

// Section 4: Tasks Summary
function renderTasks() {
    const container = document.getElementById('tasks-content');
    const tasks = cockpitState.tasks || {};
    
    container.innerHTML = `
        <div class="tasks-summary">
            <div class="task-stat">
                <span class="task-stat-number">${tasks.todo || 0}</span>
                <span class="task-stat-label">🆕 To Do</span>
            </div>
            <div class="task-stat">
                <span class="task-stat-number">${tasks.in_progress || 0}</span>
                <span class="task-stat-label">⚙️ In Progress</span>
            </div>
            <div class="task-stat">
                <span class="task-stat-number">${tasks.done || 0}</span>
                <span class="task-stat-label">✅ Done</span>
            </div>
            <div class="task-stat">
                <span class="task-stat-number">${tasks.blocked || 0}</span>
                <span class="task-stat-label">🚫 Blocked</span>
            </div>
        </div>
        <div style="text-align: center;">
            <button class="btn-secondary" onclick="viewAllTasks()" title="See the full list of all tasks with details">View All Tasks</button>
        </div>
    `;
}

// Section 5: Approvals Queue
function renderApprovals() {
    const container = document.getElementById('approvals-content');
    const approvals = cockpitState.approvals || [];
    
    if (approvals.length === 0) {
        container.innerHTML = '<div class="approvals-empty">No approvals needed right now. ✅</div>';
        return;
    }
    
    container.innerHTML = approvals.map(approval => `
        <div class="approval-item">
            <div class="approval-title">${escapeHtml(approval.title)}</div>
            ${approval.reason ? `<div class="approval-details"><strong>Reason:</strong> ${escapeHtml(approval.reason)}</div>` : ''}
            ${approval.cost_impact ? `<div class="approval-cost"><strong>Cost Impact:</strong> ${escapeHtml(approval.cost_impact)}</div>` : ''}
            <div class="approval-actions">
                <button class="btn-approve" onclick="handleApproval(${approval.id}, 'approve')" title="Give permission for this request to proceed">✅ Approve</button>
                <button class="btn-reject" onclick="handleApproval(${approval.id}, 'deny')" title="Deny this request and cancel the work">❌ Deny</button>
                <button class="btn-secondary" onclick="handleApproval(${approval.id}, 'ask')" title="Get more details about why this is needed">💬 Ask Why</button>
            </div>
        </div>
    `).join('');
}

// Section 6: Money Snapshot
function renderMoney() {
    const container = document.getElementById('money-content');
    const money = cockpitState.money || {};
    
    const revenue = money.revenue || 0;
    const aiCosts = money.ai_costs || 0;
    const otherCosts = money.other_costs || 0;
    const profit = money.profit || 0;
    
    const profitClass = profit > 0 ? 'positive' : profit < 0 ? 'negative' : 'neutral';
    
    container.innerHTML = `
        <div class="money-row">
            <span class="money-label">Revenue (This Month):</span>
            <span class="money-value">${formatMoney(revenue)}</span>
        </div>
        <div class="money-row">
            <span class="money-label">AI Costs (This Month):</span>
            <span class="money-value">${formatMoney(aiCosts)}</span>
        </div>
        <div class="money-row">
            <span class="money-label">Other Costs:</span>
            <span class="money-value">${formatMoney(otherCosts)}</span>
        </div>
        <div class="money-divider"></div>
        <div class="money-row">
            <span class="money-label">Profit:</span>
            <span class="money-value ${profitClass}">${formatMoney(profit)}</span>
        </div>
        <div class="money-actions">
            <button class="btn-secondary" onclick="viewDetailedReport()" title="See a complete breakdown of income and expenses">View Detailed Report</button>
        </div>
    `;
}

// Section 7: Notifications
function renderNotifications() {
    const container = document.getElementById('notifications-content');
    const notifications = cockpitState.notifications || [];
    
    if (notifications.length === 0) {
        container.innerHTML = '<div class="notifications-empty">No notifications. All quiet! 🔕</div>';
        return;
    }
    
    container.innerHTML = notifications.map(notification => `
        <div class="notification-item">
            <span class="notification-indicator">${getSeverityIndicator(notification.severity)}</span>
            <div class="notification-content">
                <div class="notification-header">
                    <span class="notification-title">${escapeHtml(notification.title)}</span>
                    <span class="notification-time">${escapeHtml(notification.time)}</span>
                </div>
                <div class="notification-action">
                    <strong>Action:</strong> ${escapeHtml(notification.action)}
                </div>
            </div>
        </div>
    `).join('');
}

function getSeverityIndicator(severity) {
    const indicators = {
        'red': '🔴',
        'yellow': '🟡',
        'green': '🟢'
    };
    return indicators[severity] || '⚪';
}

// Action Handlers
function handlePriorityAction(priorityId, action) {
    console.log(`Priority Action: ${action} for priority ${priorityId}`);
    alert(`Action "${action}" triggered for priority ${priorityId}\n\nThis would normally:\n- Update the priority status\n- Notify the relevant agent\n- Log the decision\n\nFor now, this is logged to console.`);
    // In production, this would make an API call to update the backend
}

function handleApproval(approvalId, action) {
    console.log(`Approval Action: ${action} for approval ${approvalId}`);
    alert(`Action "${action}" triggered for approval ${approvalId}\n\nThis would normally:\n- Update the approval status\n- Notify the requesting agent\n- Log the decision\n\nFor now, this is logged to console.`);
    // In production, this would make an API call to update the backend
}

function startDailyStandup() {
    console.log('Starting Daily Standup');
    alert('📊 Daily Standup\n\nThis would start a 3-question voice conversation:\n\n1. What did we accomplish yesterday?\n2. What are today\'s priorities?\n3. Any blockers?\n\nWednesday would then create tasks automatically and update priorities.\n\nFor now, this is logged to console.');
}

function askTheTeam() {
    console.log('Ask the Team');
    const question = prompt('💬 Ask the Team\n\nWhat would you like to know?');
    if (question) {
        alert(`Question received: "${question}"\n\nThis would normally:\n- Route your question to the right agent(s)\n- Collect their answers\n- Return a consolidated response\n\nFor now, this is logged to console.`);
        console.log('User question:', question);
    }
}

function startMission() {
    console.log('Start Mission');
    alert('➕ Start Mission\n\nThis would open a form to:\n- Name the mission\n- Set goals and milestones\n- Assign agents\n- Track long-term progress\n\nFor now, this is logged to console.');
}

function viewAllTasks() {
    console.log('View All Tasks');
    alert('📋 View All Tasks\n\nThis would navigate to the full tasks page showing:\n- All tasks with status\n- Detailed progress\n- Agent assignments\n- Blocking issues\n\nFor now, this is logged to console.');
}

function viewDetailedReport() {
    console.log('View Detailed Money Report');
    alert('💰 Detailed Financial Report\n\nThis would show:\n- Daily/weekly/monthly breakdown\n- Cost by agent\n- Cost by task\n- Revenue sources\n- Profit trends\n\nFor now, this is logged to console.');
}

function openOperatorGuide() {
    console.log('Open Operator Guide');
    alert('📖 Operator Guide\n\nThis would open the full 5-minute operator guide with:\n- Morning routine checklist\n- During-day procedures\n- Evening review\n- Emergency procedures\n\nFor now, this is logged to console.');
}

// Utility Functions
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatMoney(amount) {
    if (amount === 0) return '$0';
    return '$' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function showErrorState() {
    const sections = [
        'priorities-content',
        'safety-content',
        'missions-content',
        'tasks-content',
        'approvals-content',
        'money-content',
        'notifications-content'
    ];
    
    sections.forEach(id => {
        const container = document.getElementById(id);
        if (container) {
            container.innerHTML = '<div class="error-state" style="color: #ef4444; text-align: center; padding: 20px;">⚠️ Unable to load data. Check that cockpit-state.json exists.</div>';
        }
    });
}

// Export for debugging
window.cockpitDebug = {
    getState: () => cockpitState,
    reload: loadCockpitState,
    sections: {
        priorities: renderPriorities,
        safety: renderSafetyStatus,
        missions: renderMissions,
        tasks: renderTasks,
        approvals: renderApprovals,
        money: renderMoney,
        notifications: renderNotifications
    }
};
