const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;
const STATE_FILE = path.join(__dirname, 'state.json');

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(__dirname));

// Initialize state file if it doesn't exist
async function initializeState() {
    try {
        await fs.access(STATE_FILE);
    } catch (error) {
        const initialState = {
            incidents: [],
            counter: 0,
            users: [],
            lastUpdated: new Date().toISOString()
        };
        await fs.writeFile(STATE_FILE, JSON.stringify(initialState, null, 2));
        console.log('State file initialized');
    }
}

// Read state from file
async function readState() {
    try {
        const data = await fs.readFile(STATE_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading state:', error);
        return { incidents: [], counter: 0, users: [], lastUpdated: new Date().toISOString() };
    }
}

// Write state to file
async function writeState(state) {
    try {
        state.lastUpdated = new Date().toISOString();
        await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing state:', error);
        return false;
    }
}

// API Routes

// Get all incidents
app.get('/api/incidents', async (req, res) => {
    const state = await readState();
    res.json(state.incidents);
});

// Get incident by ID
app.get('/api/incidents/:id', async (req, res) => {
    const state = await readState();
    const incident = state.incidents.find(inc => inc.id === req.params.id);
    if (incident) {
        res.json(incident);
    } else {
        res.status(404).json({ error: 'Incident not found' });
    }
});

// Create incident
app.post('/api/incidents', async (req, res) => {
    const state = await readState();
    state.counter++;
    const newIncident = {
        id: `INC${state.counter.toString().padStart(4, '0')}`,
        ...req.body,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    state.incidents.push(newIncident);
    
    if (await writeState(state)) {
        res.status(201).json(newIncident);
    } else {
        res.status(500).json({ error: 'Failed to save incident' });
    }
});

// Update incident
app.put('/api/incidents/:id', async (req, res) => {
    const state = await readState();
    const index = state.incidents.findIndex(inc => inc.id === req.params.id);
    
    if (index === -1) {
        return res.status(404).json({ error: 'Incident not found' });
    }
    
    state.incidents[index] = {
        ...state.incidents[index],
        ...req.body,
        updatedAt: new Date().toISOString()
    };
    
    if (await writeState(state)) {
        res.json(state.incidents[index]);
    } else {
        res.status(500).json({ error: 'Failed to update incident' });
    }
});

// Delete incident
app.delete('/api/incidents/:id', async (req, res) => {
    const state = await readState();
    const index = state.incidents.findIndex(inc => inc.id === req.params.id);
    
    if (index === -1) {
        return res.status(404).json({ error: 'Incident not found' });
    }
    
    state.incidents.splice(index, 1);
    
    if (await writeState(state)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to delete incident' });
    }
});

// Get counter
app.get('/api/counter', async (req, res) => {
    const state = await readState();
    res.json({ counter: state.counter });
});

// Clear all data
app.post('/api/clear', async (req, res) => {
    const state = {
        incidents: [],
        counter: 0,
        users: [],
        lastUpdated: new Date().toISOString()
    };
    
    if (await writeState(state)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to clear data' });
    }
});

// Import data
app.post('/api/import', async (req, res) => {
    const state = await readState();
    const { incidents, mode } = req.body;
    
    if (mode === 'replace') {
        state.incidents = [];
        state.counter = 0;
    }
    
    incidents.forEach(incident => {
        state.counter++;
        const newIncident = {
            id: `INC${state.counter.toString().padStart(4, '0')}`,
            ...incident,
            createdAt: incident.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        state.incidents.push(newIncident);
    });
    
    if (await writeState(state)) {
        res.json({ success: true, count: incidents.length });
    } else {
        res.status(500).json({ error: 'Failed to import data' });
    }
});

// Export data
app.get('/api/export', async (req, res) => {
    const state = await readState();
    res.json({
        incidents: state.incidents,
        counter: state.counter.toString()
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
async function start() {
    await initializeState();
    app.listen(PORT, () => {
        console.log(`
╔════════════════════════════════════════════════════════════════╗
║  ABSA Flex Cube Incident Management System - Backend Server   ║
╚════════════════════════════════════════════════════════════════╝

Server running at: http://localhost:${PORT}
State file: ${STATE_FILE}

API Endpoints:
  GET    /api/incidents          - Get all incidents
  GET    /api/incidents/:id      - Get incident by ID
  POST   /api/incidents          - Create incident
  PUT    /api/incidents/:id      - Update incident
  DELETE /api/incidents/:id      - Delete incident
  POST   /api/import             - Import incidents
  GET    /api/export             - Export all data
  POST   /api/clear              - Clear all data

Frontend: Open login.html in your browser
        `);
    });
}

start().catch(console.error);
