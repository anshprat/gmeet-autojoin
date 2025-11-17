// DOM elements
const enableToggle = document.getElementById('enableToggle');
const countdownInput = document.getElementById('countdownInput');
const meetingIdInput = document.getElementById('meetingIdInput');
const addButton = document.getElementById('addButton');
const meetingList = document.getElementById('meetingList');
const clearAllButton = document.getElementById('clearAllButton');
const status = document.getElementById('status');

// Load saved settings
async function loadSettings() {
  const result = await chrome.storage.sync.get(['enabled', 'meetingIds', 'countdownSeconds']);
  enableToggle.checked = result.enabled !== false; // Default to true
  countdownInput.value = result.countdownSeconds !== undefined ? result.countdownSeconds : 10; // Default to 10 seconds
  updateStatus();
  displayMeetingIds(result.meetingIds || []);
}

// Save countdown timer setting
async function saveCountdownTimer(seconds) {
  const countdown = Math.max(0, Math.min(60, parseInt(seconds) || 10)); // Clamp between 0-60
  await chrome.storage.sync.set({ countdownSeconds: countdown });
  countdownInput.value = countdown;
  showMessage('Countdown timer saved', 'success');
}

// Save enabled state
async function saveEnabledState(enabled) {
  await chrome.storage.sync.set({ enabled });
  updateStatus();
}

// Add meeting ID
async function addMeetingId() {
  const meetingId = meetingIdInput.value.trim();
  
  if (!meetingId) {
    showMessage('Please enter a meeting ID', 'error');
    return;
  }

  // Validate meeting ID format (optional: xxx-xxxx-xxx or just alphanumeric)
  const normalizedId = meetingId.toLowerCase().replace(/\s+/g, '-');
  
  const result = await chrome.storage.sync.get(['meetingIds']);
  const meetingIds = result.meetingIds || [];
  
  if (meetingIds.includes(normalizedId)) {
    showMessage('Meeting ID already exists', 'error');
    return;
  }
  
  meetingIds.push(normalizedId);
  await chrome.storage.sync.set({ meetingIds });
  
  meetingIdInput.value = '';
  displayMeetingIds(meetingIds);
  showMessage('Meeting ID added', 'success');
}

// Remove meeting ID
async function removeMeetingId(meetingId) {
  const result = await chrome.storage.sync.get(['meetingIds']);
  const meetingIds = result.meetingIds || [];
  const filteredIds = meetingIds.filter(id => id !== meetingId);
  
  await chrome.storage.sync.set({ meetingIds: filteredIds });
  displayMeetingIds(filteredIds);
  showMessage('Meeting ID removed', 'success');
}

// Clear all meeting IDs
async function clearAllMeetingIds() {
  if (confirm('Are you sure you want to clear all meeting IDs?')) {
    await chrome.storage.sync.set({ meetingIds: [] });
    displayMeetingIds([]);
    showMessage('All meeting IDs cleared', 'success');
  }
}

// Display meeting IDs
function displayMeetingIds(meetingIds) {
  meetingList.innerHTML = '';
  
  if (meetingIds.length === 0) {
    meetingList.innerHTML = '<p class="empty-message">No meeting IDs added yet</p>';
    clearAllButton.style.display = 'none';
    return;
  }
  
  clearAllButton.style.display = 'block';
  
  meetingIds.forEach(meetingId => {
    const item = document.createElement('div');
    item.className = 'meeting-item';
    
    const idSpan = document.createElement('span');
    idSpan.className = 'meeting-id';
    idSpan.textContent = meetingId;
    
    const removeButton = document.createElement('button');
    removeButton.className = 'btn btn-remove';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => removeMeetingId(meetingId));
    
    item.appendChild(idSpan);
    item.appendChild(removeButton);
    meetingList.appendChild(item);
  });
}

// Update status message
function updateStatus() {
  if (enableToggle.checked) {
    status.textContent = 'Auto-join is enabled';
    status.className = 'status status-enabled';
  } else {
    status.textContent = 'Auto-join is disabled';
    status.className = 'status status-disabled';
  }
}

// Show temporary message
function showMessage(message, type) {
  const messageEl = document.createElement('div');
  messageEl.className = `message message-${type}`;
  messageEl.textContent = message;
  document.body.appendChild(messageEl);
  
  setTimeout(() => {
    messageEl.remove();
  }, 2000);
}

// Event listeners
enableToggle.addEventListener('change', (e) => {
  saveEnabledState(e.target.checked);
});

addButton.addEventListener('click', addMeetingId);

meetingIdInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addMeetingId();
  }
});

clearAllButton.addEventListener('click', clearAllMeetingIds);

countdownInput.addEventListener('change', (e) => {
  saveCountdownTimer(e.target.value);
});

countdownInput.addEventListener('blur', (e) => {
  saveCountdownTimer(e.target.value);
});

// Initialize
loadSettings();

