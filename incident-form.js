// Incident-form.js - Incident form functionality

let isEditMode = false;
let currentIncidentId = null;
let currentAttachments = [];
let newAttachments = [];

document.addEventListener('DOMContentLoaded', () => {
    initializeForm();
});

function initializeForm() {
    // Check if editing existing incident
    const urlParams = new URLSearchParams(window.location.search);
    currentIncidentId = urlParams.get('id');

    // Populate groups and users
    populateAssignmentGroups();
    populateAssignedTo();

    if (currentIncidentId) {
        isEditMode = true;
        loadIncidentForEdit(currentIncidentId);
    }

    setupEventListeners();
}

function populateAssignmentGroups() {
    const groups = Auth.getAllGroups();
    const select = document.getElementById('assignmentGroup');
    
    groups.forEach(group => {
        const option = document.createElement('option');
        option.value = group;
        option.textContent = group;
        select.appendChild(option);
    });
}

function populateAssignedTo() {
    const users = Auth.getAllUsers();
    const select = document.getElementById('assignedTo');
    
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.username;
        option.textContent = `${user.name} (${user.role})`;
        select.appendChild(option);
    });
}

async function loadIncidentForEdit(id) {
    const incident = await IncidentStorage.getById(id);
    
    if (!incident) {
        Notifications.error('Incident not found');
        setTimeout(() => window.location.href = 'incident-list.html', 2000);
        return;
    }

    // Update page title
    document.getElementById('form-title').textContent = `Edit Incident ${id}`;
    document.getElementById('submit-text').textContent = 'Update Incident';

    // Show and populate incident number
    document.getElementById('incident-number-group').classList.remove('hidden');
    document.getElementById('incident-number').value = incident.id;

    // Populate form fields
    document.getElementById('title').value = incident.title || '';
    document.getElementById('description').value = incident.description || '';
    document.getElementById('priority').value = incident.priority || '';
    document.getElementById('status').value = incident.status || '';
    document.getElementById('category').value = incident.category || '';
    document.getElementById('flexCubeModule').value = incident.flexCubeModule || '';
    document.getElementById('impact').value = incident.impact || '';
    document.getElementById('urgency').value = incident.urgency || '';
    document.getElementById('assignmentGroup').value = incident.assignmentGroup || '';
    document.getElementById('assignedTo').value = incident.assignedTo || '';
    document.getElementById('requester').value = incident.requester || '';
    document.getElementById('resolutionNotes').value = incident.resolutionNotes || '';

    // Load existing attachments
    if (incident.attachments && incident.attachments.length > 0) {
        currentAttachments = incident.attachments;
        displayCurrentAttachments();
    }
}

function setupEventListeners() {
    // Form submission
    document.getElementById('incident-form').addEventListener('submit', handleSubmit);

    // File attachment preview
    document.getElementById('attachments').addEventListener('change', handleFileSelection);
}

async function handleSubmit(e) {
    e.preventDefault();

    const form = e.target;
    if (!form.checkValidity()) {
        Notifications.error('Please fill in all required fields');
        return;
    }

    // Collect form data
    const formData = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        priority: document.getElementById('priority').value,
        status: document.getElementById('status').value,
        category: document.getElementById('category').value,
        flexCubeModule: document.getElementById('flexCubeModule').value,
        impact: document.getElementById('impact').value,
        urgency: document.getElementById('urgency').value,
        assignmentGroup: document.getElementById('assignmentGroup').value,
        assignedTo: document.getElementById('assignedTo').value,
        requester: document.getElementById('requester').value.trim(),
        resolutionNotes: document.getElementById('resolutionNotes').value.trim(),
        attachments: [...currentAttachments, ...newAttachments]
    };

    try {
        let incident;
        if (isEditMode) {
            incident = await IncidentStorage.update(currentIncidentId, formData);
            Notifications.success(`Incident ${incident.id} updated successfully`);
        } else {
            incident = await IncidentStorage.create(formData);
            Notifications.success(`Incident ${incident.id} created successfully`);
        }

        // Redirect to detail view after short delay
        setTimeout(() => {
            window.location.href = `incident-detail.html?id=${incident.id}`;
        }, 1500);

    } catch (error) {
        Notifications.error(`Failed to save incident: ${error.message}`);
    }
}

async function handleFileSelection(e) {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) {
        return;
    }

    // Validate file sizes
    const maxSize = 1024 * 1024; // 1MB
    const invalidFiles = files.filter(f => f.size > maxSize);
    
    if (invalidFiles.length > 0) {
        Notifications.error(`Some files exceed 1MB limit: ${invalidFiles.map(f => f.name).join(', ')}`);
        return;
    }

    // Convert files to base64
    try {
        const attachmentPromises = files.map(async file => {
            const base64 = await Utils.fileToBase64(file);
            return {
                name: file.name,
                type: file.type,
                size: file.size,
                data: base64,
                uploadedAt: new Date().toISOString()
            };
        });

        const newFiles = await Promise.all(attachmentPromises);
        newAttachments.push(...newFiles);
        
        displayAttachmentPreview();
        Notifications.success(`${files.length} file(s) attached`);

    } catch (error) {
        Notifications.error('Failed to process attachments');
    }
}

function displayCurrentAttachments() {
    const container = document.getElementById('current-attachments');
    
    if (currentAttachments.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <div style="margin-top: 8px; padding: 12px; background: var(--absa-light-gray); border-radius: var(--radius-sm);">
            <strong>Current Attachments:</strong>
            <div style="margin-top: 8px;">
                ${currentAttachments.map((att, index) => `
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                        <span>📎 ${Utils.escapeHTML(att.name)} (${formatFileSize(att.size)})</span>
                        <button type="button" 
                                onclick="removeCurrentAttachment(${index})" 
                                class="btn btn-danger btn-sm"
                                style="margin-left: auto;">
                            Remove
                        </button>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function displayAttachmentPreview() {
    const container = document.getElementById('attachment-preview');
    
    if (newAttachments.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <div style="margin-top: 8px; padding: 12px; background: #e8f5e9; border-radius: var(--radius-sm);">
            <strong>New Attachments:</strong>
            <div style="margin-top: 8px;">
                ${newAttachments.map((att, index) => `
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                        <span>📎 ${Utils.escapeHTML(att.name)} (${formatFileSize(att.size)})</span>
                        <button type="button" 
                                onclick="removeNewAttachment(${index})" 
                                class="btn btn-danger btn-sm"
                                style="margin-left: auto;">
                            Remove
                        </button>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function removeCurrentAttachment(index) {
    currentAttachments.splice(index, 1);
    displayCurrentAttachments();
    Notifications.info('Attachment removed');
}

function removeNewAttachment(index) {
    newAttachments.splice(index, 1);
    displayAttachmentPreview();
    
    // Clear file input if no new attachments
    if (newAttachments.length === 0) {
        document.getElementById('attachments').value = '';
    }
    
    Notifications.info('Attachment removed');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
