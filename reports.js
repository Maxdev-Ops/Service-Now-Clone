// Reports.js - Reporting and export functionality

document.addEventListener('DOMContentLoaded', () => {
    initializeReportsPage();
});

function initializeReportsPage() {
    setupEventListeners();
    updateStorageInfo();
    
    // Set default date range (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    document.getElementById('date-to').valueAsDate = today;
    // Leave from date empty for all dates
}

function setupEventListeners() {
    // Report type change
    document.getElementById('report-type').addEventListener('change', handleReportTypeChange);

    // Export buttons
    document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
    document.getElementById('btn-export-pdf').addEventListener('click', exportPDF);
    document.getElementById('btn-preview').addEventListener('click', previewReport);
    document.getElementById('btn-close-preview').addEventListener('click', closePreview);

    // Data management
    document.getElementById('btn-backup').addEventListener('click', backupData);
    document.getElementById('btn-restore').addEventListener('click', () => {
        document.getElementById('restore-file').click();
    });
    document.getElementById('restore-file').addEventListener('change', restoreData);
}

function handleReportTypeChange() {
    const reportType = document.getElementById('report-type').value;
    const filterOptions = document.getElementById('filter-options');
    const filterValue = document.getElementById('filter-value');

    // Show/hide filter options based on report type
    if (reportType === 'by-status') {
        filterOptions.classList.remove('hidden');
        filterValue.innerHTML = `
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
        `;
    } else if (reportType === 'by-priority') {
        filterOptions.classList.remove('hidden');
        filterValue.innerHTML = `
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
        `;
    } else if (reportType === 'by-category') {
        filterOptions.classList.remove('hidden');
        filterValue.innerHTML = `
            <option value="Hardware">Hardware</option>
            <option value="Software">Software</option>
            <option value="Network">Network</option>
            <option value="Banking System">Banking System</option>
        `;
    } else if (reportType === 'by-module') {
        filterOptions.classList.remove('hidden');
        filterValue.innerHTML = `
            <option value="GL">GL - General Ledger</option>
            <option value="Customer">Customer</option>
            <option value="Loans">Loans</option>
            <option value="Deposits">Deposits</option>
        `;
    } else {
        filterOptions.classList.add('hidden');
    }
}

function getFilteredIncidents() {
    return new Promise(async (resolve) => {
        let incidents = await IncidentStorage.getAll();
        const reportType = document.getElementById('report-type').value;
        const dateFrom = document.getElementById('date-from').value;
        const dateTo = document.getElementById('date-to').value;

    // Apply date filter
    if (dateFrom) {
        incidents = incidents.filter(inc => {
            const created = new Date(inc.createdAt);
            return created >= new Date(dateFrom);
        });
    }
    if (dateTo) {
        incidents = incidents.filter(inc => {
            const created = new Date(inc.createdAt);
            const toDate = new Date(dateTo);
            toDate.setHours(23, 59, 59, 999);
            return created <= toDate;
        });
    }

    // Apply report type filter
    switch (reportType) {
        case 'by-status':
        case 'by-priority':
        case 'by-category':
        case 'by-module':
            const filterValue = document.getElementById('filter-value').value;
            const fieldMap = {
                'by-status': 'status',
                'by-priority': 'priority',
                'by-category': 'category',
                'by-module': 'flexCubeModule'
            };
            const field = fieldMap[reportType];
            incidents = incidents.filter(inc => inc[field] === filterValue);
            break;
        
        case 'unresolved':
            incidents = incidents.filter(inc => inc.status !== 'Resolved' && inc.status !== 'Closed');
            break;
        
        case 'critical-high':
            incidents = incidents.filter(inc => inc.priority === 'Critical' || inc.priority === 'High');
            break;
    }

    resolve(incidents);
    });
}

