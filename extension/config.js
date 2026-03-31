// Configuration for Productivity Tracker

const CONFIG = {
  // API endpoint for backend server
  API_BASE_URL: 'http://localhost:3000/api',
  
  // Website classifications
  CATEGORIES: {
    PRODUCTIVE: 'productive',
    UNPRODUCTIVE: 'unproductive',
    NEUTRAL: 'neutral'
  },
  
  // Productive websites
  PRODUCTIVE_DOMAINS: [
    'github.com',
    'stackoverflow.com',
    'leetcode.com',
    'hackerrank.com',
    'coursera.org',
    'udemy.com',
    'developer.mozilla.org',
    'docs.microsoft.com',
    'python.org',
    'nodejs.org',
    'webpack.js.org',
    'react.dev',
    'angular.io',
    'vuejs.org',
    'firebase.google.com',
    'aws.amazon.com',
    'google.com/search', // Search engines with query intent
    'duckduckgo.com',
    'notion.so',
    'trello.com',
    'jira.atlassian.com',
    'gitlab.com',
    'bitbucket.org',
    'npm.js.org',
    'pypi.org',
    'maven.apache.org'
  ],
  
  // Unproductive websites
  UNPRODUCTIVE_DOMAINS: [
    'facebook.com',
    'instagram.com',
    'tiktok.com',
    'twitter.com',
    'x.com',
    'reddit.com',
    'youtube.com',
    'twitch.tv',
    'netflix.com',
    'whatsapp.com',
    'telegram.org',
    'discord.com',
    'pinterest.com',
    'snapchat.com',
    '9gag.com',
    'imgur.com',
    'pornhub.com',
    'tumblr.com',
    '4chan.org'
  ],
  
  // Tracking settings
  TRACKING: {
    // Time interval to update tracking (in ms)
    UPDATE_INTERVAL: 1000,
    
    // Batch update interval - send data to server (in ms)
    BATCH_UPDATE_INTERVAL: 30000,
    
    // Minimum time to track a site (in seconds)
    MIN_DURATION: 3,
    
    // Productivity alert threshold (in hours per day)
    ALERT_THRESHOLD_UNPRODUCTIVE: 4
  },
  
  // Storage keys
  STORAGE_KEYS: {
    TODAY_SESSIONS: 'todaySessions',
    CURRENT_SESSION: 'currentSession',
    SETTINGS: 'settings',
    HISTORY: 'history'
  }
};

// Utility function to get domain from URL
function extractDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname || '';
  } catch (e) {
    return '';
  }
}

// Utility function to classify website
function classifyWebsite(url) {
  const domain = extractDomain(url);
  
  // Check productive domains
  for (let prod of CONFIG.PRODUCTIVE_DOMAINS) {
    if (domain.includes(prod)) {
      return CONFIG.CATEGORIES.PRODUCTIVE;
    }
  }
  
  // Check unproductive domains
  for (let unprod of CONFIG.UNPRODUCTIVE_DOMAINS) {
    if (domain.includes(unprod)) {
      return CONFIG.CATEGORIES.UNPRODUCTIVE;
    }
  }
  
  // Default to neutral
  return CONFIG.CATEGORIES.NEUTRAL;
}

// Utility function to get a clean domain name for display
function getDisplayName(url) {
  const domain = extractDomain(url);
  return domain.replace('www.', '');
}
