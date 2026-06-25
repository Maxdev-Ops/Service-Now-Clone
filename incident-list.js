// Incident-list.js - Incident list page functionality

let allIncidents = [];
let filteredIncidents = [];
let currentPage = 1;
let perPage = 25;
let sortField = 'createdAt';
let sortOrder = 'desc';
let incidentToDelete = null;

document.addEventListener('DOMContentLoaded', () => {
    initializeListPage();
});

function initializeListPage() {
    loadIncidents();
    setupEventListeners();
}

async function loadIncidents() {
    allIncidents = await IncidentStorage.getAll();
    applyFiltersAndSearch();
}

function setupEventListeners() {
    // Search
    document.getElementById('search-input').addEventListener('input', debounce(applyFiltersAndSearch, 300));

    // Filters
    document.getElementById('filter-status').addEventListener('change', applyFiltersAndSearch);
    document.getElementById('filter-priority').addEventListener('change', applyFiltersAndSearch);
    document.getElementById('filter-category').addEventListener('change', applyFiltersAndSearch);
    document.getElementById('filter-module').addEventListener('change', applyFiltersAndSearch);

    // Clear filters
    document.getElementById('btn-clear-filters').addEventListener('click', clearFilters);

    // Export CSV
    document.getElementById('btn-export-csv').addEventListener('click', exportToCSV);

    // Per page
    document.getElementById('per-page').addEventListener('change', (e) => {
        perPage = parseInt(e.target.value);
        currentPage = 1;
        displayIncidents();
    });

    // Sort columns
    document.querySelectorAll('.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const field = th.dataset.field;
            if (sortField === field) {
                sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
            } else {
                sortField = field;
                sortOrder = 'asc';
            }
            applyFiltersAndSearch();
        });
    });

    // Delete modal
    document.getElementById('btn-cancel-delete').addEventListener('click', closeDeleteModal);
    document.getElementById('btn-confirm-delete').addEventListener('click', confirmDelete);

    // Close modal on outside click
    document.getElementById('delete-modal').addEventListener('click', (e) => {
        if (e.target.id === 'delete-modal') {
            closeDeleteModal();
        }
    });
}

function applyFiltersAndSearch() {
    const searchTerm = document.getElementById('search-input').value;
    
    const filters = {
        status: document.getElementById('filter-status').value,
        priority: document.getElementById('filter-priority').value,
        category: document.getElementById('filter-category').value,
        flexCubeModule: document.getElementById('filter-module').value
    };

    // Apply search
    let results = Utils.searchIncidents(allIncidents, searchTerm);

    // Apply filters
    results = Utils.filterIncidents(results, filters);

    // Apply sorting
    results = Utils.sortIncidents(results, sortField, sortOrder);

    filteredIncidents = results;
    currentPage = 1;
    displayIncidents();
}

