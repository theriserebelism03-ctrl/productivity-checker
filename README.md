# 📊 Productivity Tracker Chrome Extension

A production-ready Chrome Extension that tracks time spent on websites and provides detailed productivity analytics with a beautiful dashboard.

## ✨ Features

### Core Tracking
- ✅ **Real-time Website Tracking** - Automatically tracks which websites you visit and time spent
- ✅ **Tab Switching Detection** - Intelligently records time when you switch tabs
- ✅ **Website Classification** - Automatically categorizes sites as productive, unproductive, or neutral
- ✅ **Local Storage** - Data stored securely in browser using chrome.storage API
- ✅ **Backend Sync** - Periodically syncs data to backend API (every 30 seconds)

### Analytics & Reporting
- ✅ **Productivity Score** - Calculates daily productivity score (0-100)
- ✅ **Visual Dashboard** - Beautiful analytics dashboard with charts
- ✅ **Time Distribution** - Pie chart showing time breakdown
- ✅ **Top Sites** - Bar chart showing most visited sites
- ✅ **Weekly Summary** - Track productivity trends over the week
- ✅ **Detailed Metrics** - Productive vs unproductive time comparison

### Smart Alerts
- ✅ **Unproductive Alert** - Warns when spending too much time on distracting sites
- ✅ **Most Visited Site** - Highlights your top site
- ✅ **Productivity Insights** - AI-generated insights about your work habits

### User Interface
- ✅ **Modern Popup** - Clean, responsive popover in extension icon
- ✅ **Full Dashboard** - Comprehensive analytics dashboard
- ✅ **Responsive Design** - Works perfectly on all screen sizes
- ✅ **Dark Mode Ready** - Beautiful styling with proper contrast

## 🏗️ Architecture

```
productivity-tracker/
├── extension/              # Chrome Extension files
│   ├── manifest.json       # Manifest V3 configuration
│   ├── background.js       # Core tracking service worker
│   ├── popup.html/js       # Quick stats popup
│   ├── dashboard.html/js   # Full analytics dashboard
│   ├── config.js           # Configuration & utilities
│   ├── styles.css          # All styling
│   └── icons/              # Extension icons
│
└── backend/                # Node.js Express API
    ├── server.js           # Main server
    ├── package.json        # Dependencies
    ├── config/
    │   └── database.js     # MongoDB connection
    ├── models/
    │   └── UsageData.js    # Mongoose schema
    ├── controllers/
    │   └── trackingController.js
    ├── routes/
    │   └── api.js          # API endpoints
    └── middleware/
        └── errorHandler.js
```

## 🔧 Technology Stack

### Extension
- **Manifest V3** - Latest Chrome Extension standard
- **Chrome Storage API** - Secure local data persistence
- **Chart.js** - Beautiful data visualization
- **Vanilla JavaScript** - No external dependencies needed

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - Document database
- **Mongoose** - MongoDB ODM
- **CORS** - Cross-origin support

## 📋 System Requirements

### For Extension
- Chrome Browser (version 88+)
- 5MB disk space

### For Backend
- Node.js (v14+)
- MongoDB (v4.4+) - Local or Atlas Cloud
- 50MB disk space

## 🚀 Quick Start

### 1. Install Backend

```bash
cd backend
npm install
```

### 2. Setup Database

#### Option A: Local MongoDB
```bash
# Install MongoDB Community Edition
# https://docs.mongodb.com/manual/installation/

# Start MongoDB service
mongod

# MongoDB will run on mongodb://localhost:27017
```

#### Option B: MongoDB Atlas (Cloud)
1. Create free account at https://www.mongodb.com/cloud/atlas
2. Create a cluster
3. Get connection string
4. Update MONGODB_URI in .env

### 3. Configure Backend

```bash
cd backend

# Copy example env file
cp .env.example .env

# Edit .env if using MongoDB Atlas
# MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/productivity-tracker
```

### 4. Start Backend Server

```bash
cd backend
npm start
# or for development with auto-reload
npm run dev
```

You should see:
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

### 5. Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle at top right)
3. Click "Load unpacked"
4. Select the `extension` folder from this project
5. You should see "Productivity Tracker" extension installed

### 6. Start Tracking

1. Click the Productivity Tracker icon in Chrome toolbar
2. Browse normally - the extension automatically tracks
3. Click "📈 Dashboard" to see analytics
4. Data syncs to backend every 30 seconds

## 📡 API Endpoints

### **POST** `/api/track`
Store tracking session data

**Request:**
```json
{
  "sessions": [
    {
      "url": "https://github.com/user/repo",
      "domain": "github.com",
      "category": "productive",
      "timeSpent": 300,
      "timestamp": "2026-03-31T10:30:00Z",
      "userId": "user@example.com"
    }
  ],
  "timestamp": "2026-03-31T10:30:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully tracked 1 out of 1 sessions",
  "dataStored": 1,
  "timestamp": "2026-03-31T10:30:00Z"
}
```

### **GET** `/api/report?date=2026-03-31`
Get productivity report for specific date

**Response:**
```json
{
  "date": "2026-03-31",
  "sites": [
    {
      "domain": "github.com",
      "timeSpent": 3600,
      "category": "productive",
      "sessions": 5
    }
  ],
  "metrics": {
    "score": 85,
    "totalTime": 28800,
    "productiveTime": 18000,
    "unproductiveTime": 7200,
    "neutralTime": 3600,
    "productivityPercentage": 62
  },
  "categoryBreakdown": [
    {
      "_id": "productive",
      "totalTime": 18000,
      "count": 15
    }
  ]
}
```

