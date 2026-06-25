// Storage.js - API-based storage for incident management
// Connects to backend server for real-time state persistence in state.json

const API_BASE = 'http://localhost:3000/api';

const IncidentStorage = {
    // Get all incidents
    async getAll() {
        try {
            const response = await fetch(`${API_BASE}/incidents`);
            if (!response.ok) throw new Error('Failed to fetch incidents');
            return await response.json();
        } catch (error) {
            console.error('Error fetching incidents:', error);
            return [];
        }
    },

    // Get incident by ID
    async getById(id) {
        try {
            const response = await fetch(`${API_BASE}/incidents/${id}`);
            if (!response.ok) return null;
            return await response.json();
        } catch (error) {
            console.error('Error fetching incident:', error);
            return null;
        }
    },

    // Create new incident
    async create(incidentData) {
        const currentUser = (typeof Auth !== 'undefined' && Auth.getCurrentUser()) || { username: 'system', name: 'System' };
        
        const newIncident = {
            ...incidentData,
            createdBy: currentUser.username,
            workNotes: incidentData.workNotes || [],
            history: [{
                timestamp: new Date().toISOString(),
                action: 'created',
                user: currentUser.name,
                details: 'Incident created'
            }]
        };

        try {
            const response = await fetch(`${API_BASE}/incidents`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newIncident)
            });
            
            if (!response.ok) throw new Error('Failed to create incident');
            return await response.json();
        } catch (error) {
            console.error('Error creating incident:', error);
            throw error;
        }
    },

    // Update incident
    async update(id, updates) {
        try {
            // Get current incident first
            const oldIncident = await this.getById(id);
            if (!oldIncident) throw new Error(`Incident ${id} not found`);

            const currentUser = (typeof Auth !== 'undefined' && Auth.getCurrentUser()) || { username: 'system', name: 'System' };
            
            // Check permissions
            if (!this._canModifyIncident(oldIncident, currentUser)) {
                throw new Error('You do not have permission to modify this incident');
            }
            
            // Track changes in history
            const changes = this._getChanges(oldIncident, updates);
            const newHistory = [...(oldIncident.history || [])];
            
            if (changes.length > 0) {
                changes.forEach(change => {
                    newHistory.push({
                        timestamp: new Date().toISOString(),
                        action: 'field_updated',
                        field: change.field,
                        oldValue: change.oldValue,
                        newValue: change.newValue,
                        user: currentUser.name
                    });
                    
                    // Send email for critical field changes
                    if (['status', 'priority', 'assignedTo'].includes(change.field)) {
                        this._sendFieldChangeNotification(oldIncident, change.field, change.oldValue, change.newValue, currentUser);
                    }
                });
            }

            const updatedData = {
                ...oldIncident,
                ...updates,
                history: newHistory,
                updatedAt: new Date().toISOString(),
                lastUpdatedBy: currentUser.username
            };

            const response = await fetch(`${API_BASE}/incidents/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData)
            });
            
            if (!response.ok) throw new Error('Failed to update incident');
            return await response.json();
        } catch (error) {
            console.error('Error updating incident:', error);
            throw error;
        }
    },

    // Check if user can modify incident
    _canModifyIncident(incident, currentUser) {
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
    },

    // Send notification for field changes
    async _sendFieldChangeNotification(incident, field, oldValue, newValue, user) {
        try {
            const stakeholders = this._getIncidentStakeholders(incident);
            console.log(`📧 Field change notification: ${field} changed from "${oldValue}" to "${newValue}" by ${user.name}`);
            console.log(`   Recipients:`, stakeholders.map(s => s.username).join(', '));
        } catch (error) {
            console.warn('Failed to send field change notification:', error);
        }
    },

    // Delete incident
    async delete(id) {
        try {
            const response = await fetch(`${API_BASE}/incidents/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) throw new Error('Failed to delete incident');
            return true;
        } catch (error) {
            console.error('Error deleting incident:', error);
            throw error;
        }
    },

    // Add work note to incident and send email notifications
    async addWorkNote(id, noteText) {
        try {
            const incident = await this.getById(id);
            if (!incident) throw new Error(`Incident ${id} not found`);
            
            const currentUser = (typeof Auth !== 'undefined' && Auth.getCurrentUser()) || { username: 'system', name: 'System' };
            const workNote = {
                note: noteText,
                author: currentUser.username,
                authorName: currentUser.name,
                timestamp: new Date().toISOString(),
                type: 'work_note'
            };
            
            const workNotes = [...(incident.workNotes || []), workNote];
            
            // Add event to history
            const history = [...(incident.history || [])];
            history.push({
                timestamp: new Date().toISOString(),
                action: 'work_note_added',
                user: currentUser.name,
                details: `Work note added: ${noteText.substring(0, 50)}${noteText.length > 50 ? '...' : ''}`
            });
            
            // Send email notifications to stakeholders
            await this._sendWorkNoteNotification(incident, workNote, currentUser);
            
            return await this.update(id, { workNotes, history });
        } catch (error) {
            console.error('Error adding work note:', error);
            throw error;
        }
    },

    // Send email notification for work note
    async _sendWorkNoteNotification(incident, workNote, author) {
        try {
            // Build stakeholder list
            const stakeholders = this._getIncidentStakeholders(incident);
            
            const notification = {
                incidentId: incident.id,
                incidentTitle: incident.title,
                workNote: workNote.note,
                author: author.name,
                timestamp: workNote.timestamp,
                recipients: stakeholders,
                emailSent: new Date().toISOString()
            };
            
            // Log notification (in production, this would send actual emails)
            console.log('📧 Email notification sent:', notification);
            
            // Show toast notification
            if (typeof Notifications !== 'undefined') {
                Notifications.success(`Work note added and ${stakeholders.length} stakeholders notified`);
            }
            
            return notification;
        } catch (error) {
            console.warn('Failed to send email notification:', error);
        }
    },

    // Get list of stakeholders for incident
    _getIncidentStakeholders(incident) {
        const stakeholders = [];
        
        // Add creator
        if (incident.createdBy) {
            stakeholders.push({
                username: incident.createdBy,
                role: 'Reporter'
            });
        }
        
        // Add assigned user
        if (incident.assignedTo) {
            stakeholders.push({
                username: incident.assignedTo,
                role: 'Assignee'
            });
        }
        
        // Add all users who have added work notes
        if (incident.workNotes && incident.workNotes.length > 0) {
            incident.workNotes.forEach(note => {
                if (note.author && !stakeholders.find(s => s.username === note.author)) {
                    stakeholders.push({
                        username: note.author,
                        role: 'Contributor'
                    });
                }
            });
        }
        
        // Add requester if different from creator
        if (incident.requester && !stakeholders.find(s => s.username === incident.requester)) {
            stakeholders.push({
                username: incident.requester,
                role: 'Requester'
            });
        }
        
        return stakeholders;
    },

    // Get changes between old and new data
    _getChanges(oldData, newData) {
        const changes = [];
        const excludeFields = ['updatedAt', 'history', 'createdAt', 'id', 'workNotes', 'createdBy'];

        for (const key in newData) {
            if (excludeFields.includes(key)) continue;
            if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
                changes.push({
                    field: key,
                    oldValue: oldData[key],
                    newValue: newData[key]
                });
            }
        }
        return changes;
    },

    // Clear all data
    async clearAll() {
        try {
            const response = await fetch(`${API_BASE}/clear`, {
                method: 'POST'
            });
            
            if (!response.ok) throw new Error('Failed to clear data');
            return true;
        } catch (error) {
            console.error('Error clearing data:', error);
            throw error;
        }
    },

    // Export all data
    async exportData() {
        try {
            const response = await fetch(`${API_BASE}/export`);
            if (!response.ok) throw new Error('Failed to export data');
            return await response.json();
        } catch (error) {
            console.error('Error exporting data:', error);
            return { incidents: [], counter: '0' };
        }
    },

    // Import data
    async importData(data, mode = 'append') {
        try {
            const response = await fetch(`${API_BASE}/import`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ incidents: data.incidents, mode })
            });
            
            if (!response.ok) throw new Error('Failed to import data');
            return await response.json();
        } catch (error) {
            console.error('Error importing data:', error);
            throw error;
        }
    }
};
