// Incident-detail.js - Incident detail page functionality

let currentIncident = null;

document.addEventListener('DOMContentLoaded', () => {
    initializeDetailPage();
});

function initializeDetailPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const incidentId = urlParams.get('id');

    if (!incidentId) {
        Notifications.error('No incident ID provided');
        setTimeout(() => window.location.href = 'incident-list.html', 2000);
        return;
    }

    loadIncidentDetails(incidentId);
    setupEventListeners(incidentId);
}

async function loadIncidentDetails(id) {
    currentIncident = await IncidentStorage.getById(id);

    if (!currentIncident) {
        Notifications.error('Incident not found');
        setTimeout(() => window.location.href = 'incident-list.html', 2000);
        return;
    }

    displayIncidentDetails(currentIncident);
}

function displayIncidentDetails(incident) {
    // Page header
    document.getElementById('incident-title').textContent = `Incident ${incident.id}`;
    document.getElementById('incident-subtitle').textContent = `Created ${Utils.formatDate(incident.createdAt)}`;

    // Status badge
    document.getElementById('status-badge').innerHTML = 
        `<span class="badge ${Utils.getStatusClass(incident.status)}">${incident.status}</span>`;

    // Basic information
    document.getElementById('detail-id').textContent = incident.id;
    document.getElementById('detail-priority').innerHTML = 
        `<span class="badge ${Utils.getPriorityClass(incident.priority)}" style="font-size: 14px; padding: 6px 16px;">${incident.priority}</span>`;
    document.getElementById('detail-category').textContent = incident.category || 'N/A';
    document.getElementById('detail-module').textContent = incident.flexCubeModule || 'N/A';
    document.getElementById('detail-impact').textContent = incident.impact || 'N/A';
    document.getElementById('detail-urgency').textContent = incident.urgency || 'N/A';
    
    // Assignment information
    document.getElementById('detail-group').textContent = incident.assignmentGroup || 'Unassigned';
    const assignedUser = Auth.getAllUsers().find(u => u.username === incident.assignedTo);
    document.getElementById('detail-assigned').textContent = assignedUser ? `${assignedUser.name} (${assignedUser.role})` : (incident.assignedTo || 'Unassigned');
    
    document.getElementById('detail-requester').textContent = incident.requester || 'N/A';
    document.getElementById('detail-created').textContent = Utils.formatDate(incident.createdAt);
    document.getElementById('detail-updated').textContent = Utils.formatDate(incident.updatedAt);

    // Title and description
    document.getElementById('detail-title').textContent = incident.title || 'No title';
    document.getElementById('detail-description').textContent = incident.description || 'No description provided';

    // Resolution notes
    if (incident.resolutionNotes) {
        document.getElementById('detail-resolution').textContent = incident.resolutionNotes;
        document.getElementById('resolution-card').style.display = 'block';
    } else {
        document.getElementById('resolution-card').style.display = 'none';
    }

    // Attachments
    displayAttachments(incident.attachments);

    // Work notes
    displayWorkNotes(incident.workNotes);

    // Comprehensive Activity Timeline (merges work notes and history)
    displayActivityTimeline(incident);

    // Check and apply permissions
    applyPermissions(incident);

    // Edit button link
    document.getElementById('btn-edit').href = `incident-form.html?id=${incident.id}`;
}

function applyPermissions(incident) {
    const currentUser = Auth.getCurrentUser();
    if (!currentUser) return;
    
    const canModify = checkModifyPermission(incident, currentUser);
    
    // Disable edit/delete buttons if user doesn't have permission
    const btnEdit = document.getElementById('btn-edit');
    const btnDelete = document.getElementById('btn-delete');
    const btnAddNote = document.getElementById('btn-add-work-note');
    const noteTextarea = document.getElementById('new-work-note');
    
    if (!canModify) {
        if (btnEdit) {
            btnEdit.style.opacity = '0.5';
            btnEdit.style.pointerEvents = 'none';
            btnEdit.title = 'You do not have permission to edit this incident';
        }
        if (btnDelete) {
            btnDelete.style.opacity = '0.5';
            btnDelete.style.pointerEvents = 'none';
            btnDelete.title = 'You do not have permission to delete this incident';
        }
        if (btnAddNote) {
            btnAddNote.disabled = true;
            btnAddNote.title = 'Only assigned group members can add work notes';
        }
        if (noteTextarea) {
            noteTextarea.disabled = true;
            noteTextarea.placeholder = 'Only assigned group members can add work notes';
        }
        
        // Show permission notice
        const noticeHTML = `
            <div style="background: #fff3cd; border-left: 4px solid #ff9800; padding: 12px; margin-bottom: 16px; border-radius: 4px;">
                <strong>⚠️ Read-Only Access</strong><br>
                <span style="font-size: 14px; color: var(--absa-gray);">
                    You can view this incident but cannot modify it. Only members of <strong>${incident.assignmentGroup}</strong> 
                    or the incident creator can make changes.
                </span>
            </div>
        `;
        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
            const pageHeader = mainContent.querySelector('.page-header');
            if (pageHeader) {
                pageHeader.insertAdjacentHTML('afterend', noticeHTML);
            }
        }
    } else {
        // User has permission - show what they can do
        const actionsHTML = `
            <div style="background: #e8f5e9; border-left: 4px solid #4caf50; padding: 12px; margin-bottom: 16px; border-radius: 4px;">
                <strong>✅ You can modify this incident</strong><br>
                <span style="font-size: 14px; color: var(--absa-gray);">
                    As a member of <strong>${currentUser.group}</strong>, you can add work notes, reassign, and update this incident.
                </span>
            </div>
        `;
        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
            const pageHeader = mainContent.querySelector('.page-header');
            if (pageHeader) {
                pageHeader.insertAdjacentHTML('afterend', actionsHTML);
            }
        }
    }
}