### **GET** `/api/stats`
Get weekly statistics and trends

**Response:**
```json
{
  "period": "last_7_days",
  "weeklyData": [
    {
      "_id": "2026-03-25",
      "totalTime": 28800,
      "productiveTime": 18000,
      "unproductiveTime": 7200,
      "neutralTime": 3600
    }
  ],
  "weeklyTotals": {
    "totalTime": 201600,
    "productiveTime": 126000,
    "unproductiveTime": 50400,
    "neutralTime": 25200,
    "averageScore": 78
  }
}
```

### **DELETE** `/api/data/:date`
Delete data for a specific date

### **GET** `/api/health`
Check API health status

## 🎯 Website Classification

### Productive Sites (✅)
- github.com, gitlab.com, bitbucket.org
- stackoverflow.com, leetcode.com
- coursera.org, udemy.com
- developer.mozilla.org, docs.microsoft.com
- And 15+ more tech/education sites

### Unproductive Sites (❌)
- facebook.com, instagram.com, tiktok.com
- youtube.com, netflix.com
- twitter.com, reddit.com
- twitch.tv, discord.com
- And 10+ more social/entertainment sites

### Neutral Sites (⚪)
- All other websites

## 📊 Productivity Score Calculation

```
Base Score = (Productive Time / Total Time) × 100

Penalty for Unproductive = min(30, (Unproductive Time / Total Time) × 50)

Final Score = max(0, Base Score - Penalty)

Score Ranges:
- 80-100: Excellent 🌟
- 60-79: Good 👍
- 40-59: Moderate ⚠️
- 0-39: Low 🔴
```

## 🔐 Data Privacy

- **Local Storage** - All data stored locally in browser first
- **Encryption Ready** - Backend can be configured with HTTPS/SSL
- **Optional Backend** - Extension works offline, syncing is optional
- **No Personal Data** - Only tracks URLs, time, and category
- **Direct Control** - Users can delete data anytime

## 🛠️ Development & Customization

### Modify Website Classifications

Edit `extension/config.js`:
```javascript
PRODUCTIVE_DOMAINS: [
  'github.com',
  'your-site.com',  // Add your sites
  // ...
]

UNPRODUCTIVE_DOMAINS: [
  'reddit.com',
  'your-distraction.com',  // Add distracting sites
  // ...
]
```

### Change Alert Threshold

In `extension/config.js`:
```javascript
TRACKING: {
  ALERT_THRESHOLD_UNPRODUCTIVE: 4  // hours per day
}
```

### Customize Backend Port

In `backend/.env`:
```
PORT=3001  # Change from 3000
```

## 📝 Logging & Debugging

### Check Extension Logs
1. Open Chrome DevTools (F12)
2. Go to "Sources" tab
3. Click "background.js" to see tracking logs

### Check Backend Logs
Backend logs appear in terminal when starting server

### Enable Debug Mode
Edit `backend/.env`:
```
LOG_LEVEL=debug
NODE_ENV=development
```

## ⚠️ Troubleshooting

### Extension Not Tracking
- Check if extension is enabled in `chrome://extensions`
- Verify manifest.json has correct structure
- Look for errors in Chrome DevTools console

### Backend Not Receiving Data
- Ensure backend is running: `http://localhost:3000/health`
- Check CORS settings in backend
- Verify MongoDB connection
- Check API logs in terminal

### Database Connection Error
```
MONGODB_URI not set or connection refused
```
Solution:
- Start MongoDB: `mongod`
- Or set MONGODB_URI in `.env` for MongoDB Atlas
- Or set `MONGODB_URI=mongodb://localhost:27017/productivity-tracker`

### Extension Icon Not Showing
- Reload extension: `chrome://extensions` → click reload
- Clear browser cache
- Check manifest.json icon paths

## 📦 Database Collections

### usage_data
```javascript
{
  _id: ObjectId,
  url: string,
  domain: string,
  category: "productive" | "unproductive" | "neutral",
  timeSpent: number (seconds),
  sessions: number,
  date: Date,
  dateString: "YYYY-MM-DD",
  userId: string,
  deviceId: string,
  createdAt: Date,
  updatedAt: Date
}
```

## 🎓 Use Cases

### For Developers
- Track time spent on coding vs. social media
- Identify productivity patterns
- Get weekly performance reports
- Set realistic daily goals

### For Students
- Monitor study time vs. distraction time
- Understand where time is being spent
- Improve focus and productivity
- Track progress over weeks

### For Remote Workers
- Monitor work hours
- Balance productive and break time
- Generate productivity reports
- Share insights with teams

## 🚀 Production Deployment

### Deploy Backend to Production
1. Use MongoDB Atlas instead of local MongoDB
2. Set production environment:
   ```
   NODE_ENV=production
   ```
3. Deploy to Heroku, AWS, or DigitalOcean
4. Update extension config with production API URL

### Package Extension for Distribution
1. Zip the `extension` folder
2. Submit to Chrome Web Store
3. Wait for approval

## 📄 License

MIT License - Free to use and modify

## 🤝 Contributing

Contributions welcome! Areas to improve:
- Add more website categories
- Implement team/multi-device sync
- Add break time recommendations
- Create mobile app
- Add more visualization types

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review Chrome Extension documentation
3. Check MongoDB setup guides
4. Review backend logs for errors

---

**Built with ❤️ for productivity enthusiasts**

*Last Updated: March 31, 2026*
