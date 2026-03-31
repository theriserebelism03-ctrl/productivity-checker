# 🐛 Complete Debugging Guide - Extension Data Flow

## Issue Summary
The backend API is **working perfectly**. Now we need to verify the Chrome Extension is:
1. ✅ Loading correctly with new permissions
2. ✅ Tracking tab changes and recording time
3. ✅ Queuing data for sync
4. ✅ Sending data to the backend API
5. ✅ Handling responses properly

---

## Step 1: Reload the Extension in Chrome

⚠️ **CRITICAL**: You must reload the extension to pick up the manifest changes (new "alarms" permission) and the updated background.js logging.

### Method 1: Quick Reload
1. Go to **chrome://extensions/**
2. Find **"Productivity Tracker"**
3. Click the **Refresh icon** (curved arrow) on the extension card
4. Wait 2 seconds for it to reload

### Method 2: Full Reload (Recommended)
1. Go to **chrome://extensions/**
2. **Toggle OFF** the Productivity Tracker extension
3. Wait 1 second
4. **Toggle ON** the extension again
5. Confirm permissions when prompted
6. Wait for it to load (watch for "Installed" message)

✅ **Success indicator**: The extension icon should appear in Chrome's toolbar

---

## Step 2: Open the Service Worker Console

The background.js service worker logs are crucial for debugging. Here's how to view them:

### View Service Worker Logs:
1. Go to **chrome://extensions/**
2. Make sure **Developer mode** is ON (toggle top-right)
3. Find **Productivity Tracker** extension
4. Click **"Inspect views"** → **"service_worker"**
   - A DevTools console will open showing service worker logs
5. **Keep this console open** while testing

### What to Look For:
```
[Service Worker] 🎯 Productivity Tracker initialized
[Alarms] ⏰ Batch sync alarm created (30 seconds interval)
[Startup] 📂 Current tab: github.com
[Tab Change] 📍 New tab: youtube.com [UNPRODUCTIVE]
[Record] ✅ youtube.com - 5s (unproductive)
[Queue] 📦 Added to sync queue (1 items pending)
[KeepAlive] 💓 Service worker alive at XX:XX:XX (queue: 1 items)
[Sync] 🚀 Sending 1 records to http://localhost:3000/api/track
[Sync] 📤 Payload: {...}
[Sync] ✅ Successfully synced 1 records
```

---

## Step 3: Open the Extension Popup Console

The popup also sends requests to the background script:

### View Popup Logs:
1. Click the **Productivity Tracker icon** in Chrome toolbar
2. Right-click the popup window
3. Click **Inspect**
4. DevTools will open showing popup console
5. Watch for messages when popup loads

### What to Look For:
```
Fetching today's stats...
Stats: {...metrics...}
```

---

## Step 4: Monitor the Backend Logs

Watch the backend terminal for incoming requests:

### Backend Log Output Format:
```
===============================================
[trackUsage] 📨 POST /api/track received
[trackUsage] ✅ Processing 1 sessions
[trackUsage] Session 1/1:
  - Domain: youtube.com
  - URL: https://youtube.com/watch?v=...
  - Category: unproductive
  - Time: 120s
  - Date: 2026-03-31
[trackUsage] ✨ Creating new record for youtube.com
[trackUsage] ✅ Created new record
[trackUsage] 📊 Summary: 1/1 sessions saved successfully
===============================================
```

---

## Step 5: Test the Data Flow

### Manual Testing Steps:

1. **Start with Clean Slate**
   - Open new Chrome window/profile (optional but recommended)
   - Load the extension fresh

2. **Step-by-step Test**:
   ```
   1. Open DevTools console (Step 2 above)
   2. Navigate to: github.com (should log [Tab Change])
   3. Wait 5 seconds (should track time)
   4. Navigate to: youtube.com (should save previous, start new)
   5. Wait 5 seconds
   6. Navigate to: stackoverflow.com (should save YouTube session)
   7. Wait 15+ seconds (should trigger keep-alive sync or alarm)
   ```

3. **Expected Logs Sequence**:
   ```
   [Tab Change] 📍 New tab: github.com [PRODUCTIVE]
   [Tab Change] 💾 Saving previous session...
   [Record] ✅ github.com - 5s (productive)
   [Queue] 📦 Added to sync queue (1 items pending)
   
   [Tab Change] 📍 New tab: youtube.com [UNPRODUCTIVE]
   [Record] ✅ youtube.com - 5s (unproductive)
   [Queue] 📦 Added to sync queue (2 items pending)
   
   [KeepAlive] 💓 Service worker alive at 15:40:30 (queue: 2 items)
   [KeepAlive] 🔄 Forcing sync due to queued data
   [Sync] 🚀 Sending 2 records to http://localhost:3000/api/track
   [Sync] ✅ Successfully synced 2 records
   ```

---

## Step 6: Verify Data Was Stored

After Step 5, check if data was actually stored:

### Run the Test API Script:
```powershell
powershell -ExecutionPolicy Bypass -File d:\task4\TEST_API.ps1
```

