# 🔧 Troubleshooting Guide

## Extension Issues

### Issue: Extension Icon Not Showing in Toolbar

**Symptoms:**
- Can't find extension icon in Chrome toolbar
- Extension appears in `chrome://extensions` but icon missing

**Solution:**
```
1. Go to chrome://extensions/
2. Find "Productivity Tracker"
3. If not enabled, toggle it ON
4. Click "Details" button
5. Scroll to find the icon display
6. Or click puzzle icon → find Productivity Tracker → pin it
```

**Alternative:**
- Clear Chrome cache: Ctrl+Shift+Delete
- Restart Chrome browser
- Reload extension (click reload icon in devtools)

---

### Issue: Popup Shows "Loading..." Forever

**Symptoms:**
- Click extension icon
- Popup appears but just says "Loading sites..."
- Stays that way indefinitely

**Solutions:**

**Check 1 - Background Script:**
```
1. Press F12 (DevTools)
2. Go to "Application" tab
3. Look for errors in console
4. Check "background.js" in Sources tab
5. Look for red X marks (errors)
```

**Check 2 - Chrome Storage:**
```
1. Press F12
2. Go to "Application" tab
3. Expand "Local Storage"
4. Find Chrome extension URL
5. Look for "todaySessions" key
6. If empty, extension hasn't tracked yet
```

**Check 3 - Reload Extension:**
1. Go to `chrome://extensions/`
2. Click "Reload" button next to extension
3. Try popup again

**Check 4 - Clear Extension Data:**
```
1. Go to chrome://extensions/
2. Click "Details" → "Clear data"
3. Confirm deletion
4. Reload extension
```

---

### Issue: "Error" Message in Popup

**Symptoms:**
- Popup shows red error text
- Numbers don't display
- Dashboard button greyed out

**Solutions:**

**Check Backend Connection:**
```bash
# In terminal, test API health
curl http://localhost:3000/health

# Should return:
# {"status":"OK",...}
```

**If no response:**
- Backend is NOT running
- Go to backend terminal
- Check if process is still running
- Run: `npm start` again

**Check Browser Console Errors:**
```
1. Press F12
2. Click "Console" tab
3. Look for red errors
4. Check for "CORS" errors
5. Check for "fetch" errors
```

---

### Issue: Extension Not Tracking Websites

**Symptoms:**
- Visit websites
- Popup stays empty
- No time tracking
- "No activity yet" message

**Solutions:**

**Check 1 - Is Service Worker Running?**
```
1. Press F12 (DevTools)
2. Go to "Sources" tab
3. Look for "Service Workers" panel
4. Find background.js
5. Should say "running"
6. If not, click "Start" button
```

**Check 2 - View Logs:**
```
1. Open `chrome://extensions/`
2. Click "Errors" button
3. Look for any red messages
4. Should show console logs
```

**Check 3 - Verify Manifest:**
```
1. Visit extension folder
2. Open manifest.json
3. Verify "background" section:
   {
     "background": {
       "service_worker": "background.js"
     }
   }
```

**Check 4 - Re-enable Tracking:**
```
1. Go to chrome://extensions/
2. Find extension, click reload
3. Wait 5 seconds
4. Visit a website
5. Check popup after 10 seconds
```

---

### Issue: Popup Shows Scores but No Breakdown

**Symptoms:**
- Score number shows (e.g., "42")
- But time categories are empty
- Most visited shows "-"

**Solutions:**

**Check Storage:**
```
1. Press F12
2. Application → Local Storage
3. Click on extension URL
4. Look for "todaySessions" key
5. If value is "{}", no data stored
```

**Solution:**
1. Visit multiple websites
2. Spend at least 3 seconds on each
3. Wait 5 seconds
4. Check popup again

---

## Backend Issues

### Issue: "Cannot find module 'express'"

**Symptoms:**
- Run `npm start`
- Error: "Cannot find module 'express'"
- Command line shows red error

**Solution:**
```bash
# You forgot to install dependencies
cd backend
npm install

# Wait for completion (may take 1-2 minutes)
# Should show "added X packages"

# Then start:
npm start
```

---

### Issue: Port 3000 Already in Use

**Symptoms:**
- Backend won't start
- Error: "EADDRINUSE: address already in use :::3000"
- Another process using port 3000

**Solution - Option 1: Kill Existing Process**

Windows:
```bash
netstat -ano | findstr :3000
# Note the PID number
taskkill /PID [PID_NUMBER] /F
```

macOS/Linux:
```bash
lsof -i :3000
# Note the PID
kill -9 [PID_NUMBER]
```

**Solution - Option 2: Use Different Port**

Edit `backend/.env`:
```
PORT=3001
```

Edit `extension/config.js`:
```javascript
API_BASE_URL: 'http://localhost:3001/api'
```

Reload extension in Chrome.

---

### Issue: MongoDB Connection Failed

**Symptoms:**
- Backend starts but shows MongoDB error
- "connect ECONNREFUSED 127.0.0.1:27017"
- Database not connecting

**Solution - For Local MongoDB:**

Check if MongoDB is running:
```bash
# Windows - Open Command Prompt:
mongosh

