// Global variables
let authToken = localStorage.getItem('authToken');
let userData = JSON.parse(localStorage.getItem('userData') || '{}');
let currentPage = 1;
let usersPerPage = 10;

// DOM elements
const adminWelcome = document.getElementById('adminWelcome');
const logoutBtn = document.getElementById('logoutBtn');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    initializeApp();
    loadDashboard();
});

function checkAuthentication() {
    if (!authToken || userData.role !== 'admin') {
        window.location.href = '/';
        return;
    }
    
    if (userData.firstName) {
        adminWelcome.textContent = `Welcome, ${userData.firstName}!`;
    }
}

function initializeApp() {
    setupNavigation();
    setupEventListeners();
    setupModalControls();
}

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active class from all links and sections
            navLinks.forEach(l => l.classList.remove('active'));
            contentSections.forEach(s => s.classList.remove('active'));
            
            // Add active class to clicked link
            link.classList.add('active');
            
            // Show corresponding section
            const sectionId = link.getAttribute('data-section');
            const section = document.getElementById(sectionId);
            if (section) {
                section.classList.add('active');
                loadSectionData(sectionId);
            }
        });
    });
}

function setupEventListeners() {
    // Logout
    logoutBtn.addEventListener('click', handleLogout);
    
    // Create election
    document.getElementById('createElectionBtn').addEventListener('click', () => showModal('createElectionModal'));
    document.getElementById('createElectionForm').addEventListener('submit', handleCreateElection);
    document.getElementById('addCandidateBtn').addEventListener('click', addCandidateForm);
    
    // Message form
    document.getElementById('messageForm').addEventListener('submit', handleSendMessage);
    
    // User search and filter
    document.getElementById('userSearch').addEventListener('input', debounce(handleUserSearch, 300));
    document.getElementById('constituencyFilter').addEventListener('change', handleUserFilter);
}

function setupModalControls() {
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            hideModal(modal.id);
        });
    });
    
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            hideModal(event.target.id);
        }
    });
}

async function loadSectionData(sectionId) {
    switch (sectionId) {
        case 'dashboard':
            await loadDashboard();
            break;
        case 'users':
            await loadUsers();
            break;
        case 'elections':
            await loadElections();
            break;
        case 'messages':
            await loadConstituencies();
            break;
        case 'reports':
            await loadReports();
            break;
    }
}