function checkModifyPermission(incident, currentUser) {
    if (!currentUser) return false;
    
    // Admin can modify anything
    if (currentUser.role === 'Admin') return true;
    
    // User is assigned to the incident
    if (incident.assignedTo === currentUser.username) return true;
    
    // User is in the assignment group
    if (incident.assignmentGroup === currentUser.group) return true;
    
    // User created the incident
    if (incident.createdBy === currentUser.username) return true;
    
    return false;
}

function displayActivityTimeline(incident) {
    const container = document.getElementById('activity-log');
    
    // Merge work notes and history into single timeline
    const allEvents = [];
    
    // Add history events
    if (incident.history && incident.history.length > 0) {
        incident.history.forEach(entry => {
            allEvents.push({
                ...entry,
                eventType: 'history',
                sortTimestamp: new Date(entry.timestamp).getTime()
            });
        });
    }
    
    // Add work notes as events
    if (incident.workNotes && incident.workNotes.length > 0) {
        incident.workNotes.forEach(note => {
            const user = Auth.getAllUsers().find(u => u.username === note.author);
            const authorName = user ? user.name : (note.authorName || note.author);
            
            allEvents.push({
                timestamp: note.timestamp,
                action: 'work_note',
                user: authorName,
                note: note.note,
                author: note.author,
                eventType: 'work_note',
                sortTimestamp: new Date(note.timestamp).getTime()
            });
        });
    }
    
    if (allEvents.length === 0) {
        container.innerHTML = '<p style="color: var(--absa-gray);">No activity recorded</p>';
        return;
    }
    
    // Sort by timestamp, most recent first
    allEvents.sort((a, b) => b.sortTimestamp - a.sortTimestamp);
    
    container.innerHTML = allEvents.map(event => {
        if (event.eventType === 'work_note') {
            return `
                <div style="padding: 16px; border-left: 4px solid #0066cc; margin-bottom: 16px; background: #f0f7ff; border-radius: var(--radius-sm);">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                        <span style="font-size: 20px;">💬</span>
                        <strong style="color: var(--absa-black); flex: 1;">${Utils.escapeHTML(event.user)}</strong>
                        <span style="font-size: 12px; color: var(--absa-gray);">${Utils.formatDate(event.timestamp)}</span>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 4px; white-space: pre-wrap; line-height: 1.6; margin-bottom: 8px;">
                        ${Utils.escapeHTML(event.note)}
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #0066cc;">
                        <span>📧</span>
                        <span>Email notification sent to stakeholders</span>
                    </div>
                </div>
            `;
        } else {
            let icon = '📝';
            let borderColor = 'var(--absa-red)';
            let bgColor = 'var(--absa-light-gray)';
            let detailText = event.details || '';
            
            if (event.action === 'field_updated' && event.field) {
                icon = '✏️';
                const fieldName = formatFieldName(event.field);
                detailText = `Changed <strong>${fieldName}</strong> from "<em>${event.oldValue || 'empty'}</em>" to "<em>${event.newValue || 'empty'}</em>"`;
                
                // Highlight critical field changes
                if (['status', 'priority', 'assignedTo'].includes(event.field)) {
                    borderColor = '#ff9800';
                    bgColor = '#fff3e0';
                    detailText += ' <span style="background: #ff9800; color: white; padding: 2px 8px; border-radius: 12px; font-size: 11px; margin-left: 8px;">📧 Stakeholders Notified</span>';
                }
            } else if (event.action === 'created') {
                icon = '🆕';
                borderColor = '#4caf50';
                bgColor = '#f1f8f4';
            } else if (event.action === 'resolved') {
                icon = '✅';
                borderColor = '#4caf50';
                bgColor = '#f1f8f4';
            }
            
            return `
                <div style="padding: 12px; border-left: 4px solid ${borderColor}; margin-bottom: 12px; background: ${bgColor}; border-radius: var(--radius-sm);">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                        <span style="font-size: 18px;">${icon}</span>
                        <strong style="flex: 1;">${formatActionName(event.action)}</strong>
                        <span style="font-size: 12px; color: var(--absa-gray);">${Utils.formatDate(event.timestamp)}</span>
                    </div>
                    <div style="color: var(--absa-gray); font-size: 14px; margin-bottom: 6px;">
                        ${detailText}
                    </div>
                    <div style="font-size: 12px; color: var(--absa-gray);">
                        By: <strong>${event.user}</strong>
                    </div>
                </div>
            `;
        }
    }).join('');
}