Or manually test with curl in PowerShell:
```powershell
$today = (Get-Date).ToString("yyyy-MM-dd")
Invoke-WebRequest "http://localhost:3000/api/report?date=$today" | ConvertFrom-Json | ConvertTo-Json -Depth 10
```

### Expected Response:
```json
{
  "date": "2026-03-31",
  "sites": [
    {"domain": "github.com", "timeSpent": 5, "category": "productive", ...},
    {"domain": "youtube.com", "timeSpent": 5, "category": "unproductive", ...},
    {...}
  ],
  "metrics": {
    "score": 35,
    "totalTime": 10,
    "productiveTime": 5,
    "unproductiveTime": 5,
    "sitesTracked": 2
  }
}
```

---

## Common Issues & Solutions

### ❌ Issue: No logs in service worker console
**Cause**: Service worker crashed or extension not loaded
**Fix**:
- Go to chrome://extensions/
- Reload the extension
- Check manifest for syntax errors
- Verify "alarms" permission is present

### ❌ Issue: Logs show [Queue] but no [Sync]
**Cause**: Service worker terminated before sync runs
**Fix**:
- The keep-alive timer (every 15s) should force sync
- If not happening, check:
  ```
  [KeepAlive] 💓 Service worker alive message appears?
  ```
- If no keep-alive logs, service worker is not staying alive
- Try waiting 30+ seconds for the alarm to trigger

### ❌ Issue: [Sync] error "Failed to fetch"
**Cause**: Backend not running or wrong port
**Fix**:
- Verify backend is running: `npm start` in d:\task4\backend
- Check port 3000 is listening: `netstat -ano | findstr 3000`
- Verify API_BASE_URL in config.js is `http://localhost:3000/api`

### ❌ Issue: [Sync] shows error from server
**Cause**: Data format or validation error
**Fix**:
- Check backend logs for `[trackUsage] ❌` messages
- Verify timestamp format is ISO 8601
- Verify domain field is not empty
- Check for null/undefined fields

### ❌ Issue: Data shows in queue but not in DB
**Cause**: Sync succeeded but not saved
**Fix**:
- Check backend logs for `[trackUsage] ❌ Error saving session`
- Verify MongoDB is running
- Check database connection in logs

---

## Debug Checklist

Create a checklist as you test:

```
□ Extension reloaded successfully
□ "alarms" permission added to manifest.json
□ Service worker console shows initialization logs
□ Tab tracking logs appear when navigating
□ [Record] logs show when leaving tabs
□ [Queue] logs show data being queued
□ [KeepAlive] logs appear every 15 seconds
□ [Sync] logs show data being sent to backend
□ Backend logs show [trackUsage] receiving data
□ Database stores data (verify with /api/report)
□ /api/report shows metrics calculated correctly
```

---

## Next Steps

Once you have verified the complete flow:

1. **Extension popup should show real stats**
   - Click extension icon → see today's data

2. **Dashboard should show real analytics**
   - Click "View Dashboard" → see analytics

3. **Metrics should be accurate**
   - Productivity score calculated correctly
   - Time spent sums correctly
   - Categories aggregated properly

---

## Quick Debug PowerShell Snippet

Save this as `DEBUG.ps1`:

```powershell
Write-Host "🔍 Debugging Productivity Tracker..." -ForegroundColor Cyan
Write-Host ""

# 1. Check if backend is running
Write-Host "1. Backend Status:" -ForegroundColor Yellow
try {
    $health = Invoke-WebRequest http://localhost:3000/health -UseBasicParsing -TimeoutSec 2
    Write-Host "✅ Backend responding" -ForegroundColor Green
} catch {
    Write-Host "❌ Backend not responding on port 3000" -ForegroundColor Red
}

# 2. Check if MongoDB has data
Write-Host "2. Today's Data:" -ForegroundColor Yellow
$today = (Get-Date).ToString("yyyy-MM-dd")
$report = Invoke-WebRequest "http://localhost:3000/api/report?date=$today" -UseBasicParsing | ConvertFrom-Json
Write-Host "Records: $($report.sites.Count)" -ForegroundColor Cyan
Write-Host "Metrics: Score=$($report.metrics.score), Total=$($report.metrics.totalTime)s" -ForegroundColor Cyan

# 3. Instructions
Write-Host "3. Next Steps:" -ForegroundColor Yellow
Write-Host "  a. Open chrome://extensions/"
Write-Host "  b. Reload Productivity Tracker"
Write-Host "  c. Click 'Inspect' → service_worker"
Write-Host "  d. Open DevTools console"
Write-Host "  e. Navigate websites and watch logs"
Write-Host ""
```

---

## Still Having Issues?

1. **Check manifest.json** - Verify permissions array has "alarms"
2. **Check config.js** - Verify API_BASE_URL is correct
3. **Check background.js** - Verify setupPeriodicSync() is called
4. **Check backend logs** - Look for [trackUsage] messages
5. **Use TEST_API.ps1** - Verify API works (it does! ✅)

If you see the data flow working in console logs but not saved in DB, trace the exact error message from the backend logs.
