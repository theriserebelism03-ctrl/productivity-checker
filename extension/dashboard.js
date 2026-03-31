// Dashboard Script - Modern Analytics UI with Chart.js
// Displays productivity analytics with interactive charts

// ==================== GLOBALS ====================
let pieChart = null;
let barChart = null;
let timelineChart = null;

// ==================== FORMAT UTILITIES ====================

/**
 * Format seconds into readable time format
 * @param {number} seconds - Total seconds
 * @returns {string} Formatted time (e.g., "2h 30m")
 */
function formatTime(seconds) {
  if (!seconds || seconds < 0) return '0m';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
}

/**
 * Format seconds into decimal hours
 * @param {number} seconds
 * @returns {string} Formatted hours (e.g., "2.5 hrs")
 */
function formatHours(seconds) {
  if (!seconds || seconds < 0) return '0 hrs';
  const hours = (seconds / 3600).toFixed(1);
  return `${hours} hrs`;
}

/**
 * Get color based on category
 * @param {string} category
 * @returns {string} Hex color code
 */
function getCategoryColor(category) {
  switch (category) {
    case 'productive':
      return '#10b981'; // Green
    case 'unproductive':
      return '#ef4444'; // Red
    case 'neutral':
      return '#f59e0b'; // Amber
    default:
      return '#6b7280'; // Gray
  }
}

/**
 * Get category emoji
 * @param {string} category
 * @returns {string} Emoji representation
 */
function getCategoryEmoji(category) {
  switch (category) {
    case 'productive':
      return '✅';
    case 'unproductive':
      return '❌';
    case 'neutral':
      return '⚪';
    default:
      return '•';
  }
}

/**
 * Get score rating/status
 * @param {number} score
 * @returns {object} {text, color, emoji}
 */
function getScoreRating(score) {
  if (score >= 80) {
    return { text: 'Excellent', color: '#10b981', emoji: '🌟' };
  }
  if (score >= 60) {
    return { text: 'Good', color: '#3b82f6', emoji: '👍' };
  }
  if (score >= 40) {
    return { text: 'Average', color: '#f59e0b', emoji: '📈' };
  }
  return { text: 'Needs Improvement', color: '#ef4444', emoji: '⚠️' };
}

// ==================== CHART CREATION ====================

/**
 * Create pie chart for category breakdown
 * @param {object} ctx - Canvas context
 * @param {object} categoryBreakdown - {productive, unproductive, neutral}
 */