function formatActionName(action) {
    const actionNames = {
        'created': 'Incident Created',
        'field_updated': 'Field Updated',
        'work_note_added': 'Work Note Added',
        'assigned': 'Incident Assigned',
        'resolved': 'Incident Resolved',
        'reopened': 'Incident Reopened',
        'updated': 'Updated'
    };
    return actionNames[action] || action.charAt(0).toUpperCase() + action.slice(1);
}

function displayWorkNotes(workNotes) {
    const container = document.getElementById('work-notes-list');

    if (!workNotes || workNotes.length === 0) {
        container.innerHTML = '<p style="color: var(--absa-gray);">No work notes recorded</p>';
        return;
    }

    // Sort by timestamp descending (most recent first)
    const sortedNotes = [...workNotes].sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );

    container.innerHTML = sortedNotes.map(note => {
        const user = Auth.getAllUsers().find(u => u.username === note.author);
        const authorName = user ? user.name : (note.authorName || note.author);
        
        return `
            <div style="padding: 16px; border-left: 3px solid var(--absa-red); margin-bottom: 16px; background: var(--absa-light-gray); border-radius: var(--radius-sm);">
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <strong style="color: var(--absa-black);">${Utils.escapeHTML(authorName)}</strong>
                    <span style="font-size: 12px; color: var(--absa-gray);">${Utils.formatDate(note.timestamp)}</span>
                </div>
                <div style="white-space: pre-wrap; line-height: 1.6;">${Utils.escapeHTML(note.note)}</div>
            </div>
        `;
    }).join('');
}

function displayAttachments(attachments) {
    const container = document.getElementById('detail-attachments');
    const card = document.getElementById('attachments-card');

    if (!attachments || attachments.length === 0) {
        card.style.display = 'none';
        return;
    }

    card.style.display = 'block';
    container.innerHTML = attachments.map((att, index) => `
        <div style="display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--absa-light-gray); border-radius: var(--radius-sm); margin-bottom: 8px;">
            <span style="font-size: 24px;">📎</span>
            <div style="flex: 1;">
                <div style="font-weight: 500;">${Utils.escapeHTML(att.name)}</div>
                <div style="font-size: 12px; color: var(--absa-gray);">
                    ${formatFileSize(att.size)} • Uploaded ${Utils.formatDate(att.uploadedAt)}
                </div>
            </div>
            <button onclick="downloadAttachment(${index})" class="btn btn-secondary btn-sm">
                Download
            </button>
        </div>
    `).join('');
}

function downloadAttachment(index) {
    if (!currentIncident || !currentIncident.attachments[index]) {
        Notifications.error('Attachment not found');
        return;
    }

    const attachment = currentIncident.attachments[index];
    
    try {
        // Convert base64 to blob and download
        const blob = Utils.base64ToBlob(attachment.data, attachment.type);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = attachment.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        Notifications.success(`Downloading ${attachment.name}`);
    } catch (error) {
        Notifications.error('Failed to download attachment');
    }
}

function displayActivityLog(history) {
    // This function is replaced by displayActivityTimeline
    // Keeping for backward compatibility but redirecting to new function
    console.warn('displayActivityLog is deprecated, use displayActivityTimeline instead');
}

function formatFieldName(field) {
    // Convert camelCase to Title Case
    return field
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .trim();
}

function formatFileSize(bytes) {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function setupEventListeners(incidentId) {
    // Add work note
    document.getElementById('btn-add-work-note').addEventListener('click', async () => {
        const noteText = document.getElementById('new-work-note').value.trim();
        
        if (!noteText) {
            Notifications.error('Please enter a work note');
            return;
        }
        
        try {
            await IncidentStorage.addWorkNote(incidentId, noteText);
            document.getElementById('new-work-note').value = '';
            Notifications.success('Work note added successfully');
            
            // Reload incident details
            await loadIncidentDetails(incidentId);
        } catch (error) {
            Notifications.error('Failed to add work note: ' + error.message);
        }
    });

    // Delete button
    document.getElementById('btn-delete').addEventListener('click', () => {
        document.getElementById('delete-incident-id').textContent = incidentId;
        document.getElementById('delete-modal').classList.add('active');
    });

    // Cancel delete
    document.getElementById('btn-cancel-delete').addEventListener('click', () => {
        document.getElementById('delete-modal').classList.remove('active');
    });

    // Confirm delete
    document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
        try {
            await IncidentStorage.delete(incidentId);
            Notifications.success(`Incident ${incidentId} deleted successfully`);
            setTimeout(() => window.location.href = 'incident-list.html', 1500);
        } catch (error) {
            Notifications.error(`Failed to delete incident: ${error.message}`);
        }
    });

    // Export PDF (using browser print)
    document.getElementById('btn-export-pdf').addEventListener('click', () => {
        window.print();
    });

    // Close modal on outside click
    document.getElementById('delete-modal').addEventListener('click', (e) => {
        if (e.target.id === 'delete-modal') {
            document.getElementById('delete-modal').classList.remove('active');
        }
    });
}
