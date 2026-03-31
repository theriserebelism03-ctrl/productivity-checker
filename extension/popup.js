// Popup Script - Display today's usage statistics

// Format seconds to readable time
function formatTime(seconds) {
  if (!seconds || seconds < 0) return '0m';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

// Get category color
function getCategoryColor(category) {
  switch (category) {
    case CONFIG.CATEGORIES.PRODUCTIVE:
      return '#10b981'; // Green
    case CONFIG.CATEGORIES.UNPRODUCTIVE:
      return '#ef4444'; // Red
    case CONFIG.CATEGORIES.NEUTRAL:
      return '#6b7280'; // Gray
    default:
      return '#9ca3af';
  }
}

// Get category emoji
function getCategoryEmoji(category) {
  switch (category) {
    case CONFIG.CATEGORIES.PRODUCTIVE:
      return '✅';
    case CONFIG.CATEGORIES.UNPRODUCTIVE:
      return '❌';
    case CONFIG.CATEGORIES.NEUTRAL:
      return '⚪';
    default:
      return '•';
  }
}

// Update display with statistics
async function updateStats() {
  try {
    // Get stats from background script
    const response = await chrome.runtime.sendMessage({ action: 'getStats' });
    
    if (!response) {
      console.error('No response from background script');
      return;
    }

    const { sites, metrics } = response;

    // Update score
    document.getElementById('productivity-score').textContent = metrics.score;
    
    // Update metrics
    document.getElementById('productive-time').textContent = formatTime(metrics.productiveTime);
    document.getElementById('unproductive-time').textContent = formatTime(metrics.unproductiveTime);
    document.getElementById('total-time').textContent = formatTime(metrics.totalTime);

    // Update most visited
    const mostVisited = await chrome.runtime.sendMessage({ action: 'getMostVisited' });
    if (mostVisited.site) {
      document.getElementById('most-visited-site').textContent = mostVisited.site;
      document.getElementById('most-visited-time').textContent = formatTime(mostVisited.timeSpent);
    }

    // Check for alerts
    const alert = await chrome.runtime.sendMessage({ action: 'getAlert' });
    if (alert.alert) {
      document.getElementById('alert-section').classList.remove('hidden');
      document.getElementById('alert-message').textContent = alert.message;
    }

    // Populate sites list
    const sitesList = document.getElementById('sites-list');
    sitesList.innerHTML = '';

    // Sort sites by time spent
    const sortedSites = sites.sort((a, b) => b.timeSpent - a.timeSpent);

    if (sortedSites.length === 0) {
      sitesList.innerHTML = '<div class="loading">No activity yet</div>';
      return;
    }

    // Show top 10 sites
    const topSites = sortedSites.slice(0, 10);
    
    topSites.forEach((site) => {
      const siteItem = document.createElement('div');
      siteItem.className = 'site-item';
      
      const categoryColor = getCategoryColor(site.category);
      const categoryEmoji = getCategoryEmoji(site.category);
      
      const percentage = Math.round((site.timeSpent / metrics.totalTime) * 100) || 0;
      
      siteItem.innerHTML = `
        <div class="site-header">
          <span class="site-category" style="color: ${categoryColor}">${categoryEmoji}</span>
          <span class="site-name-list">${site.domain}</span>
          <span class="site-percentage">${percentage}%</span>
        </div>
        <div class="time-bar">
          <div class="time-progress" style="width: ${percentage}%; background-color: ${categoryColor}"></div>
        </div>
        <div class="site-time-detail">${formatTime(site.timeSpent)}</div>
      `;
      
      sitesList.appendChild(siteItem);
    });

  } catch (error) {
    console.error('Error updating stats:', error);
  }
}

// Update date display
function updateDateDisplay() {
  const today = new Date();
  const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
  document.getElementById('date-display').textContent = today.toLocaleDateString('en-US', options);
}

// Reset today's data
async function resetTodayData() {
  if (!confirm('Are you sure you want to reset today\'s tracking data? This cannot be undone.')) {
    return;
  }

  try {
    const today = new Date().toISOString().split('T')[0];
    const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
    const sessions = stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS] || {};
    
    // Remove today's data
    delete sessions[today];
    
    await chrome.storage.local.set({
      [CONFIG.STORAGE_KEYS.TODAY_SESSIONS]: sessions
    });

    console.log('Today\'s data reset');
    updateStats();
  } catch (error) {
    console.error('Error resetting data:', error);
  }
}

// Open dashboard in new tab
function openDashboard() {
  chrome.tabs.create({
    url: chrome.runtime.getURL('dashboard.html')
  });
}

// Set up event listeners
document.addEventListener('DOMContentLoaded', () => {
  updateDateDisplay();
  updateStats();

  // Refresh stats every 5 seconds
  setInterval(updateStats, 5000);

  // Button listeners
  document.getElementById('dashboard-btn').addEventListener('click', openDashboard);
  document.getElementById('reset-btn').addEventListener('click', resetTodayData);
});