# macOS:
brew services list
# Should show "mongodb-community ... started"

# Linux:
sudo systemctl status mongodb
```

Start MongoDB:
```bash
# Windows - Command Prompt:
mongod

# macOS:
brew services start mongodb-community

# Linux:
sudo systemctl start mongodb
```

**Solution - For MongoDB Atlas:**

Edit `.env`:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/productivity-tracker
```

Verify:
1. Username is correct
2. Password is correct
3. Cluster URL is correct
4. IP address is whitelisted

**To whitelist IP in Atlas:**
1. Go to https://cloud.mongodb.com
2. Go to "Network Access"
3. Click "Add IP Address"
4. Enter your IP or 0.0.0.0/0 (for all)
5. Save

---

### Issue: "ENOTFOUND localhost:27017"

**Symptoms:**
- Backend won't connect to MongoDB
- Error mentions "ENOTFOUND"
- Using MongoDB Atlas

**Solutions:**

**Check 1 - Connection String Format:**
```
Should look like:
mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/dbname

NOT:
mongodb://localhost:27017
```

**Check 2 - Username/Password Special Characters:**
If password has special characters:
- Use URL encoding
- Example: `P@ssw0rd` → `P%40ssw0rd`

**Check 3 - IP Whitelist:**
1. MongoDB Atlas dashboard
2. Security → Network Access
3. Click "Add IP Address"
4. Add your IP address
5. Or use 0.0.0.0/0 (any IP)

**Check 4 - Database Name:**
```
Connection string should end with database name:
.../productivity-tracker
NOT:
.../
```

---

## Data Sync Issues

### Issue: Data Not Syncing to Backend

**Symptoms:**
- Extension tracks websites
- Popup shows data
- But backend database is empty
- `db.usage_data.find()` returns nothing

**Solutions:**

**Check 1 - Is Backend Running?**
```bash
curl http://localhost:3000/health
```

Should return success. If error:
- Backend not running
- Start it: `npm start` in backend folder

**Check 2 - Check Logs:**
Backend terminal should show:
```
[Backend] Successfully synced batch data
```

If not showing:
- Backend might not have sync data yet
- Wait 30 seconds after tracking
- Check for errors in backend terminal

**Check 3 - Verify API Endpoint:**
```bash
# Test manual track:
curl -X POST http://localhost:3000/api/track \
  -H "Content-Type: application/json" \
  -d '{"sessions": [{"url": "https://test.com", "domain": "test.com", "category": "neutral", "timeSpent": 100}]}'
```

Should return success.

**Check 4 - Check Database:**
```bash
mongosh
use productivity-tracker
db.usage_data.find()
```

Should show documents.

---

### Issue: Dashboard Shows No Charts

**Symptoms:**
- Dashboard opens
- But charts are blank
- No visualization showing

**Solutions:**

**Check 1 - Data Available:**
1. Open popup first
2. Verify it shows sites
3. If empty, visit websites first

**Check 2 - Chart.js Loaded:**
```
1. Press F12
2. Go to Network tab
3. Reload dashboard
4. Look for "chart.umd.min.js"
5. Should be "200" status
```

**Check 3 - Console Errors:**
```
1. Press F12
2. Click Console tab
3. Look for red errors
4. Should say "Chart is not defined" if issue
```

**Check 4 - Browser Cache:**
```
1. Press Ctrl+Shift+Delete
2. Clear "All time"
3. Reload dashboard
4. Should work now
```

---

## Performance Issues

### Issue: Extension Slowing Down Browser

**Symptoms:**
- Browser feels slower
- Tabs taking longer to switch
- Fan running loudly

**Solutions:**

**Check Background Script:**
```
1. Most tracking is lightweight
2. Batching happens every 30 seconds only
3. Should have minimal impact
```

**Reduce Update Frequency:**

Edit `extension/config.js`:
```javascript
TRACKING: {
  UPDATE_INTERVAL: 2000,      // Was 1000 - increased
  BATCH_UPDATE_INTERVAL: 60000, // Was 30000 - increased
}
```

**Disable Real-Time Updates:**

Edit `extension/popup.js`:
```javascript
// Comment out this line:
// setInterval(updateStats, 5000);

// Only update when popup opens:
document.addEventListener('DOMContentLoaded', () => {
  updateDateDisplay();
  updateStats();
  // Removed setInterval
});
```

---

### Issue: Backend Responding Slowly

**Symptoms:**
- API calls take 5+ seconds
- Dashboard loads slowly
- Timeout errors

**Solutions:**

**Check 1 - Database Performance:**
```bash
# Connect to MongoDB
mongosh

# Check indexes
db.usage_data.getIndexes()

# Should show several indexes
# If not, they weren't created
```

To create indexes:
```bash
db.usage_data.createIndex({ domain: 1, dateString: 1 })
db.usage_data.createIndex({ category: 1, date: 1 })
db.usage_data.createIndex({ userId: 1, dateString: 1 })
```

**Check 2 - Data Size:**
```bash
# See how many documents
db.usage_data.countDocuments()

# If over 100,000 and slow:
# Data is too large, consider archiving old data
```

