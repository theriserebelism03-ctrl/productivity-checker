/**
 * Tracking Controller
 * Business logic for processing tracking data
 */

const UsageData = require('../models/UsageData');

/**
 * Store tracking session data
 * POST /api/track
 */
async function trackUsage(req, res) {
  try {
    console.log('\n===============================================');
    console.log('[trackUsage] 📨 POST /api/track received');
    console.log('[trackUsage] Request headers:', req.headers);
    console.log('[trackUsage] Raw body:', JSON.stringify(req.body, null, 2));
    console.log('===============================================\n');

    const { sessions, timestamp } = req.body;

    if (!sessions || !Array.isArray(sessions) || sessions.length === 0) {
      console.error('[trackUsage] ❌ Invalid request - sessions array missing or empty');
      return res.status(400).json({
        error: 'Invalid request',
        message: 'sessions array is required and must not be empty'
      });
    }

    console.log(`[trackUsage] ✅ Processing ${sessions.length} sessions`);

    // Process each session
    const promises = sessions.map(async (session, index) => {
      const dateString = new Date(session.timestamp || timestamp).toISOString().split('T')[0];
      
      console.log(`[trackUsage] Session ${index + 1}/${sessions.length}:`);
      console.log(`  - Domain: ${session.domain}`);
      console.log(`  - URL: ${session.url}`);
      console.log(`  - Category: ${session.category}`);
      console.log(`  - Time: ${session.timeSpent}s`);
      console.log(`  - Date: ${dateString}`);
      
      // Validate required fields
      if (!session.url || !session.domain) {
        console.warn(`[trackUsage] ⚠️ Session ${index + 1} missing url or domain - skipping`);
        return null;
      }

      try {
        // Try to find and update existing entry for this domain on this date
        const existingData = await UsageData.findOne({
          domain: session.domain,
          dateString: dateString,
          userId: session.userId || 'anonymous'
        });

        if (existingData) {
          // Update existing entry
          console.log(`[trackUsage] 🔄 Updating existing record for ${session.domain}`);
          existingData.timeSpent += session.timeSpent || 0;
          existingData.sessions += 1;
          existingData.url = session.url; // Update with latest URL
          const saved = await existingData.save();
          console.log(`[trackUsage] ✅ Updated - Total time: ${saved.timeSpent}s, sessions: ${saved.sessions}`);
          return saved;
        } else {
          // Create new entry
          console.log(`[trackUsage] ✨ Creating new record for ${session.domain}`);
          const newData = new UsageData({
            url: session.url,
            domain: session.domain,
            category: session.category || 'neutral',
            timeSpent: session.timeSpent || 0,
            sessions: 1,
            dateString: dateString,
            userId: session.userId || 'anonymous',
            deviceId: session.deviceId || 'unknown'
          });
          const saved = await newData.save();
          console.log(`[trackUsage] ✅ Created new record`);
          return saved;
        }
      } catch (error) {
        console.error(`[trackUsage] ❌ Error saving session ${index + 1}:`, error.message);
        console.error('[trackUsage] Stack:', error.stack);
        return null;
      }
    });

    const results = await Promise.all(promises);
    const successCount = results.filter(r => r !== null).length;

    console.log(`[trackUsage] 📊 Summary: ${successCount}/${sessions.length} sessions saved successfully`);

    res.status(201).json({
      success: true,
      message: `Successfully tracked ${successCount} out of ${sessions.length} sessions`,
      dataStored: successCount,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[trackUsage] ❌ CRITICAL ERROR in trackUsage:', error.message);
    console.error('[trackUsage] Stack:', error.stack);
    res.status(500).json({
      error: 'Server error',
      message: error.message
    });
  }
}

/**
 * Get productivity report for a specific date
 * GET /api/report?date=YYYY-MM-DD
 * 
 * Returns comprehensive analytics with:
 * - Total time metrics and productivity score
 * - Category breakdown (productive/unproductive/neutral)
 * - Top 5 most visited sites
 * - Most visited site highlight
 * - Total unique sites tracked
 */
async function getReport(req, res) {
  try {
    const dateString = req.query.date || new Date().toISOString().split('T')[0];

    console.log('\n===============================================');
    console.log('[getReport] 📋 GET /api/report requested');
    console.log('[getReport] Date:', dateString);
    console.log('===============================================\n');

    // Validate date format (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      console.error('[getReport] ❌ Invalid date format:', dateString);
      return res.status(400).json({
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format',
        example: new Date().toISOString().split('T')[0]
      });
    }

    // Fetch all tracking data for the specified date from database
    console.log('[getReport] 🔍 Fetching data from database...');
    const sites = await UsageData.getDailySummary(dateString);
    console.log(`[getReport] ✅ Found ${sites.length} site records`);
    
    // Handle case with no data
    if (sites.length === 0) {
      console.log('[getReport] ℹ️ No tracking data found for this date');
      return res.json({
        date: dateString,
        metrics: {
          totalTime: 0,
          productiveTime: 0,
          unproductiveTime: 0,
          neutralTime: 0,
          score: 0
        },
        categoryBreakdown: {
          productive: 0,
          unproductive: 0,
          neutral: 0
        },
        topSites: [],
        mostVisitedSite: null,
        totalSitesTracked: 0,
        reportGenerated: new Date().toISOString()
      });
    }

    // ============================================
    // CALCULATE TIME METRICS USING REDUCE
    // ============================================
    console.log('[getReport] 📊 Calculating metrics...');
    
    const timeMetrics = sites.reduce(
      (acc, site) => {
        const timeSpent = site.timeSpent || 0;
        acc.totalTime += timeSpent;
        
        // Sum time by category
        if (site.category === 'productive') {
          acc.productiveTime += timeSpent;
        } else if (site.category === 'unproductive') {
          acc.unproductiveTime += timeSpent;
        } else {
          acc.neutralTime += timeSpent;
        }
        
        return acc;
      },
      {
        totalTime: 0,
        productiveTime: 0,
        unproductiveTime: 0,
        neutralTime: 0
      }
    );

    // ============================================
    // CALCULATE PRODUCTIVITY SCORE (0-100)
    // ============================================
    // Formula: (productiveTime / totalTime) * 100
    // Penalty: Reduce score by up to 30 points if unproductive time is high
    let productivityScore = 0;
    
    if (timeMetrics.totalTime > 0) {
      // Base score from productive time percentage
      const productivePercentage = (timeMetrics.productiveTime / timeMetrics.totalTime) * 100;
      productivityScore = productivePercentage;
      
      // Apply penalty for unproductive time (max 30 point deduction)
      if (timeMetrics.unproductiveTime > 0) {
        const unproductiveRatio = timeMetrics.unproductiveTime / timeMetrics.totalTime;
        const penalty = Math.min(30, unproductiveRatio * 50); // Max 30 point penalty
        productivityScore = Math.max(0, productivityScore - penalty);
      }
    }
    
    productivityScore = Math.round(productivityScore); // Round to nearest integer
    console.log(`[getReport] Score calculated: ${productivityScore}/100`);

    // ============================================
    // CALCULATE CATEGORY BREAKDOWN
    // ============================================
    console.log('[getReport] 📈 Calculating category breakdown...');
    const categoryBreakdown = {
      productive: timeMetrics.productiveTime,
      unproductive: timeMetrics.unproductiveTime,
      neutral: timeMetrics.neutralTime
    };
    console.log('[getReport] Categories:', categoryBreakdown);

    // ============================================
    // GET TOP 5 MOST VISITED SITES
    // ============================================
    console.log('[getReport] ⭐ Getting top 5 sites...');
    const topSites = sites
      .slice(0, 5) // Get top 5 (already sorted by timeSpent DESC)
      .map(site => ({
        domain: site.domain,
        time: site.timeSpent,
        category: site.category,
        sessions: site.sessions
      }));
    
    console.log(`[getReport] Found ${topSites.length} top sites`);

    // ============================================
    // GET MOST VISITED SITE
    // ============================================
    const mostVisitedSite = sites.length > 0 
      ? {
          domain: sites[0].domain,
          time: sites[0].timeSpent,
          category: sites[0].category
        }
      : null;
    
    if (mostVisitedSite) {
      console.log(`[getReport] Most visited: ${mostVisitedSite.domain} (${mostVisitedSite.time}s)`);
    }

    // ============================================
    // BUILD AND RETURN ANALYTICS RESPONSE
    // ============================================
    const reportData = {
      date: dateString,
      
      // Core time metrics
      metrics: {
        totalTime: timeMetrics.totalTime,
        productiveTime: timeMetrics.productiveTime,
        unproductiveTime: timeMetrics.unproductiveTime,
        neutralTime: timeMetrics.neutralTime,
        score: productivityScore // 0-100 productivity score
      },
      
      // Time breakdown by category
      categoryBreakdown: categoryBreakdown,
      
      // Top 5 most visited sites for dashboard visualization
      topSites: topSites,
      
      // Bonus metrics
      mostVisitedSite: mostVisitedSite,
      totalSitesTracked: sites.length,
      
      // Metadata
      reportGenerated: new Date().toISOString()
    };

    console.log('[getReport] ✅ Report generated successfully');
    console.log('[getReport] Report summary:', JSON.stringify({
      date: reportData.date,
      totalTime: reportData.metrics.totalTime,
      score: reportData.metrics.score,
      sitesCount: reportData.totalSitesTracked,
      topSitesCount: reportData.topSites.length
    }, null, 2));

    res.json(reportData);

  } catch (error) {
    console.error('[getReport] ❌ CRITICAL ERROR in getReport:', error.message);
    console.error('[getReport] Stack:', error.stack);
    res.status(500).json({
      error: 'Server error',
      message: error.message
    });
  }
}

/**
 * Get statistics (weekly summary)
 * GET /api/stats
 */
async function getStats(req, res) {
  try {
    const weeklyData = await UsageData.getWeeklySummary();

    // Calculate weekly totals
    let weeklyTotals = {
      totalTime: 0,
      productiveTime: 0,
      unproductiveTime: 0,
      neutralTime: 0,
      averageScore: 0
    };

    const dailyScores = [];

    weeklyData.forEach(day => {
      weeklyTotals.totalTime += day.totalTime;
      weeklyTotals.productiveTime += day.productiveTime;
      weeklyTotals.unproductiveTime += day.unproductiveTime;
      weeklyTotals.neutralTime += day.neutralTime;

      // Calculate daily score
      const totalTime = day.totalTime;
      let score = totalTime > 0 ? (day.productiveTime / totalTime) * 100 : 0;
      if (day.unproductiveTime > 0) {
        const penalty = Math.min(30, (day.unproductiveTime / totalTime) * 50);
        score = Math.max(0, score - penalty);
      }
      dailyScores.push(Math.round(score));
    });

    weeklyTotals.averageScore = dailyScores.length > 0 
      ? Math.round(dailyScores.reduce((a, b) => a + b, 0) / dailyScores.length)
      : 0;

    res.json({
      period: 'last_7_days',
      weeklyData: weeklyData,
      weeklyTotals: weeklyTotals,
      dailyScores: dailyScores,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in getStats:', error);
    res.status(500).json({
      error: 'Server error',
      message: error.message
    });
  }
}

/**
 * Delete data for a specific date
 * DELETE /api/data/:date
 */
async function deleteData(req, res) {
  try {
    const dateString = req.params.date;

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return res.status(400).json({
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }

    const result = await UsageData.deleteMany({ dateString });

    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} documents for date ${dateString}`,
      deletedCount: result.deletedCount,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in deleteData:', error);
    res.status(500).json({
      error: 'Server error',
      message: error.message
    });
  }
}

/**
 * Get health status
 * GET /api/health
 */
async function getHealth(req, res) {
  try {
    const dbConnected = require('mongoose').connection.readyState === 1;
    const dataCount = await UsageData.countDocuments();

    res.json({
      status: 'healthy',
      database: dbConnected ? 'connected' : 'disconnected',
      dataPoints: dataCount,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
}

module.exports = {
  trackUsage,
  getReport,
  getStats,
  deleteData,
  getHealth
};