function createPieChart(ctx, categoryBreakdown) {
  // Destroy existing chart if it exists
  if (pieChart) {
    pieChart.destroy();
  }

  const categories = ['productive', 'unproductive', 'neutral'];
  const data = categories.map(cat => categoryBreakdown[cat] || 0);
  const labels = categories.map(cat => `${getCategoryEmoji(cat)} ${cat.charAt(0).toUpperCase() + cat.slice(1)}`);
  const colors = categories.map(cat => getCategoryColor(cat));

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverBorderWidth: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 13, weight: '500' },
            padding: 15,
            usePointStyle: true
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const time = formatTime(context.parsed);
              const percentage = ((context.parsed / (data.reduce((a, b) => a + b, 1))) * 100).toFixed(1);
              return `${time} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

/**
 * Create bar chart for top sites
 * @param {object} ctx - Canvas context
 * @param {array} topSites - Array of {domain, time, category}
 */
function createBarChart(ctx, topSites) {
  // Destroy existing chart if it exists
  if (barChart) {
    barChart.destroy();
  }

  const labels = topSites.map(site => site.domain.replace('www.', ''));
  const times = topSites.map(site => Math.round(site.time / 60)); // Convert to minutes
  const colors = topSites.map(site => getCategoryColor(site.category || 'neutral'));

  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Time Spent (minutes)',
        data: times,
        backgroundColor: colors,
        borderColor: colors,
        borderWidth: 1,
        borderRadius: 8,
        hoverBackgroundColor: colors.map(c => c + 'DD')
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const minutes = context.parsed.x;
              const hours = (minutes / 60).toFixed(1);
              return `${minutes}m (${hours}h)`;
            },
            afterLabel: function(context) {
              const site = topSites[context.dataIndex];
              return `${getCategoryEmoji(site.category || 'neutral')} ${site.category}`;
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          }
        },
        y: {
          grid: {
            display: false
          }
        }
      }
    }
  });
}

// ==================== DATA FETCHING ====================

/**
 * Fetch analytics data from backend API
 * @returns {Promise<object>} Analytics data
 */
async function fetchAnalyticsData() {
  try {
    console.log('[Dashboard] 📡 Fetching analytics data from backend...');
    
    const response = await fetch('http://localhost:3000/api/report', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('[Dashboard] ✅ Analytics data received:', data);
    return data;

  } catch (error) {
    console.error('[Dashboard] ❌ Failed to fetch analytics:', error);
    return null;
  }
}

/**
 * Fetch stored sessions from chrome storage for timeline
 * @returns {Promise<array>} Array of sessions
 */
async function fetchStoredSessions() {
  try {
    const result = await chrome.storage.local.get('todaySessions');
    const sessions = result.todaySessions || {};
    
    // Convert to array and sort by time
    const sessionsArray = Object.values(sessions).flat();
    return sessionsArray.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  } catch (error) {
    console.error('[Dashboard] ❌ Failed to fetch stored sessions:', error);
    return [];
  }
}

// ==================== UI UPDATES ====================

/**
 * Update summary cards with metrics
 * @param {object} data - Analytics data from API
 */
function updateSummaryCards(data) {
  if (!data || !data.metrics) {
    console.warn('[Dashboard] ⚠️ No metrics data available');
    return;
  }

  const { metrics, categoryBreakdown, topSites, mostVisitedSite, totalSitesTracked } = data;

  // Update Productivity Score
  const scoreElement = document.getElementById('dashboard-score');
  const scoreRating = getScoreRating(metrics.score);
  if (scoreElement) {
    scoreElement.textContent = `${Math.round(metrics.score)}/100`;
    scoreElement.style.color = scoreRating.color;
    scoreElement.title = `${scoreRating.emoji} ${scoreRating.text}`;
  }

  // Update Total Time
  const totalTimeElement = document.getElementById('dashboard-total-time');
  if (totalTimeElement) {
    totalTimeElement.textContent = formatHours(metrics.totalTime);
  }

  // Update Productive Time
  const productiveElement = document.getElementById('dashboard-productive');
  if (productiveElement) {
    productiveElement.textContent = formatTime(metrics.productiveTime);
    const percentage = metrics.totalTime > 0 
      ? Math.round((metrics.productiveTime / metrics.totalTime) * 100) 
      : 0;
    productiveElement.parentElement.querySelector('.card-subtitle').textContent = `${percentage}% of total`;
  }

  // Update Unproductive Time
  const unproductiveElement = document.getElementById('dashboard-unproductive');
  if (unproductiveElement) {
    unproductiveElement.textContent = formatTime(metrics.unproductiveTime);
    const percentage = metrics.totalTime > 0 
      ? Math.round((metrics.unproductiveTime / metrics.totalTime) * 100) 
      : 0;
    unproductiveElement.parentElement.querySelector('.card-subtitle').textContent = `${percentage}% of total`;
  }

  // Update Most Visited Site
  const mostVisitedElement = document.getElementById('most-visited-site');
  if (mostVisitedElement && mostVisitedSite) {
    mostVisitedElement.innerHTML = `
      <strong>${mostVisitedSite.domain}</strong><br>
      ${getCategoryEmoji(mostVisitedSite.category)} ${formatTime(mostVisitedSite.time)}
    `;
  }

  // Update Total Sites Tracked
  const totalSitesElement = document.getElementById('total-sites-tracked');
  if (totalSitesElement) {
    totalSitesElement.textContent = totalSitesTracked || 0;
  }

  // Update Neutral Time (if applicable)
  const neutralElement = document.getElementById('dashboard-neutral');
  if (neutralElement && metrics.neutralTime) {
    neutralElement.textContent = formatTime(metrics.neutralTime);
  }
}

/**
 * Update top sites table
 * @param {array} topSites
 */
function updateTopSitesTable(topSites) {
  const tbody = document.getElementById('top-sites-tbody');
  if (!tbody) {
    console.warn('[Dashboard] ⚠️ Top sites table not found');
    return;
  }

  tbody.innerHTML = '';

  if (!topSites || topSites.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px;">No data yet. Start browsing!</td></tr>';
    return;
  }

  topSites.forEach((site, index) => {
    const row = document.createElement('tr');
    const category = site.category || 'neutral';
    const emoji = getCategoryEmoji(category);
    const color = getCategoryColor(category);

    row.innerHTML = `
      <td><strong>#${index + 1}</strong></td>
      <td>${site.domain}</td>
      <td><span style="color: ${color}; font-weight: bold;">${emoji} ${formatTime(site.time)}</span></td>
      <td>${site.sessions || 1} session${site.sessions > 1 ? 's' : ''}</td>
    `;
    tbody.appendChild(row);
  });
}

/**
 * Update all UI elements
 * @param {object} data - Analytics data
 */
async function updateUI(data) {
  try {
    console.log('[Dashboard] 🔄 Updating UI with analytics data...');

    // Update summary cards
    updateSummaryCards(data);

    // Update top sites table
    if (data.topSites) {
      updateTopSitesTable(data.topSites);
    }

    // Update charts
    const pieCtx = document.getElementById('categoryChart')?.getContext('2d');
    if (pieCtx && data.categoryBreakdown) {
      createPieChart(pieCtx, data.categoryBreakdown);
    }

    const barCtx = document.getElementById('topSitesChart')?.getContext('2d');
    if (barCtx && data.topSites) {
      createBarChart(barCtx, data.topSites);
    }

    console.log('[Dashboard] ✅ UI updated successfully');
  } catch (error) {
    console.error('[Dashboard] ❌ Failed to update UI:', error);
  }
}

/**
 * Load and display analytics
 */
async function loadAnalytics() {
  try {
    console.log('[Dashboard] 🚀 Loading analytics...');

    // Show loading state
    const loadingElement = document.getElementById('loading-message');
    if (loadingElement) {
      loadingElement.style.display = 'block';
    }

    // Fetch data from API
    const data = await fetchAnalyticsData();

    if (!data) {
      throw new Error('No data returned from API');
    }

    // Hide loading state
    if (loadingElement) {
      loadingElement.style.display = 'none';
    }

    // Update UI with fetched data
    await updateUI(data);

    console.log('[Dashboard] ✅ Analytics loaded successfully');
  } catch (error) {
    console.error('[Dashboard] ❌ Error loading analytics:', error);

    // Show error message
    const errorElement = document.getElementById('error-message');
    if (errorElement) {
      errorElement.style.display = 'block';
      errorElement.textContent = '❌ Unable to load analytics. Make sure backend server is running on http://localhost:3000';
    }
  }
}

// ==================== EVENT LISTENERS ====================

/**
 * Close dashboard button
 */
document.getElementById('close-btn')?.addEventListener('click', () => {
  console.log('[Dashboard] 👋 Closing dashboard...');
  window.close();
});

/**
 * Refresh button
 */
document.getElementById('refresh-btn')?.addEventListener('click', () => {
  console.log('[Dashboard] 🔄 Refreshing analytics...');
  loadAnalytics();
});

// ==================== INITIALIZATION ====================

/**
 * Initialize dashboard on page load
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('[Dashboard] 🎯 Dashboard initialized');
  loadAnalytics();

  // Auto-refresh every 30 seconds
  setInterval(() => {
    console.log('[Dashboard] ⏰ Auto-refreshing analytics...');
    loadAnalytics();
  }, 30000);
});

// Also handle visibility changes to refresh when user returns to tab
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    console.log('[Dashboard] 👀 User returned to dashboard, refreshing...');
    loadAnalytics();
  }
});

console.log('[Dashboard] 📄 Dashboard script loaded');