async function exportCSV() {
    const incidents = await getFilteredIncidents();
    
    if (incidents.length === 0) {
        Notifications.error('No incidents match the selected criteria');
        return;
    }

    const reportType = document.getElementById('report-type').value;
    const filename = `report_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;
    
    Utils.exportToCSV(incidents, filename);
    Notifications.success(`Exported ${incidents.length} incidents to CSV`);
}

async function exportPDF() {
    const includeSummary = document.getElementById('include-summary').checked;
    const includeDetails = document.getElementById('include-details').checked;

    if (!includeSummary && !includeDetails) {
        Notifications.error('Please select at least one option to include in the report');
        return;
    }

    const incidents = await getFilteredIncidents();
    
    if (incidents.length === 0) {
        Notifications.error('No incidents match the selected criteria');
        return;
    }

    // Generate print-friendly view
    previewReport();
    
    // Give browser time to render, then trigger print
    setTimeout(() => {
        window.print();
    }, 500);
}

async function previewReport() {
    const incidents = await getFilteredIncidents();
    
    if (incidents.length === 0) {
        Notifications.error('No incidents match the selected criteria');
        return;
    }

    const includeSummary = document.getElementById('include-summary').checked;
    const includeDetails = document.getElementById('include-details').checked;
    const reportType = document.getElementById('report-type').value;
    const dateFrom = document.getElementById('date-from').value;
    const dateTo = document.getElementById('date-to').value;

    let html = `
        <div style="padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: var(--absa-red); margin-bottom: 10px;">ABSA Flex Cube Incident Report</h1>
                <p style="color: var(--absa-gray);">
                    Generated: ${Utils.formatDate(new Date().toISOString())}
                    ${dateFrom ? `<br>From: ${Utils.formatDateShort(dateFrom)}` : ''}
                    ${dateTo ? ` To: ${Utils.formatDateShort(dateTo)}` : ''}
                </p>
            </div>
    `;

    if (includeSummary) {
        const stats = Utils.getStatistics(incidents);
        html += generateSummarySection(stats, incidents.length);
    }

    if (includeDetails) {
        html += generateDetailsSection(incidents);
    }

    html += '</div>';

    document.getElementById('report-preview').innerHTML = html;
    document.getElementById('preview-card').style.display = 'block';
    
    // Scroll to preview
    document.getElementById('preview-card').scrollIntoView({ behavior: 'smooth' });
}

function generateSummarySection(stats, totalCount) {
    return `
        <div style="margin-bottom: 30px;">
            <h2 style="border-bottom: 2px solid var(--absa-red); padding-bottom: 10px;">Summary Statistics</h2>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0;">
                <div>
                    <h3 style="font-size: 14px; color: var(--absa-gray); margin-bottom: 5px;">Total Incidents</h3>
                    <div style="font-size: 32px; font-weight: bold;">${totalCount}</div>
                </div>
            </div>

            <h3 style="margin-top: 30px; margin-bottom: 15px;">By Status</h3>
            <table class="table" style="margin-bottom: 30px;">
                <thead>
                    <tr>
                        <th>Status</th>
                        <th>Count</th>
                        <th>Percentage</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.entries(stats.byStatus).map(([status, count]) => `
                        <tr>
                            <td><span class="badge ${Utils.getStatusClass(status)}">${status}</span></td>
                            <td>${count}</td>
                            <td>${((count / totalCount) * 100).toFixed(1)}%</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <h3 style="margin-bottom: 15px;">By Priority</h3>
            <table class="table" style="margin-bottom: 30px;">
                <thead>
                    <tr>
                        <th>Priority</th>
                        <th>Count</th>
                        <th>Percentage</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.entries(stats.byPriority).map(([priority, count]) => `
                        <tr>
                            <td><span class="badge ${Utils.getPriorityClass(priority)}">${priority}</span></td>
                            <td>${count}</td>
                            <td>${((count / totalCount) * 100).toFixed(1)}%</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            ${Object.keys(stats.byFlexCubeModule).length > 0 ? `
                <h3 style="margin-bottom: 15px;">By Flex Cube Module</h3>
                <table class="table" style="margin-bottom: 30px;">
                    <thead>
                        <tr>
                            <th>Module</th>
                            <th>Count</th>
                            <th>Percentage</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.entries(stats.byFlexCubeModule).map(([module, count]) => `
                            <tr>
                                <td>${Utils.escapeHTML(module)}</td>
                                <td>${count}</td>
                                <td>${((count / totalCount) * 100).toFixed(1)}%</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            ` : ''}
        </div>
    `;
}

function generateDetailsSection(incidents) {
    return `
        <div>
            <h2 style="border-bottom: 2px solid var(--absa-red); padding-bottom: 10px; margin-bottom: 20px;">Incident Details</h2>
            <table class="table">
                <thead>
                    <tr>
                        <th>Incident #</th>
                        <th>Title</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Category</th>
                        <th>Module</th>
                        <th>Created</th>
                    </tr>
                </thead>
                <tbody>
                    ${incidents.map(inc => `
                        <tr>
                            <td style="font-weight: 600;">${inc.id}</td>
                            <td>${Utils.escapeHTML(inc.title)}</td>
                            <td><span class="badge ${Utils.getPriorityClass(inc.priority)}">${inc.priority}</span></td>
                            <td><span class="badge ${Utils.getStatusClass(inc.status)}">${inc.status}</span></td>
                            <td>${Utils.escapeHTML(inc.category || 'N/A')}</td>
                            <td>${Utils.escapeHTML(inc.flexCubeModule || 'N/A')}</td>
                            <td>${Utils.formatDateShort(inc.createdAt)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function closePreview() {
    document.getElementById('preview-card').style.display = 'none';
}

async function quickExport(type) {
    let incidents = await IncidentStorage.getAll();
    let filename = 'incidents';

    switch (type) {
        case 'new':
            incidents = incidents.filter(inc => inc.status === 'New');
            filename = 'new_incidents';
            break;
        case 'in-progress':
            incidents = incidents.filter(inc => inc.status === 'In Progress');
            filename = 'in_progress_incidents';
            break;
        case 'unresolved':
            incidents = incidents.filter(inc => inc.status !== 'Resolved' && inc.status !== 'Closed');
            filename = 'unresolved_incidents';
            break;
    }

    if (incidents.length === 0) {
        Notifications.error('No incidents found for this category');
        return;
    }

    const fullFilename = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    Utils.exportToCSV(incidents, fullFilename);
    Notifications.success(`Exported ${incidents.length} incidents to CSV`);
}

async function backupData() {
    const data = await IncidentStorage.exportData();
    const json = JSON.stringify(data, null, 2);
    const filename = `absa_incidents_backup_${new Date().toISOString().split('T')[0]}.json`;
    
    Utils.downloadFile(json, filename, 'application/json');
    Notifications.success('Backup created successfully');
}

function restoreData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const data = JSON.parse(event.target.result);
            
            if (!data.incidents || !Array.isArray(data.incidents)) {
                throw new Error('Invalid backup file format');
            }

            const confirmed = confirm(
                `This will replace all current data with the backup containing ${data.incidents.length} incidents. Continue?`
            );

            if (confirmed) {
                await IncidentStorage.importData(data, 'replace');
                Notifications.success('Data restored successfully. Reloading page...');
                setTimeout(() => window.location.reload(), 1500);
            }
        } catch (error) {
            Notifications.error('Failed to restore data: ' + error.message);
        }
    };

    reader.readAsText(file);
    
    // Reset file input
    e.target.value = '';
}

async function updateStorageInfo() {
    const incidents = await IncidentStorage.getAll();
    const json = JSON.stringify(incidents);
    const sizeInBytes = new Blob([json]).size;
    const sizeInKB = (sizeInBytes / 1024).toFixed(2);
    
    document.getElementById('storage-info').textContent = 
        `Storage: ${incidents.length} incidents (${sizeInKB} KB)`;
}
