# 🚀 Complete Setup Instructions

## Step 1: Prerequisites Check

### Verify You Have:
- ✅ Chrome Browser (version 88+)
- ✅ Node.js installed (`node --version` should show v14+)
- ✅ MongoDB (local or Atlas account)
- ✅ Git (optional)

### Install Node.js:
If not installed:
1. Download from https://nodejs.org
2. Install LTS version
3. Verify: Open terminal and run `node --version`

### Install MongoDB:

**Option A: Local MongoDB (Recommended for Testing)**
```bash
# Windows - Download installer
# https://docs.mongodb.com/manual/tutorial/install-mongodb-on-windows/

# macOS - Using Homebrew
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Linux - Ubuntu
sudo apt-get update
sudo apt-get install mongodb
sudo systemctl start mongodb
```

**Option B: MongoDB Atlas (Cloud - Recommended for Production)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create new project
4. Create cluster (M0 free tier)
5. Get connection string
6. Save for backend setup

## Step 2: Backend Setup

### 2.1 Navigate to Backend Directory
```bash
cd backend
```

### 2.2 Install Dependencies
```bash
npm install
```

This installs:
- express (web framework)
- mongoose (database ODM)
- cors (cross-origin support)
- body-parser (JSON parsing)
- dotenv (environment variables)
- nodemon (development auto-reload)

### 2.3 Setup Environment File

**For Local MongoDB:**
```bash
# Copy example file
cp .env.example .env

# The default .env should work:
MONGODB_URI=mongodb://localhost:27017/productivity-tracker
```

**For MongoDB Atlas:**
```bash
# Copy example file
cp .env.example .env

# Edit .env with your connection string:
# MONGODB_URI=mongodb+srv://username:password@cluster0.xxx.mongodb.net/productivity-tracker
```

### 2.4 Verify Configuration
```bash
# Check if .env file exists
cat .env

# Should see something like:
# NODE_ENV=development
# PORT=3000
# MONGODB_URI=mongodb://localhost:27017/productivity-tracker
```

### 2.5 Start Database Service (if using local MongoDB)
```bash
# Open a new terminal window

# Windows PowerShell - Navigate to MongoDB bin folder and run:
mongod

# macOS/Linux:
brew services start mongodb-community
# or
sudo systemctl start mongodb

# Verify it's running:
# Should see "waiting for connections on port 27017"
```

### 2.6 Start Backend Server
```bash
# In backend directory
npm start

# Or for development with auto-reload:
npm run dev
```

**Expected Output:**
```
╔════════════════════════════════════════════════════════╗
║     Productivity Tracker API - Server Started          ║
╠════════════════════════════════════════════════════════╣
║  Port: 3000                                            ║
║  Environment: development                             ║
║  Database: MongoDB                                    ║
║  API Health: http://localhost:3000/health             ║
╚════════════════════════════════════════════════════════╝
```

### 2.7 Test Backend API
Open a new terminal window:
```bash
# Test health endpoint
curl http://localhost:3000/health

# Should return:
# {"status":"OK","message":"Productivity Tracker API is running","timestamp":"2026-03-31..."}

# Test root endpoint
curl http://localhost:3000/

# Should return API information
```

✅ **Backend is running successfully!**

**Keep this terminal window open - backend must stay running**

## Step 3: Load Chrome Extension

### 3.1 Open Extension Page
```
In Chrome, go to: chrome://extensions/
```

### 3.2 Enable Developer Mode
- Look for toggle in top-right corner
- Click it to enable Developer mode
- You should see colored warning text

### 3.3 Load Unpacked Extension
1. Click "Load unpacked" button
2. Navigate to the `extension` folder in this project
3. Select the `extension` folder
4. Click "Open"

### 3.4 Verify Extension Installed
- You should see "Productivity Tracker" in the extensions list
- Icon should appear in Chrome toolbar (top right)
- Status should be "Enabled"

✅ **Extension is loaded successfully!**

## Step 4: Verify Everything Works

### 4.1 Test Extension Popup
1. Click Productivity Tracker icon in toolbar
2. Popup should open showing:
   - Productivity score (currently -)
   - Productive/Unproductive/Total time
   - Most visited site
   - Top sites list

### 4.2 Manual Testing

**Test Tracking:**
1. Open various websites
2. Spend a few seconds on each
3. Close tabs, open new ones
4. Wait 30 seconds for data to sync

**Check Backend Logs:**
- Terminal where backend runs should show:
```
[Backend] Successfully synced batch data
```

**Verify Database:**
```bash
# Open new terminal
mongosh  # or mongo for older versions

# In MongoDB shell:
use productivity-tracker
db.usage_data.find().pretty()

# Should see documents with tracked websites
```

### 4.3 Open Dashboard
1. Click Productivity Tracker icon
2. Click "📈 Dashboard" button
3. New tab opens with full analytics
4. Should show:
   - Productivity score
   - Charts (if data available)
   - Weekly summary
   - All tracked sites

✅ **Everything is working!**

## Step 5: Testing Features

### Test Different Site Categories

**Visit Productive Site:**
```
Open: https://github.com
Spend 20 seconds
```

**Visit Unproductive Site:**
```
Open: https://youtube.com
Spend 20 seconds
```

