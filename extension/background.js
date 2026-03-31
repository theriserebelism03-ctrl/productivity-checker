// Background Service Worker - Core Tracking Logic
// Manifest V3 compliant

let currentTabId = null;
let currentTabUrl = null;
let sessionStartTime = null;
let trackingData = {}; // In-memory storage for current session
let batchQueue = []; // Queue for batch sending to backend
let lastSyncTime = Date.now();

console.log('[Service Worker] 🎯 Productivity Tracker initialized at', new Date().toLocaleTimeString());

// Initialize tracking on extension load
chrome.runtime.onInstalled.addListener(() => {
  console.log('[Service Worker] ✅ Productivity Tracker installed');
  initializeStorage();
  setupPeriodicSync();
});

// Setup periodic sync with alarm
function setupPeriodicSync() {
  try {
    chrome.alarms.create('batchSync', { periodInMinutes: 0.5 }); // 30 seconds
    console.log('[Alarms] ⏰ Batch sync alarm created (30 seconds interval)');
  } catch (e) {
    console.error('[Alarms] ❌ Failed to create alarm:', e);
  }
}

// Initialize storage with default values
async function initializeStorage() {
  const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
  if (!stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS]) {
    await chrome.storage.local.set({
      [CONFIG.STORAGE_KEYS.TODAY_SESSIONS]: {}
    });
  }
}

// Track active tab
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  handleTabChange(tab);
});

// Track tab URL changes
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    handleTabChange(tab);
  }
});

// Track tab closure
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === currentTabId) {
    recordSessionData();
    currentTabId = null;
    currentTabUrl = null;
    sessionStartTime = null;
  }
});

/**
 * Handle tab change - save current session and start new one
 * @param {Object} tab - Tab object from chrome.tabs API
 */
async function handleTabChange(tab) {
  // Ignore chrome:// and other system URLs
  if (!tab.url || tab.url.startsWith('chrome://')) {
    console.log('[Tab Change] ⏭️ Ignoring system URL:', tab.url?.substring(0, 20));
    return;
  }

  // Save previous session data
  if (currentTabId !== null && currentTabUrl !== null) {
    console.log('[Tab Change] 💾 Saving previous session before switching...');
    await recordSessionData();
  }

  // Start new session
  currentTabId = tab.id;
  currentTabUrl = tab.url;
  sessionStartTime = Date.now();
  
  const domain = getDisplayName(currentTabUrl);
  const category = classifyWebsite(currentTabUrl);
  console.log(`[Tab Change] 📍 New tab: ${domain} [${category.toUpperCase()}]`);
}

/**
 * Record session data for current tab
 */
async function recordSessionData() {
  if (!currentTabUrl || !sessionStartTime) {
    console.log('[Record] ⚠️ Invalid state - missing URL or start time');
    return;
  }

  const timeSpent = Math.round((Date.now() - sessionStartTime) / 1000);
  
  // Only record if minimum duration threshold is met
  if (timeSpent < CONFIG.TRACKING.MIN_DURATION) {
    console.log(`[Record] ⏱️ Skipping - only ${timeSpent}s (min: ${CONFIG.TRACKING.MIN_DURATION}s)`);
    return;
  }

  const category = classifyWebsite(currentTabUrl);
  const domain = getDisplayName(currentTabUrl);
  
  // Add to tracking data
  if (!trackingData[domain]) {
    trackingData[domain] = {
      url: currentTabUrl,
      domain: domain,
      category: category,
      timeSpent: 0,
      sessions: 0
    };
  }
  
  trackingData[domain].timeSpent += timeSpent;
  trackingData[domain].sessions += 1;
  
  console.log(`[Record] ✅ ${domain} - ${timeSpent}s (${category})`);
  
  // Add to batch queue for backend sync
  const sessionData = {
    url: currentTabUrl,
    domain: domain,
    category: category,
    timeSpent: timeSpent,
    timestamp: new Date().toISOString()
  };
  batchQueue.push(sessionData);
  console.log(`[Queue] 📦 Added to sync queue (${batchQueue.length} items pending)`);

  // Update local storage
  await updateLocalStorage();
}

/**
 * Update local storage with current tracking data
 */
async function updateLocalStorage() {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
  const sessions = stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS] || {};
  
  if (!sessions[today]) {
    sessions[today] = {};
  }
  
  // Merge tracking data
  for (let domain in trackingData) {
    if (!sessions[today][domain]) {
      sessions[today][domain] = trackingData[domain];
    } else {
      sessions[today][domain].timeSpent += trackingData[domain].timeSpent;
      sessions[today][domain].sessions += trackingData[domain].sessions;
    }
  }
  
  await chrome.storage.local.set({
    [CONFIG.STORAGE_KEYS.TODAY_SESSIONS]: sessions
  });
}

/**
 * Send batch data to backend API
 */
async function syncBatchToBackend() {
  if (batchQueue.length === 0) {
    console.log('[Sync] ℹ️ No data to sync');
    return;
  }

  try {
    // Create a copy and clear the queue
    const dataToSend = [...batchQueue];
    batchQueue = [];

    const url = `${CONFIG.API_BASE_URL}/track`;
    const payload = {
      sessions: dataToSend,
      timestamp: new Date().toISOString()
    };

    console.log(`[Sync] 🚀 Sending ${dataToSend.length} records to ${url}`);
    console.log('[Sync] 📤 Payload:', JSON.stringify(payload, null, 2));

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const responseData = await response.json();
    console.log(`[Sync] 📥 Response (${response.status}):`, responseData);

    if (response.ok) {
      console.log(`[Sync] ✅ Successfully synced ${dataToSend.length} records`);
      lastSyncTime = Date.now();
    } else {
      console.error(`[Sync] ❌ Server error (${response.status}):`, responseData.error);
      // Re-add to queue if failed
      batchQueue.push(...dataToSend);
      console.log(`[Sync] 🔄 Re-queued ${dataToSend.length} records for retry`);
    }
  } catch (error) {
    console.error('[Sync] ❌ Network error:', error.message);
    console.error('[Sync] Stack:', error.stack);
    // Keep data in queue for retry
    batchQueue.push(...dataToSend);
    console.log(`[Sync] 🔄 Re-queued data for retry on next sync`);
  }
}

