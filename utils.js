// Utils.js - Helper functions for incident management system

const Utils = {
    // Format date to readable string
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleString('en-ZA', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Format date to short format (no time)
    formatDateShort(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-ZA', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },

    // Get time ago string
    getTimeAgo(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };

        for (const [unit, secondsInUnit] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / secondsInUnit);
            if (interval >= 1) {
                return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
            }
        }
        return 'Just now';
    },

    // Search incidents
    searchIncidents(incidents, searchTerm) {
        if (!searchTerm) return incidents;
        
        const term = searchTerm.toLowerCase();
        return incidents.filter(inc => {
            return (
                inc.id.toLowerCase().includes(term) ||
                (inc.title && inc.title.toLowerCase().includes(term)) ||
                (inc.description && inc.description.toLowerCase().includes(term)) ||
                (inc.requester && inc.requester.toLowerCase().includes(term)) ||
                (inc.assignedTo && inc.assignedTo.toLowerCase().includes(term))
            );
        });
    },

    // Filter incidents by field
    filterIncidents(incidents, filters) {
        return incidents.filter(inc => {
            for (const [field, value] of Object.entries(filters)) {
                if (!value || value === 'all') continue;
                if (inc[field] !== value) return false;
            }
            return true;
        });
    },

    // Sort incidents
    sortIncidents(incidents, field, order = 'asc') {
        return [...incidents].sort((a, b) => {
            let aVal = a[field];
            let bVal = b[field];

            // Handle dates
            if (field === 'createdAt' || field === 'updatedAt') {
                aVal = new Date(aVal).getTime();
                bVal = new Date(bVal).getTime();
            }

            // Handle strings
            if (typeof aVal === 'string') {
                aVal = aVal.toLowerCase();
                bVal = bVal?.toLowerCase() || '';
            }

            if (order === 'asc') {
                return aVal > bVal ? 1 : -1;
            } else {
                return aVal < bVal ? 1 : -1;
            }
        });
    },

    // Get statistics
    getStatistics(incidents) {
        const stats = {
            total: incidents.length,
            byStatus: {},
            byPriority: {},
            byCategory: {},
            byFlexCubeModule: {},
            recentIncidents: []
        };

        incidents.forEach(inc => {
            // Count by status
            stats.byStatus[inc.status] = (stats.byStatus[inc.status] || 0) + 1;
            
            // Count by priority
            stats.byPriority[inc.priority] = (stats.byPriority[inc.priority] || 0) + 1;
            
            // Count by category
            if (inc.category) {
                stats.byCategory[inc.category] = (stats.byCategory[inc.category] || 0) + 1;
            }
            
            // Count by Flex Cube module
            if (inc.flexCubeModule) {
                stats.byFlexCubeModule[inc.flexCubeModule] = (stats.byFlexCubeModule[inc.flexCubeModule] || 0) + 1;
            }
        });

        // Get recent incidents (last 10)
        stats.recentIncidents = [...incidents]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 10);

        return stats;
    },

    // Export to CSV
    exportToCSV(incidents, filename = 'incidents.csv') {
        const headers = [
            'Incident Number', 'Title', 'Description', 'Status', 'Priority',
            'Category', 'Flex Cube Module', 'Impact', 'Urgency',
            'Assigned To', 'Requester', 'Created', 'Updated', 'Resolution Notes'
        ];

        const rows = incidents.map(inc => [
            inc.id,
            inc.title || '',
            inc.description || '',
            inc.status || '',
            inc.priority || '',
            inc.category || '',
            inc.flexCubeModule || '',
            inc.impact || '',
            inc.urgency || '',
            inc.assignedTo || '',
            inc.requester || '',
            this.formatDate(inc.createdAt),
            this.formatDate(inc.updatedAt),
            inc.resolutionNotes || ''
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        this.downloadFile(csvContent, filename, 'text/csv');
    },

    // Download file
    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    },

    // Get priority class for styling
    getPriorityClass(priority) {
        const classes = {
            'Critical': 'priority-critical',
            'High': 'priority-high',
            'Medium': 'priority-medium',
            'Low': 'priority-low'
        };
        return classes[priority] || '';
    },

    // Get status class for styling
    getStatusClass(status) {
        const classes = {
            'New': 'status-new',
            'In Progress': 'status-in-progress',
            'Resolved': 'status-resolved',
            'Closed': 'status-closed'
        };
        return classes[status] || '';
    },

    // Escape HTML to prevent XSS
    escapeHTML(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    // Paginate array
    paginate(array, page, perPage) {
        const start = (page - 1) * perPage;
        const end = start + perPage;
        return {
            items: array.slice(start, end),
            totalPages: Math.ceil(array.length / perPage),
            currentPage: page,
            totalItems: array.length
        };
    },

    // Convert file to base64
    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    // Base64 to blob for download
    base64ToBlob(base64, mimeType) {
        const byteString = atob(base64.split(',')[1]);
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
        }
        return new Blob([ab], { type: mimeType });
    }
};