async function loadDashboard() {
    try {
        showLoading('Loading dashboard...');
        
        const response = await fetch('/api/admin/dashboard', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayDashboardStats(result.dashboard);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Load dashboard error:', error);
        showAlert('Failed to load dashboard data', 'error');
    } finally {
        hideLoading();
    }
}

function displayDashboardStats(dashboard) {
    const { overview, constituencyStats } = dashboard;
    
    // Update stat cards
    document.getElementById('totalUsers').textContent = overview.totalUsers;
    document.getElementById('verifiedUsers').textContent = overview.verifiedUsers;
    document.getElementById('activeMembers').textContent = overview.activeMembers;
    document.getElementById('totalVotes').textContent = overview.totalVotes;
    
    // Display constituency chart
    displayConstituencyChart(constituencyStats);
}

function displayConstituencyChart(constituencyStats) {
    const chartContent = document.getElementById('constituencyChart');
    
    if (constituencyStats.length === 0) {
        chartContent.innerHTML = '<p>No constituency data available</p>';
        return;
    }
    
    chartContent.innerHTML = constituencyStats.map(stat => `
        <div class="constituency-stat">
            <h4>${stat._id || 'Unknown'}</h4>
            <div class="stat-bars">
                <div class="stat-bar">
                    <span>Total Users: ${stat.totalUsers}</span>
                    <div class="bar">
                        <div class="bar-fill" style="width: ${(stat.totalUsers / Math.max(...constituencyStats.map(s => s.totalUsers))) * 100}%"></div>
                    </div>
                </div>
                <div class="stat-bar">
                    <span>Verified: ${stat.verifiedUsers}</span>
                    <div class="bar">
                        <div class="bar-fill verified" style="width: ${stat.totalUsers > 0 ? (stat.verifiedUsers / stat.totalUsers) * 100 : 0}%"></div>
                    </div>
                </div>
                <div class="stat-bar">
                    <span>Members: ${stat.activeMembers}</span>
                    <div class="bar">
                        <div class="bar-fill members" style="width: ${stat.totalUsers > 0 ? (stat.activeMembers / stat.totalUsers) * 100 : 0}%"></div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

async function loadUsers(page = 1, search = '', constituency = '') {
    try {
        showLoading('Loading users...');
        
        const params = new URLSearchParams({
            page,
            limit: usersPerPage,
            search,
            constituency
        });
        
        const response = await fetch(`/api/admin/users?${params}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayUsers(result.users);
            displayPagination(result.pagination, 'usersPagination');
            populateConstituencyFilter(result.users);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Load users error:', error);
        showAlert('Failed to load users', 'error');
    } finally {
        hideLoading();
    }
}

function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No users found</td></tr>';
        return;
    }
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.firstName} ${user.lastName}</td>
            <td>${user.email}</td>
            <td>${user.mobile}</td>
            <td>${user.address?.constituency || 'Not specified'}</td>
            <td>
                <span class="status-badge ${user.isVerified ? 'status-verified' : 'status-pending'}">
                    ${user.isVerified ? 'Verified' : 'Pending'}
                </span>
            </td>
            <td>
                <span class="status-badge ${user.partyMembership?.isActive ? 'status-verified' : 'status-inactive'}">
                    ${user.partyMembership?.isActive ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editUser('${user._id}')">Edit</button>
                <button class="btn btn-sm ${user.isActive ? 'btn-danger' : 'btn-success'}" 
                        onclick="toggleUserStatus('${user._id}', ${!user.isActive})">
                    ${user.isActive ? 'Deactivate' : 'Activate'}
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadElections() {
    try {
        showLoading('Loading elections...');
        
        const response = await fetch('/api/admin/elections', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayElections(result.elections);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Load elections error:', error);
        showAlert('Failed to load elections', 'error');
    } finally {
        hideLoading();
    }
}

function displayElections(elections) {
    const electionsGrid = document.getElementById('electionsGrid');
    
    if (elections.length === 0) {
        electionsGrid.innerHTML = '<p class="no-data">No elections found</p>';
        return;
    }
    
    electionsGrid.innerHTML = elections.map(election => `
        <div class="election-card">
            <div class="election-header">
                <div>
                    <h3 class="election-title">${election.title}</h3>
                    <p>Constituency: ${election.constituency}</p>
                </div>
                <span class="election-status status-${election.status}">
                    ${election.status.charAt(0).toUpperCase() + election.status.slice(1)}
                </span>
            </div>
            <div class="election-info">
                <p><strong>Description:</strong> ${election.description || 'No description'}</p>
                <p><strong>Start:</strong> ${formatDateTime(election.startDate)}</p>
                <p><strong>End:</strong> ${formatDateTime(election.endDate)}</p>
                <p><strong>Candidates:</strong> ${election.candidates.length}</p>
                <p><strong>Total Votes:</strong> ${election.totalVotes}</p>
            </div>
            <div class="election-actions">
                <button class="btn btn-sm btn-primary" onclick="viewElectionStats('${election._id}')">
                    View Stats
                </button>
                <button class="btn btn-sm btn-secondary" onclick="editElection('${election._id}')">
                    Edit
                </button>
            </div>
        </div>
    `).join('');
}

async function loadConstituencies() {
    try {
        const response = await fetch('/api/admin/users', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            const constituencies = [...new Set(result.users
                .map(user => user.address?.constituency)
                .filter(Boolean)
            )];
            
            populateConstituencySelect(constituencies);
        }
    } catch (error) {
        console.error('Load constituencies error:', error);
    }
}

function populateConstituencySelect(constituencies) {
    const select = document.getElementById('targetConstituency');
    select.innerHTML = '<option value="">All Constituencies</option>' +
        constituencies.map(constituency => 
            `<option value="${constituency}">${constituency}</option>`
        ).join('');
}

function populateConstituencyFilter(users) {
    const constituencies = [...new Set(users
        .map(user => user.address?.constituency)
        .filter(Boolean)
    )];
    
    const filter = document.getElementById('constituencyFilter');
    filter.innerHTML = '<option value="">All Constituencies</option>' +
        constituencies.map(constituency => 
            `<option value="${constituency}">${constituency}</option>`
        ).join('');
}

async function handleCreateElection(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    
    // Collect candidates
    const candidateForms = document.querySelectorAll('.candidate-form');
    const candidates = Array.from(candidateForms).map(form => ({
        name: form.querySelector('input[name="candidateName"]').value,
        party: form.querySelector('input[name="candidateParty"]').value,
        symbol: form.querySelector('input[name="candidateSymbol"]').value
    })).filter(candidate => candidate.name && candidate.party);
    
    const electionData = {
        title: formData.get('title'),
        description: formData.get('description'),
        constituency: formData.get('constituency'),
        startDate: formData.get('startDate'),
        endDate: formData.get('endDate'),
        candidates
    };
    
    try {
        showLoading('Creating election...');
        
        const response = await fetch('/api/admin/elections', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(electionData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            hideModal('createElectionModal');
            showAlert('Election created successfully!', 'success');
            loadElections();
            e.target.reset();
            resetCandidatesForms();
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('Create election error:', error);
        showAlert('Failed to create election', 'error');
    } finally {
        hideLoading();
    }
}

function addCandidateForm() {
    const candidatesList = document.getElementById('candidatesList');
    const candidateForm = document.createElement('div');
    candidateForm.className = 'candidate-form';
    candidateForm.innerHTML = `
        <div class="form-row">
            <div class="form-group">
                <label>Name:</label>
                <input type="text" name="candidateName" required>
            </div>
            <div class="form-group">
                <label>Party:</label>
                <input type="text" name="candidateParty" required>
            </div>
            <div class="form-group">
                <label>Symbol:</label>
                <input type="text" name="candidateSymbol">
            </div>
            <div class="form-group">
                <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('.candidate-form').remove()">
                    Remove
                </button>
            </div>
        </div>
    `;
    candidatesList.appendChild(candidateForm);
}

function resetCandidatesForms() {
    const candidatesList = document.getElementById('candidatesList');
    candidatesList.innerHTML = `
        <div class="candidate-form">
            <div class="form-row">
                <div class="form-group">
                    <label>Name:</label>
                    <input type="text" name="candidateName" required>
                </div>
                <div class="form-group">
                    <label>Party:</label>
                    <input type="text" name="candidateParty" required>
                </div>
                <div class="form-group">
                    <label>Symbol:</label>
                    <input type="text" name="candidateSymbol">
                </div>
            </div>
        </div>
    `;
}

async function handleSendMessage(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const messageData = {
        subject: formData.get('subject'),
        content: formData.get('content'),
        targetConstituency: formData.get('targetConstituency')
    };
    
    try {
        showLoading('Sending message...');
        
        const response = await fetch('/api/admin/messages/broadcast', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(messageData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showAlert('Message sent successfully!', 'success');
            e.target.reset();
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('Send message error:', error);
        showAlert('Failed to send message', 'error');
    } finally {
        hideLoading();
    }
}

async function toggleUserStatus(userId, newStatus) {
    try {
        showLoading('Updating user status...');
        
        const response = await fetch(`/api/admin/users/${userId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ isActive: newStatus })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showAlert('User status updated successfully!', 'success');
            loadUsers(currentPage);
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('Toggle user status error:', error);
        showAlert('Failed to update user status', 'error');
    } finally {
        hideLoading();
    }
}

function handleUserSearch() {
    const search = document.getElementById('userSearch').value;
    const constituency = document.getElementById('constituencyFilter').value;
    currentPage = 1;
    loadUsers(currentPage, search, constituency);
}

function handleUserFilter() {
    const search = document.getElementById('userSearch').value;
    const constituency = document.getElementById('constituencyFilter').value;
    currentPage = 1;
    loadUsers(currentPage, search, constituency);
}

function displayPagination(pagination, containerId) {
    const container = document.getElementById(containerId);
    const { page, pages, total } = pagination;
    
    if (pages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let paginationHtml = '';
    
    // Previous button
    if (page > 1) {
        paginationHtml += `<button onclick="changePage(${page - 1})">Previous</button>`;
    }
    
    // Page numbers
    for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) {
        paginationHtml += `<button class="${i === page ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    }
    
    // Next button
    if (page < pages) {
        paginationHtml += `<button onclick="changePage(${page + 1})">Next</button>`;
    }
    
    container.innerHTML = paginationHtml;
}

function changePage(page) {
    currentPage = page;
    const search = document.getElementById('userSearch').value;
    const constituency = document.getElementById('constituencyFilter').value;
    loadUsers(currentPage, search, constituency);
}

function handleLogout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    window.location.href = '/';
}

// Utility functions
function showModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function hideModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    document.body.style.overflow = 'auto';
}

function showLoading(message = 'Loading...') {
    const loadingOverlay = document.createElement('div');
    loadingOverlay.id = 'loadingOverlay';
    loadingOverlay.className = 'loading-overlay';
    loadingOverlay.innerHTML = `
        <div class="spinner"></div>
        <p>${message}</p>
    `;
    document.body.appendChild(loadingOverlay);
}

function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.remove();
    }
}

function showAlert(message, type) {
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
    
    document.body.appendChild(alert);
    
    setTimeout(() => {
        if (alert.parentNode) {
            alert.remove();
        }
    }, 5000);
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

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

// Placeholder functions for future implementation
function editUser(userId) {
    showAlert('Edit user functionality coming soon!', 'info');
}

function editElection(electionId) {
    showAlert('Edit election functionality coming soon!', 'info');
}

function viewElectionStats(electionId) {
    showAlert('Election statistics view coming soon!', 'info');
}

function loadReports() {
    showAlert('Reports section coming soon!', 'info');
}
