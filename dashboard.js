// Dashboard.js - Dashboard page functionality

document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
});

async function loadDashboard() {
    const incidents = await IncidentStorage.getAll();
    const stats = Utils.getStatistics(incidents);

    // Update total statistics
    updateStatCards(stats);

    // Update priority distribution
    updatePriorityStats(stats);

    // Update module distribution
    updateModuleStats(stats);

    // Load recent incidents
    loadRecentIncidents(stats.recentIncidents);
}

function updateStatCards(stats) {
    document.getElementById('stat-total').textContent = stats.total;
    document.getElementById('stat-new').textContent = stats.byStatus['New'] || 0;
    document.getElementById('stat-in-progress').textContent = stats.byStatus['In Progress'] || 0;
    document.getElementById('stat-resolved').textContent = stats.byStatus['Resolved'] || 0;
}

function updatePriorityStats(stats) {
    document.getElementById('stat-critical').textContent = stats.byPriority['Critical'] || 0;
    document.getElementById('stat-high').textContent = stats.byPriority['High'] || 0;
    document.getElementById('stat-medium').textContent = stats.byPriority['Medium'] || 0;
    document.getElementById('stat-low').textContent = stats.byPriority['Low'] || 0;
}

function updateModuleStats(stats) {
    const container = document.getElementById('module-stats');
    
    if (Object.keys(stats.byFlexCubeModule).length === 0) {
        container.innerHTML = '<div class="text-center" style="grid-column: 1/-1;">No module data available</div>';
        return;
    }

    container.innerHTML = '';
    for (const [module, count] of Object.entries(stats.byFlexCubeModule)) {
        const div = document.createElement('div');
        div.innerHTML = `
            <div class="stat-label">${Utils.escapeHTML(module)}</div>
            <div class="stat-value">${count}</div>
        `;
        container.appendChild(div);
    }
}

function loadRecentIncidents(incidents) {
    const tbody = document.getElementById('recent-incidents');
    
    if (incidents.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No incidents found. <a href="incident-form.html">Create your first incident</a></td></tr>';
        return;
    }

    tbody.innerHTML = incidents.map(incident => `
        <tr>
            <td><a href="incident-detail.html?id=${incident.id}" style="color: var(--absa-red); font-weight: 600;">${incident.id}</a></td>
            <td>${Utils.escapeHTML(incident.title)}</td>
            <td><span class="badge ${Utils.getPriorityClass(incident.priority)}">${incident.priority}</span></td>
            <td><span class="badge ${Utils.getStatusClass(incident.status)}">${incident.status}</span></td>
            <td>${Utils.escapeHTML(incident.flexCubeModule || 'N/A')}</td>
            <td>${Utils.getTimeAgo(incident.createdAt)}</td>
            <td>
                <a href="incident-detail.html?id=${incident.id}" class="btn btn-secondary btn-sm">View</a>
                <a href="incident-form.html?id=${incident.id}" class="btn btn-secondary btn-sm">Edit</a>
            </td>
        </tr>
    `).join('');
}
