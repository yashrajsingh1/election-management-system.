// Global variables
let authToken = localStorage.getItem('authToken');
let userData = JSON.parse(localStorage.getItem('userData') || '{}');
let currentElection = null;
let selectedCandidate = null;

// DOM elements
const userWelcome = document.getElementById('userWelcome');
const logoutBtn = document.getElementById('logoutBtn');
const votingModal = document.getElementById('votingModal');
const profileModal = document.getElementById('profileModal');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    initializeApp();
    loadDashboardData();
});

function checkAuthentication() {
    if (!authToken) {
        window.location.href = '/';
        return;
    }
    
    // Display user welcome message
    if (userData.firstName) {
        userWelcome.textContent = `Welcome, ${userData.firstName}!`;
    }
}

function initializeApp() {
    setupEventListeners();
    setupModalControls();
}

function setupEventListeners() {
    // Logout functionality
    logoutBtn.addEventListener('click', handleLogout);
    
    // Profile actions
    document.getElementById('editProfileBtn').addEventListener('click', () => showModal('profileModal'));
    document.getElementById('applyMembershipBtn').addEventListener('click', handleMembershipApplication);
    
    // Form submissions
    document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);
    
    // Voting actions
    document.getElementById('castVoteBtn').addEventListener('click', handleVoteSubmission);
    document.getElementById('cancelVoteBtn').addEventListener('click', () => hideModal('votingModal'));
}

function setupModalControls() {
    // Close modals when clicking the X
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            hideModal(modal.id);
        });
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            hideModal(event.target.id);
        }
    });
}

async function loadDashboardData() {
    try {
        showLoading('Loading dashboard...');
        
        // Load all data in parallel
        await Promise.all([
            loadElections(),
            loadVotingHistory(),
            loadProfile(),
            loadMembershipStatus()
        ]);
        
    } catch (error) {
        console.error('Dashboard loading error:', error);
        showAlert('Failed to load dashboard data', 'error');
    } finally {
        hideLoading();
    }
}