**Visit Neutral Site:**
```
Open: https://wikipedia.org
Spend 20 seconds
```

**Check Results:**
1. Wait 30 seconds for sync
2. Open popup - should show category breakdown
3. Open dashboard - charts should update

### Test Reset Function
1. Click "🔄 Reset Today" in popup
2. Confirm deletion
3. All today's data should be erased

### Test Alerts
1. Spend 4+ hours on unproductive sites
2. Popup should show warning message

## Step 6: Development & Customization

### Add Custom Websites

**Edit** `extension/config.js`:
```javascript
PRODUCTIVE_DOMAINS: [
  'github.com',
  'my-custom-site.com',  // Add here
]
```

**Edit** `extension/config.js`:
```javascript
UNPRODUCTIVE_DOMAINS: [
  'reddit.com',
  'my-distraction-site.com',  // Add here
]
```

Reload extension: `chrome://extensions` → Click reload icon

### Change API Port

**Edit** `backend/.env`:
```
PORT=3001
```

**Edit** `extension/config.js`:
```javascript
API_BASE_URL: 'http://localhost:3001/api'
```

Restart backend server and reload extension.

### Enable Debug Mode

**Edit** `backend/.env`:
```
NODE_ENV=development
LOG_LEVEL=debug
```

Restart backend - will show more detailed logs.

## Step 7: Common Issues & Fixes

### Issue: "Failed to load unpacked extension"
**Solution:**
- Verify `extension` folder contains `manifest.json`
- Check file paths are correct
- Try removing and re-adding extension

### Issue: "Backend not receiving data"
**Solution:**
- Verify backend is running: `curl http://localhost:3000/health`
- Check firewall isn't blocking port 3000
- Check CORS settings in backend

### Issue: "MongoDB connection failed"
**Solution:**
- Verify MongoDB is running: `mongosh`
- For Atlas, verify connection string in `.env`
- Check username/password if using Atlas
- Allow your IP in Atlas firewall

### Issue: Extension shows "Error" in popup
**Solution:**
- Check browser console (F12 > Console tab)
- Look for JavaScript errors
- Reload extension
- Restart backend

### Issue: No data showing in dashboard
**Solution:**
- Wait 30 seconds after visiting sites
- Check backend logs for sync messages
- Verify MongoDB connection
- Try visiting GitHub or other productive site

## Step 8: Production Ready Checklist

Before deploying to production:

- [ ] Backend: Set `NODE_ENV=production` in .env
- [ ] Backend: Use MongoDB Atlas instead of local
- [ ] Backend: Enable HTTPS (generate SSL certificate)
- [ ] Backend: Update CORS_ORIGIN to specific domains
- [ ] Backend: Deploy to cloud (Heroku, AWS, DigitalOcean)
- [ ] Extension: Update API_BASE_URL to production URL
- [ ] Extension: Test all features with production backend
- [ ] Database: Setup automated backups
- [ ] Monitoring: Setup error tracking (Sentry)
- [ ] Security: Review data privacy measures

## Step 9: Next Steps

### Expand Features:
- [ ] Add user authentication
- [ ] Add multi-device sync
- [ ] Add goal setting and notifications
- [ ] Add team/shared analytics
- [ ] Create mobile app
- [ ] Add break time recommendations

### Deployment:
- [ ] Deploy backend to cloud
- [ ] Publish extension to Chrome Web Store
- [ ] Setup custom domain
- [ ] Setup SSL certificates
- [ ] Configure CDN for static assets

### Optimization:
- [ ] Setup caching layer
- [ ] Implement rate limiting
- [ ] Add batch processing
- [ ] Optimize database queries
- [ ] Add compression

## 📞 Quick Reference Commands

### Backend
```bash
# Install dependencies
npm install

# Start server
npm start

# Development with auto-reload
npm run dev

# Check health
curl http://localhost:3000/health

# Get today's report
curl http://localhost:3000/api/report

# Get weekly stats
curl http://localhost:3000/api/stats
```

### MongoDB
```bash
# Start local MongoDB
mongod

# Connect to database
mongosh

# List databases
show dbs

# Switch to database
use productivity-tracker

# List collections
show collections

# Query documents
db.usage_data.find()

# Clear all data
db.usage_data.deleteMany({})
```

### Chrome Extension
```
Load extension: chrome://extensions/
View logs: F12 > Sources > background.js
Reload extension: Click reload icon
Open popup: Click extension icon
Open dashboard: Click "📈 Dashboard" button
```

---

## 🎉 Congratulations!

Your Productivity Tracker is now fully set up and running!

**What You Have:**
✅ Working Chrome Extension tracking websites
✅ Express.js backend API receiving data
✅ MongoDB database storing analytics
✅ Beautiful dashboard with charts
✅ Productivity scoring and insights

**Ready to use:**
- Start browsing normally
- Extension automatically tracks time
- View stats in popup anytime
- Open dashboard for detailed analytics

**Need help?**
- Check README.md for full documentation
- Review troubleshooting section above
- Check backend terminal for error logs
- Check browser console (F12) for JavaScript errors

Happy tracking! 📊

---

*Last Updated: March 31, 2026*