/**
 * Calculate productivity score
 * @returns {Object} Productivity metrics
 */
async function calculateProductivityScore() {
  const today = new Date().toISOString().split('T')[0];
  const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
  const sessions = stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS]?.[today] || {};
  
  let totalTime = 0;
  let productiveTime = 0;
  let unproductiveTime = 0;
  let neutralTime = 0;

  for (let domain in sessions) {
    const session = sessions[domain];
    totalTime += session.timeSpent;
    
    if (session.category === CONFIG.CATEGORIES.PRODUCTIVE) {
      productiveTime += session.timeSpent;
    } else if (session.category === CONFIG.CATEGORIES.UNPRODUCTIVE) {
      unproductiveTime += session.timeSpent;
    } else {
      neutralTime += session.timeSpent;
    }
  }

  // Calculate productivity percentage
  const productivityPercentage = totalTime > 0 
    ? (productiveTime / totalTime) * 100 
    : 0;

  // Generate score (0-100)
  let score = productivityPercentage;
  if (unproductiveTime > 0) {
    const penalty = Math.min(30, (unproductiveTime / totalTime) * 50);
    score = Math.max(0, score - penalty);
  }

  return {
    score: Math.round(score),
    totalTime: totalTime,
    productiveTime: productiveTime,
    unproductiveTime: unproductiveTime,
    neutralTime: neutralTime,
    productivityPercentage: Math.round(productivityPercentage)
  };
}

/**
 * Get most visited site today
 */
async function getMostVisitedSite() {
  const today = new Date().toISOString().split('T')[0];
  const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
  const sessions = stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS]?.[today] || {};
  
  let mostVisited = null;
  let maxTime = 0;

  for (let domain in sessions) {
    const session = sessions[domain];
    if (session.timeSpent > maxTime) {
      maxTime = session.timeSpent;
      mostVisited = domain;
    }
  }

  return { site: mostVisited, timeSpent: maxTime };
}

/**
 * Check if user is spending too much time on unproductive sites
 */
async function checkUnproductiveAlert() {
  const metrics = await calculateProductivityScore();
  const hoursUnproductive = metrics.unproductiveTime / 3600;
  
  if (hoursUnproductive > CONFIG.TRACKING.ALERT_THRESHOLD_UNPRODUCTIVE) {
    return {
      alert: true,
      message: `You've spent ${Math.round(hoursUnproductive)} hours on unproductive sites today!`,
      hoursUnproductive: hoursUnproductive
    };
  }
  
  return { alert: false };
}

// Message handlers for communication with popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getStats') {
    handleGetStats().then(sendResponse);
    return true; // Will respond asynchronously
  } else if (request.action === 'getMostVisited') {
    getMostVisitedSite().then(sendResponse);
    return true;
  } else if (request.action === 'getAlert') {
    checkUnproductiveAlert().then(sendResponse);
    return true;
  } else if (request.action === 'getDetailedStats') {
    handleGetDetailedStats().then(sendResponse);
    return true;
  }
});

/**
 * Get comprehensive statistics
 */
async function handleGetStats() {
  const today = new Date().toISOString().split('T')[0];
  const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
  const sessions = stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS]?.[today] || {};
  
  const stats = [];
  for (let domain in sessions) {
    stats.push({
      domain: domain,
      ...sessions[domain]
    });
  }
  
  const metrics = await calculateProductivityScore();
  
  return {
    sites: stats,
    metrics: metrics
  };
}

/**
 * Get detailed stats for dashboard
 */
async function handleGetDetailedStats() {
  const stored = await chrome.storage.local.get(CONFIG.STORAGE_KEYS.TODAY_SESSIONS);
  const allSessions = stored[CONFIG.STORAGE_KEYS.TODAY_SESSIONS] || {};
  
  return allSessions;
}

// Handle periodic alarms for batch syncing
chrome.alarms.onAlarm.addListener((alarm) => {
  console.log(`[Alarm] ⏰ Alarm triggered: "${alarm.name}" at ${new Date().toLocaleTimeString()}`);
  
  if (alarm.name === 'batchSync') {
    console.log('[Alarm] 🔄 Starting batch sync...');
    syncBatchToBackend();
  }
});

// Keep-alive timer to prevent service worker from being unloaded
setInterval(() => {
  const now = new Date().toLocaleTimeString();
  const queueSize = batchQueue.length;
  console.log(`[KeepAlive] 💓 Service worker alive at ${now} (queue: ${queueSize} items)`);
  
  // Force a sync if there's data waiting and hasn't been synced recently
  if (batchQueue.length > 0) {
    const timeSinceLastSync = Date.now() - lastSyncTime;
    if (timeSinceLastSync > 10000) { // Sync if more than 10 seconds since last sync
      console.log('[KeepAlive] 🔄 Forcing sync due to queued data');
      syncBatchToBackend();
    }
  }
}, 15000); // Check every 15 seconds

// Startup - get current active tab and initialize
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs && tabs.length > 0) {
    console.log('[Startup] 📂 Current tab:', getDisplayName(tabs[0].url));
    handleTabChange(tabs[0]);
  } else {
    console.log('[Startup] ℹ️ No active tab found on startup');
  }
  console.log('[Startup] ✅ Service worker initialization complete');
});