function displayIncidents() {
    const tbody = document.getElementById('incidents-tbody');
    const pagination = Utils.paginate(filteredIncidents, currentPage, perPage);

    // Update results info
    const start = pagination.items.length > 0 ? (currentPage - 1) * perPage + 1 : 0;
    const end = Math.min(currentPage * perPage, pagination.totalItems);
    document.getElementById('results-info').textContent = 
        `Showing ${start}-${end} of ${pagination.totalItems} incidents`;

    // Display incidents
    if (pagination.items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center">No incidents found. <a href="incident-form.html">Create your first incident</a></td></tr>';
    } else {
        tbody.innerHTML = pagination.items.map(incident => `
            <tr>
                <td><a href="incident-detail.html?id=${incident.id}" style="color: var(--absa-red); font-weight: 600;">${incident.id}</a></td>
                <td>${Utils.escapeHTML(incident.title)}</td>
                <td><span class="badge ${Utils.getPriorityClass(incident.priority)}">${incident.priority}</span></td>
                <td><span class="badge ${Utils.getStatusClass(incident.status)}">${incident.status}</span></td>
                <td>${Utils.escapeHTML(incident.category || 'N/A')}</td>
                <td>${Utils.escapeHTML(incident.flexCubeModule || 'N/A')}</td>
                <td>${Utils.escapeHTML(incident.assignedTo || 'Unassigned')}</td>
                <td>${Utils.formatDateShort(incident.createdAt)}</td>
                <td>
                    <div class="flex gap-1">
                        <a href="incident-detail.html?id=${incident.id}" class="btn btn-secondary btn-sm">View</a>
                        <a href="incident-form.html?id=${incident.id}" class="btn btn-secondary btn-sm">Edit</a>
                        <button onclick="showDeleteModal('${incident.id}')" class="btn btn-danger btn-sm">Delete</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Display pagination
    displayPagination(pagination);

    // Update sort indicators
    updateSortIndicators();
}

function displayPagination(pagination) {
    const container = document.getElementById('pagination');
    
    if (pagination.totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    const buttons = [];

    // Previous button
    buttons.push(`
        <button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">
            Previous
        </button>
    `);

    // Page numbers
    const maxButtons = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
    let endPage = Math.min(pagination.totalPages, startPage + maxButtons - 1);
    
    if (endPage - startPage < maxButtons - 1) {
        startPage = Math.max(1, endPage - maxButtons + 1);
    }

    if (startPage > 1) {
        buttons.push(`<button class="pagination-btn" onclick="changePage(1)">1</button>`);
        if (startPage > 2) {
            buttons.push(`<span style="padding: 0 8px;">...</span>`);
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        buttons.push(`
            <button class="pagination-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">
                ${i}
            </button>
        `);
    }

    if (endPage < pagination.totalPages) {
        if (endPage < pagination.totalPages - 1) {
            buttons.push(`<span style="padding: 0 8px;">...</span>`);
        }
        buttons.push(`<button class="pagination-btn" onclick="changePage(${pagination.totalPages})">${pagination.totalPages}</button>`);
    }

    // Next button
    buttons.push(`
        <button class="pagination-btn" ${currentPage === pagination.totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">
            Next
        </button>
    `);

    container.innerHTML = buttons.join('');
}

function changePage(page) {
    currentPage = page;
    displayIncidents();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateSortIndicators() {
    document.querySelectorAll('.sortable').forEach(th => {
        const field = th.dataset.field;
        let indicator = '';
        if (field === sortField) {
            indicator = sortOrder === 'asc' ? ' ▲' : ' ▼';
        }
        const text = th.textContent.replace(/[▲▼]/g, '').trim();
        th.textContent = text + indicator;
    });
}

function clearFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('filter-status').value = 'all';
    document.getElementById('filter-priority').value = 'all';
    document.getElementById('filter-category').value = 'all';
    document.getElementById('filter-module').value = 'all';
    applyFiltersAndSearch();
}

function exportToCSV() {
    if (filteredIncidents.length === 0) {
        Notifications.error('No incidents to export');
        return;
    }
    
    const filename = `incidents_${new Date().toISOString().split('T')[0]}.csv`;
    Utils.exportToCSV(filteredIncidents, filename);
    Notifications.success(`Exported ${filteredIncidents.length} incidents to CSV`);
}

function showDeleteModal(incidentId) {
    incidentToDelete = incidentId;
    document.getElementById('delete-incident-id').textContent = incidentId;
    document.getElementById('delete-modal').classList.add('active');
}

function closeDeleteModal() {
    document.getElementById('delete-modal').classList.remove('active');
    incidentToDelete = null;
}

async function confirmDelete() {
    if (!incidentToDelete) return;

    try {
        await IncidentStorage.delete(incidentToDelete);
        Notifications.success(`Incident ${incidentToDelete} deleted successfully`);
        closeDeleteModal();
        await loadIncidents();
    } catch (error) {
        Notifications.error(`Failed to delete incident: ${error.message}`);
    }
}

// Debounce function for search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
