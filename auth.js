// Auth.js - Authentication and User Management

const Auth = {
    USERS_KEY: 'absa_users',
    CURRENT_USER_KEY: 'absa_current_user',
    
    // Initialize with default users and groups
    init() {
        if (!localStorage.getItem(this.USERS_KEY)) {
            this.createDefaultUsers();
        }
    },

    // Groups and users structure
    createDefaultUsers() {
        const users = [
            // Group 1: IT Infrastructure Team
            { username: 'jmthembu', password: 'Absa2024!IT', name: 'John Mthembu', group: 'IT Infrastructure Team', role: 'Support Agent' },
            { username: 'sndlovu', password: 'Absa2024!IT', name: 'Sipho Ndlovu', group: 'IT Infrastructure Team', role: 'Support Agent' },
            { username: 'tmahlangu', password: 'Absa2024!IT', name: 'Thandi Mahlangu', group: 'IT Infrastructure Team', role: 'Team Lead' },
            { username: 'pmokoena', password: 'Absa2024!IT', name: 'Peter Mokoena', group: 'IT Infrastructure Team', role: 'Support Agent' },
            { username: 'lkhumalo', password: 'Absa2024!IT', name: 'Lindiwe Khumalo', group: 'IT Infrastructure Team', role: 'Support Agent' },

            // Group 2: Core Banking Support Team
            { username: 'mdlamini', password: 'Absa2024!CBS', name: 'Moses Dlamini', group: 'Core Banking Support Team', role: 'Support Agent' },
            { username: 'nnkosi', password: 'Absa2024!CBS', name: 'Nomsa Nkosi', group: 'Core Banking Support Team', role: 'Support Agent' },
            { username: 'bvanzyl', password: 'Absa2024!CBS', name: 'Ben van Zyl', group: 'Core Banking Support Team', role: 'Team Lead' },
            { username: 'zmabaso', password: 'Absa2024!CBS', name: 'Zanele Mabaso', group: 'Core Banking Support Team', role: 'Senior Agent' },

            // Group 3: Flex Cube Specialists
            { username: 'kkruger', password: 'Absa2024!FC', name: 'Kobus Kruger', group: 'Flex Cube Specialists', role: 'Specialist' },
            { username: 'fmolefe', password: 'Absa2024!FC', name: 'Frank Molefe', group: 'Flex Cube Specialists', role: 'Specialist' },
            { username: 'rgovender', password: 'Absa2024!FC', name: 'Ravi Govender', group: 'Flex Cube Specialists', role: 'Team Lead' },
            { username: 'nnaidoo', password: 'Absa2024!FC', name: 'Nisha Naidoo', group: 'Flex Cube Specialists', role: 'Specialist' },
            { username: 'jwilliams', password: 'Absa2024!FC', name: 'James Williams', group: 'Flex Cube Specialists', role: 'Senior Specialist' },

            // Group 4: Network Operations
            { username: 'sbotha', password: 'Absa2024!NET', name: 'Sarel Botha', group: 'Network Operations', role: 'Network Engineer' },
            { username: 'mradebe', password: 'Absa2024!NET', name: 'Mandla Radebe', group: 'Network Operations', role: 'Network Engineer' },
            { username: 'aroberts', password: 'Absa2024!NET', name: 'Amanda Roberts', group: 'Network Operations', role: 'Team Lead' },
            { username: 'tsmith', password: 'Absa2024!NET', name: 'Tom Smith', group: 'Network Operations', role: 'Senior Engineer' },

            // Group 5: Database Administration
            { username: 'pjoubert', password: 'Absa2024!DBA', name: 'Pieter Joubert', group: 'Database Administration', role: 'DBA' },
            { username: 'lsithole', password: 'Absa2024!DBA', name: 'Lucky Sithole', group: 'Database Administration', role: 'DBA' },
            { username: 'cpatel', password: 'Absa2024!DBA', name: 'Chandni Patel', group: 'Database Administration', role: 'Team Lead' },
            { username: 'dvanwyk', password: 'Absa2024!DBA', name: 'David van Wyk', group: 'Database Administration', role: 'Senior DBA' },

            // Group 6: Application Support
            { username: 'emoyo', password: 'Absa2024!APP', name: 'Elizabeth Moyo', group: 'Application Support', role: 'Application Analyst' },
            { username: 'jduplessis', password: 'Absa2024!APP', name: 'Jacques Duplessis', group: 'Application Support', role: 'Application Analyst' },
            { username: 'nmbatha', password: 'Absa2024!APP', name: 'Nkosana Mbatha', group: 'Application Support', role: 'Team Lead' },
            { username: 'slouw', password: 'Absa2024!APP', name: 'Susan Louw', group: 'Application Support', role: 'Senior Analyst' },
            { username: 'hmohapi', password: 'Absa2024!APP', name: 'Harold Mohapi', group: 'Application Support', role: 'Application Analyst' },

            // Group 7: Security Team
            { username: 'bpretorius', password: 'Absa2024!SEC', name: 'Brenda Pretorius', group: 'Security Team', role: 'Security Analyst' },
            { username: 'tngubane', password: 'Absa2024!SEC', name: 'Thabo Ngubane', group: 'Security Team', role: 'Security Analyst' },
            { username: 'mdejager', password: 'Absa2024!SEC', name: 'Martin de Jager', group: 'Security Team', role: 'Team Lead' },
            { username: 'zmatshoba', password: 'Absa2024!SEC', name: 'Zodwa Matshoba', group: 'Security Team', role: 'Senior Analyst' },

            // Group 8: Management
            { username: 'rvanrensburg', password: 'Absa2024!MGR', name: 'Riana van Rensburg', group: 'Management', role: 'IT Manager' },
            { username: 'skhumalo', password: 'Absa2024!MGR', name: 'Simphiwe Khumalo', group: 'Management', role: 'Operations Manager' },
            { username: 'gmoodley', password: 'Absa2024!MGR', name: 'Gopal Moodley', group: 'Management', role: 'Service Delivery Manager' },
            { username: 'acoetzee', password: 'Absa2024!MGR', name: 'Adriaan Coetzee', group: 'Management', role: 'Infrastructure Manager' },

            // Admin user
            { username: 'admin', password: 'Absa@Admin2024', name: 'System Administrator', group: 'Management', role: 'Administrator' }
        ];

        localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    },

    // Get all users
    getAllUsers() {
        this.init();
        return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    },

    // Get all groups
    getAllGroups() {
        const users = this.getAllUsers();
        const groups = [...new Set(users.map(u => u.group))];
        return groups.sort();
    },

    // Get users by group
    getUsersByGroup(group) {
        const users = this.getAllUsers();
        return users.filter(u => u.group === group);
    },

    // Login
    login(username, password) {
        const users = this.getAllUsers();
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
            const userSession = {
                username: user.username,
                name: user.name,
                group: user.group,
                role: user.role,
                loginTime: new Date().toISOString()
            };
            localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(userSession));
            return userSession;
        }
        return null;
    },

    // Logout
    logout() {
        localStorage.removeItem(this.CURRENT_USER_KEY);
    },

    // Get current user
    getCurrentUser() {
        const userData = localStorage.getItem(this.CURRENT_USER_KEY);
        return userData ? JSON.parse(userData) : null;
    },

    // Check if logged in
    isLoggedIn() {
        return this.getCurrentUser() !== null;
    },

    // Require authentication (redirect to login if not logged in)
    requireAuth() {
        if (!this.isLoggedIn() && !window.location.pathname.endsWith('login.html')) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }
};

// Initialize auth on load
Auth.init();