**Check 3 - Enable Caching:**

Add to `backend/server.js`:
```javascript
app.use((req, res, next) => {
  res.set('Cache-Control', 'public, max-age=60');
  next();
});
```

---

## Chrome Storage Issues

### Issue: "QuotaExceededError" Message

**Symptoms:**
- Extension tracking fails
- Error mentions quota exceeded
- Storage is full

**Solutions:**

Chrome storage limit: 10MB per extension

**Clear Old Data:**

Edit `extension/background.js` to add cleanup:
```javascript
// Add this function:
async function cleanupOldData() {
  const allSessions = await chrome.storage.local.get();
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30*24*60*60*1000).toISOString().split('T')[0];
  
  for (let key in allSessions) {
    if (key < thirtyDaysAgo) {
      await chrome.storage.local.remove(key);
    }
  }
}

// Call periodically:
chrome.alarms.create('cleanup', { periodInHours: 24 });
```

---

## API Endpoint Issues

### Issue: 404 Error on API Call

**Symptoms:**
- API endpoint not found
- 404 response
- Wrong URL?

**Solutions:**

**Check Endpoints:**

| Method | Path | Status |
|--------|------|--------|
| POST | /api/track | Should work ✅ |
| GET | /api/report | Should work ✅ |
| GET | /api/stats | Should work ✅ |
| DELETE | /api/data/:date | Should work ✅ |
| GET | /api/health | Should work ✅ |

**Test Endpoint:**
```bash
# Test report (make sure date format is correct)
curl http://localhost:3000/api/report?date=2026-03-31

# Format must be YYYY-MM-DD
# Today's date: 2026-03-31
```

---

## Testing & Verification

### Quick Test Procedure

1. **Start Backend:**
   ```bash
   npm start
   # Should show success message
   ```

2. **Test API:**
   ```bash
   curl http://localhost:3000/health
   # Should return 200 OK
   ```

3. **Load Extension:**
   - Open chrome://extensions/
   - Enable Developer Mode
   - Load unpacked
   - Select extension folder

4. **Check Popup:**
   - Click extension icon
   - Should show popup without errors

5. **Visit Website:**
   - Open any website
   - Spend 5+ seconds
   - Switch tabs

6. **Check Results:**
   - Click extension popup
   - Should show tracked site
   - Score should update

7. **Check Dashboard:**
   - Click "📈 Dashboard"
   - Should show analytics

8. **Verify Database:**
   ```bash
   mongosh
   use productivity-tracker
   db.usage_data.find()
   # Should show documents
   ```

---

## Still Having Issues?

### Debug Checklist

- [ ] Backend running? (`npm start`)
- [ ] MongoDB running? (`mongosh` connects?)
- [ ] Extension loaded? (`chrome://extensions/` shows it)
- [ ] No errors in browser console? (F12)
- [ ] No errors in backend terminal?
- [ ] .env file exists? (`backend/.env`)
- [ ] manifest.json valid? (No syntax errors)
- [ ] Python/Node installed globally? (`node --version`)

### Get Help

1. **Check Terminal Output:**
   - Copy exact error message
   - Google the error
   - Usually a known issue

2. **Check Browser Console:**
   - Press F12
   - Click "Console" tab
   - Red errors should explain issue

3. **Read Documentation:**
   - README.md - Feature guide
   - SETUP_INSTRUCTIONS.md - Detailed setup
   - Inline code comments - Explanations

4. **Check Official Docs:**
   - Chrome Extensions: https://developer.chrome.com/docs/extensions/
   - Express: https://expressjs.com/
   - MongoDB: https://docs.mongodb.com/

---

## Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| "Cannot GET /" | Wrong endpoint | Use `/api/report` not `/` |
| "ECONNREFUSED" | MongoDB not running | Start: `mongod` |
| "EADDRINUSE" | Port in use | Kill process or use different port |
| "No such file" | Missing file | Check file paths |
| "CORS Error" | Backend/Frontend mismatch | Check API_BASE_URL |
| "manifest error" | Invalid manifest.json | Check JSON syntax |
| "Undefined variable" | Typo or missing import | Search file for typo |

---

## Pro Tips

1. **Dev Tools Keyboard Shortcuts**
   - F12 - Open DevTools
   - Ctrl+Shift+J - Open Console
   - Ctrl+Shift+P - Open Command Palette
   - Ctrl+Shift+I - Inspect element

2. **MongoDB Commands**
   - `mongosh` - Connect
   - `show dbs` - List databases
   - `use dbname` - Switch database
   - `show collections` - List collections
   - `db.collection.find()` - Query

3. **Terminal Shortcuts**
   - Clear: `clear` (macOS/Linux) or `cls` (Windows)
   - Kill process: `Ctrl+C`
   - History: Up arrow

4. **Quick Fixes**
   - Try reloading extension first
   - Try refreshing page
   - Try restarting backend
   - Try clearing browser cache

---

**Remember: Google any error message - usually someone had it before! 🔍**

Good luck debugging! 🛠️