async function loadElections() {
    try {
        const response = await fetch('/api/vote/elections', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayElections(result.elections);
            document.getElementById('activeElectionsCount').textContent = result.elections.length;
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Load elections error:', error);
        document.getElementById('activeElectionsCount').textContent = 'Error';
    }
}

async function loadVotingHistory() {
    try {
        const response = await fetch('/api/vote/history', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayVotingHistory(result.votes);
            document.getElementById('userVotesCount').textContent = result.votes.length;
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Load voting history error:', error);
        document.getElementById('userVotesCount').textContent = 'Error';
    }
}

async function loadProfile() {
    try {
        const response = await fetch('/api/voter/profile', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayProfile(result.user);
            userData = result.user;
            localStorage.setItem('userData', JSON.stringify(userData));
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Load profile error:', error);
    }
}

async function loadMembershipStatus() {
    try {
        const response = await fetch('/api/voter/membership-status', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            const status = result.membership.isActive ? 'Active Member' : 'Not a Member';
            document.getElementById('membershipStatus').textContent = status;
        } else {
            document.getElementById('membershipStatus').textContent = 'Unknown';
        }
    } catch (error) {
        console.error('Load membership status error:', error);
        document.getElementById('membershipStatus').textContent = 'Error';
    }
}

function displayElections(elections) {
    const electionsList = document.getElementById('electionsList');
    
    if (elections.length === 0) {
        electionsList.innerHTML = '<p class="no-data">No active elections in your constituency.</p>';
        return;
    }
    
    electionsList.innerHTML = elections.map(election => `
        <div class="election-card">
            <div class="election-header">
                <div>
                    <h3 class="election-title">${election.title}</h3>
                    <p class="election-constituency">Constituency: ${election.constituency}</p>
                </div>
                <span class="election-status ${election.hasVoted ? 'status-voted' : 'status-active'}">
                    ${election.hasVoted ? 'Voted' : 'Active'}
                </span>
            </div>
            <div class="election-info">
                <p><strong>Description:</strong> ${election.description || 'No description available'}</p>
                <p><strong>Start Date:</strong> ${formatDateTime(election.startDate)}</p>
                <p><strong>End Date:</strong> ${formatDateTime(election.endDate)}</p>
                <p><strong>Candidates:</strong> ${election.candidates.length}</p>
            </div>
            <div class="election-actions">
                ${!election.hasVoted ? 
                    `<button class="btn btn-primary" onclick="openVotingModal('${election._id}')">Vote Now</button>` :
                    `<button class="btn btn-secondary" disabled>Already Voted</button>`
                }
                <button class="btn btn-outline" onclick="viewElectionResults('${election._id}')">View Results</button>
            </div>
        </div>
    `).join('');
}

function displayVotingHistory(votes) {
    const votingHistory = document.getElementById('votingHistory');
    
    if (votes.length === 0) {
        votingHistory.innerHTML = '<p class="no-data">No voting history available.</p>';
        return;
    }
    
    votingHistory.innerHTML = votes.map(vote => `
        <div class="history-item">
            <div class="history-details">
                <h4>${vote.election.title}</h4>
                <p>Candidate: ${vote.candidateName} | Constituency: ${vote.constituency}</p>
            </div>
            <div class="history-date">
                ${formatDateTime(vote.votedAt)}
            </div>
        </div>
    `).join('');
}

function displayProfile(user) {
    const profileDetails = document.getElementById('profileDetails');
    
    profileDetails.innerHTML = `
        <div class="profile-details">
            <div class="profile-field">
                <label>Name:</label>
                <span>${user.firstName} ${user.lastName}</span>
            </div>
            <div class="profile-field">
                <label>Email:</label>
                <span>${user.email}</span>
            </div>
            <div class="profile-field">
                <label>Mobile:</label>
                <span>${user.mobile}</span>
            </div>
            <div class="profile-field">
                <label>Date of Birth:</label>
                <span>${formatDate(user.dateOfBirth)}</span>
            </div>
            <div class="profile-field">
                <label>Gender:</label>
                <span>${user.gender}</span>
            </div>
            <div class="profile-field">
                <label>Constituency:</label>
                <span>${user.address?.constituency || 'Not specified'}</span>
            </div>
            <div class="profile-field">
                <label>Verification Status:</label>
                <span class="${user.isVerified ? 'text-success' : 'text-danger'}">
                    ${user.isVerified ? 'Verified' : 'Not Verified'}
                </span>
            </div>
            <div class="profile-field">
                <label>Party Membership:</label>
                <span class="${user.partyMembership?.isActive ? 'text-success' : 'text-muted'}">
                    ${user.partyMembership?.isActive ? 
                        `Active (ID: ${user.partyMembership.membershipId})` : 
                        'Not a member'
                    }
                </span>
            </div>
        </div>
    `;
    
    // Populate edit form
    document.getElementById('editFirstName').value = user.firstName || '';
    document.getElementById('editLastName').value = user.lastName || '';
    document.getElementById('editEmail').value = user.email || '';
    document.getElementById('editMobile').value = user.mobile || '';
    document.getElementById('editConstituency').value = user.address?.constituency || '';
}

async function openVotingModal(electionId) {
    try {
        showLoading('Loading election details...');
        
        const response = await fetch('/api/vote/elections', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            currentElection = result.elections.find(e => e._id === electionId);
            
            if (currentElection) {
                displayVotingModal(currentElection);
                showModal('votingModal');
            }
        }
    } catch (error) {
        console.error('Open voting modal error:', error);
        showAlert('Failed to load election details', 'error');
    } finally {
        hideLoading();
    }
}

function displayVotingModal(election) {
    document.getElementById('electionTitle').textContent = election.title;
    document.getElementById('electionDescription').textContent = election.description || 'No description available';
    
    const candidatesList = document.getElementById('candidatesList');
    candidatesList.innerHTML = election.candidates.map(candidate => `
        <div class="candidate-card" onclick="selectCandidate('${candidate._id}')">
            <input type="radio" name="candidate" value="${candidate._id}" class="candidate-radio">
            <div class="candidate-info">
                <div class="candidate-name">${candidate.name}</div>
                <div class="candidate-party">${candidate.party}</div>
            </div>
            <div class="candidate-symbol">
                ${candidate.symbol || '🗳️'}
            </div>
        </div>
    `).join('');
    
    // Reset selection
    selectedCandidate = null;
    document.getElementById('castVoteBtn').disabled = true;
}

function selectCandidate(candidateId) {
    // Remove previous selection
    document.querySelectorAll('.candidate-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    // Select current candidate
    const selectedCard = event.currentTarget;
    selectedCard.classList.add('selected');
    selectedCard.querySelector('input[type="radio"]').checked = true;
    
    selectedCandidate = candidateId;
    document.getElementById('castVoteBtn').disabled = false;
}

async function handleVoteSubmission() {
    if (!selectedCandidate || !currentElection) {
        showAlert('Please select a candidate', 'error');
        return;
    }
    
    try {
        showLoading('Casting your vote...');
        
        const response = await fetch('/api/vote/cast', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                electionId: currentElection._id,
                candidateId: selectedCandidate
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            hideModal('votingModal');
            showAlert(`Vote cast successfully for ${result.candidate} (${result.party})!`, 'success');
            
            // Reload dashboard data
            setTimeout(() => {
                loadDashboardData();
            }, 2000);
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('Vote submission error:', error);
        showAlert('Failed to cast vote. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const updateData = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        mobile: formData.get('mobile'),
        address: {
            constituency: formData.get('constituency')
        }
    };
    
    try {
        showLoading('Updating profile...');
        
        const response = await fetch('/api/voter/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(updateData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            hideModal('profileModal');
            showAlert('Profile updated successfully!', 'success');
            
            // Update local data
            userData = result.user;
            localStorage.setItem('userData', JSON.stringify(userData));
            userWelcome.textContent = `Welcome, ${userData.firstName}!`;
            
            // Refresh profile display
            displayProfile(userData);
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('Profile update error:', error);
        showAlert('Failed to update profile', 'error');
    } finally {
        hideLoading();
    }
}

async function handleMembershipApplication() {
    try {
        showLoading('Applying for membership...');
        
        const response = await fetch('/api/voter/apply-membership', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showAlert(`Membership application successful! Your membership ID is: ${result.membershipId}`, 'success');
            loadMembershipStatus();
            loadProfile();
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('Membership application error:', error);
        showAlert('Failed to apply for membership', 'error');
    } finally {
        hideLoading();
    }
}

async function viewElectionResults(electionId) {
    try {
        showLoading('Loading results...');
        
        const response = await fetch(`/api/vote/results/${electionId}`);
        const result = await response.json();
        
        if (result.success) {
            displayResults(result.election);
        } else {
            showAlert(result.message, 'error');
        }
    } catch (error) {
        console.error('View results error:', error);
        showAlert('Failed to load results', 'error');
    } finally {
        hideLoading();
    }
}

function displayResults(election) {
    const resultsHtml = `
        <div class="results-modal">
            <h2>${election.title} - Results</h2>
            <p><strong>Total Votes:</strong> ${election.totalVotes}</p>
            <div class="results-list">
                ${election.results.map((result, index) => `
                    <div class="result-item ${index === 0 ? 'winner' : ''}">
                        <div class="candidate-info">
                            <h4>${result.candidateName}</h4>
                            <p>${result.party}</p>
                        </div>
                        <div class="vote-count">
                            <span class="votes">${result.votes} votes</span>
                            <span class="percentage">${result.percentage.toFixed(1)}%</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    // Create and show results modal
    const resultsModal = document.createElement('div');
    resultsModal.className = 'modal';
    resultsModal.style.display = 'block';
    resultsModal.innerHTML = `
        <div class="modal-content">
            <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            ${resultsHtml}
        </div>
    `;
    
    document.body.appendChild(resultsModal);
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
    const loadingOverlay = document.getElementById('loadingOverlay');
    loadingOverlay.style.display = 'flex';
    loadingOverlay.querySelector('p').textContent = message;
}

function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

function showAlert(message, type) {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    // Create new alert
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
    
    // Insert at the top of the page
    document.body.appendChild(alert);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (alert.parentNode) {
            alert.remove();
        }
    }, 5000);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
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
