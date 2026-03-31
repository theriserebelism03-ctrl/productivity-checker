# 🧪 Analytics API Testing Guide

## **Complete Testing Workflow**

This guide shows how to test the enhanced `/api/report` endpoint with real data.

---

## 📋 **Test Scenarios**

### **Scenario 1: Empty Database**

**Expected:** Report with all zeros

```powershell
# Clear previous data
Invoke-WebRequest -Uri "http://localhost:3000/api/data/$(Get-Date -Format 'yyyy-MM-dd')" `
  -Method DELETE -UseBasicParsing

# Query report
$response = Invoke-WebRequest http://localhost:3000/api/report -UseBasicParsing
$report = $response.Content | ConvertFrom-Json

# Verify empty response
Write-Host "Expected: totalTime = 0, score = 0"
Write-Host "Actual: totalTime = $($report.metrics.totalTime), score = $($report.metrics.score)"
```

---

### **Scenario 2: Send Test Data**

**Create test tracking data:**

```powershell
# Function to send tracking data
function Send-TrackingData($domain, $timeSpent, $category) {
  $body = @{
    sessions = @(
      @{
        url = "https://$domain"
        domain = $domain
        timeSpent = $timeSpent
        category = $category
        timestamp = (Get-Date).ToString('o')
      }
    )
  } | ConvertTo-Json

  Invoke-WebRequest -Uri "http://localhost:3000/api/track" `
    -Method POST `
    -Headers @{'Content-Type'='application/json'} `
    -Body $body `
    -UseBasicParsing
}

# Send mixed tracking data
Write-Host "Sending test data..."

Send-TrackingData "github.com" 1200 "productive"
Send-TrackingData "leetcode.com" 900 "productive"
Send-TrackingData "stackoverflow.com" 600 "productive"
Send-TrackingData "youtube.com" 1200 "unproductive"
Send-TrackingData "instagram.com" 600 "unproductive"
Send-TrackingData "medium.com" 300 "neutral"
Send-TrackingData "wikipedia.org" 200 "neutral"
Send-TrackingData "github.com" 400 "productive"  # Second visit to same site

Write-Host "✅ Test data sent!"
```

---

### **Scenario 3: Query Report**

**Get analytics:**

```powershell
$response = Invoke-WebRequest http://localhost:3000/api/report -UseBasicParsing
$report = $response.Content | ConvertFrom-Json

# Display results
Write-Host "`n📊 PRODUCTIVITY REPORT FOR $(($report.date))"
Write-Host "========================================="

Write-Host "`n⏱️  TIME METRICS:"
Write-Host "  Total Time:       $($report.metrics.totalTime) seconds"
Write-Host "  Productive Time:  $($report.metrics.productiveTime) seconds"
Write-Host "  Unproductive Time: $($report.metrics.unproductiveTime) seconds"
Write-Host "  Neutral Time:     $($report.metrics.neutralTime) seconds"

Write-Host "`n🎯 SCORE:"
Write-Host "  Productivity Score: $($report.metrics.score)/100"

Write-Host "`n📈 CATEGORY BREAKDOWN:"
Write-Host "  Productive:   $($report.categoryBreakdown.productive) seconds"
Write-Host "  Unproductive: $($report.categoryBreakdown.unproductive) seconds"
Write-Host "  Neutral:      $($report.categoryBreakdown.neutral) seconds"

Write-Host "`n⭐ TOP SITES:"
$report.topSites | ForEach-Object {
  $percent = [math]::Round(($_.time / $report.metrics.totalTime) * 100, 1)
  Write-Host "  $($_.domain) - $($_.time)s ($percent%) [$($_.category)]"
}

Write-Host "`n🏆 MOST VISITED:"
if ($report.mostVisitedSite) {
  Write-Host "  $($report.mostVisitedSite.domain) ($($report.mostVisitedSite.time)s)"
} else {
  Write-Host "  None"
}

Write-Host "`n📊 UNIQUE SITES: $($report.totalSitesTracked)"
```

---

### **Scenario 4: Verify Calculations**

**Manual verification:**

```powershell
$response = Invoke-WebRequest http://localhost:3000/api/report -UseBasicParsing
$report = $response.Content | ConvertFrom-Json

# Verify category totals
$totalCalculated = $report.metrics.productiveTime + `
                   $report.metrics.unproductiveTime + `
                   $report.metrics.neutralTime

Write-Host "Verification:"
Write-Host "  totalTime field: $($report.metrics.totalTime)"
Write-Host "  Sum of categories: $totalCalculated"
Write-Host "  Match: $(if ($report.metrics.totalTime -eq $totalCalculated) {'✅ YES'} else {'❌ NO'})"

# Verify score is 0-100
$score = $report.metrics.score
Write-Host "`nScore Validation:"
Write-Host "  Score: $score"
Write-Host "  Valid Range (0-100): $(if ($score -ge 0 -and $score -le 100) {'✅ YES'} else {'❌ NO'})"

# Verify top sites are sorted
if ($report.topSites.Count -gt 1) {
  $sorted = $true
  for ($i = 0; $i -lt $report.topSites.Count - 1; $i++) {
    if ($report.topSites[$i].time -lt $report.topSites[$i+1].time) {
      $sorted = $false
    }
  }
  Write-Host "`nTop Sites Sorting:"
  Write-Host "  Sorted Descending: $(if ($sorted) {'✅ YES'} else {'❌ NO'})"
}
```

---

### **Scenario 5: Test Different Dates**

**Query different dates:**

```powershell
$today = Get-Date -Format 'yyyy-MM-dd'
$yesterday = (Get-Date).AddDays(-1).ToString('yyyy-MM-dd')

Write-Host "Today's report:"
$todayReport = Invoke-WebRequest "http://localhost:3000/api/report?date=$today" `
  -UseBasicParsing | ConvertFrom-Json
Write-Host "  Score: $($todayReport.metrics.score), Sites: $($todayReport.totalSitesTracked)"

Write-Host "`nYesterday's report:"
$yesterdayReport = Invoke-WebRequest "http://localhost:3000/api/report?date=$yesterday" `
  -UseBasicParsing | ConvertFrom-Json
Write-Host "  Score: $($yesterdayReport.metrics.score), Sites: $($yesterdayReport.totalSitesTracked)"
```

---

### **Scenario 6: Invalid Date Format**

**Test error handling:**

```powershell
Write-Host "Testing invalid date formats..."

# Wrong format
$response = try {
  Invoke-WebRequest "http://localhost:3000/api/report?date=31-03-2026" `
    -UseBasicParsing
} catch {
  $_.Exception.Response
}

if ($response.StatusCode -eq 400) {
  $body = $response.Content | ConvertFrom-Json
  Write-Host "✅ Correctly returned 400 Bad Request"
  Write-Host "   Message: $($body.error)"
} else {
  Write-Host "❌ Should have returned 400 error"
}
```

---

## 📊 **Expected Results**

With test data from Scenario 2:

```
Total Time: 5400 seconds
Productive Time: 3100 seconds (57.4%)
Unproductive Time: 1800 seconds (33.3%)
Neutral Time: 500 seconds (9.3%)

Category Breakdown:
- Productive: 3100s
- Unproductive: 1800s
- Neutral: 500s

Top Sites (by time):
1. github.com - 1600s (29.6%)
2. youtube.com - 1200s (22.2%)
3. leetcode.com - 900s (16.7%)
4. instagram.com - 600s (11.1%)
5. stackoverflow.com - 600s (11.1%)

Most Visited: github.com (1600s)
Unique Sites: 7

Score: ~50-55/100
```

---

## 🧮 **Score Calculation Breakdown**

For the test data:

```
productiveTime = 3100s
unproductiveTime = 1800s
totalTime = 5400s

Step 1: Base score from productive time %
baseScore = (3100 / 5400) * 100 = 57.4%

Step 2: Calculate penalty for unproductive time
unproductiveRatio = 1800 / 5400 = 0.333
penalty = Math.min(30, 0.333 * 50) = 16.65

Step 3: Apply penalty
finalScore = Math.max(0, 57.4 - 16.65) = 40.75
rounded = 41/100
```

---

## 📝 **Complete Test Script**

```powershell
# FULL_TEST_ANALYTICS.ps1

Write-Host "🧪 PRODUCTIVITY TRACKER - ANALYTICS API TEST"
Write-Host "==========================================="
Write-Host ""

# 1. Clear previous data
Write-Host "Step 1: Clearing previous data..."
$today = Get-Date -Format 'yyyy-MM-dd'
try {
  Invoke-WebRequest -Uri "http://localhost:3000/api/data/$today" `
    -Method DELETE -UseBasicParsing | Out-Null
  Write-Host "✅ Database cleared"
} catch {
  Write-Host "⚠️ Clear failed (database may be empty)"
}

# 2. Define sending function
Write-Host "`nStep 2: Defining data functions..."
function Send-TrackingData($domain, $timeSpent, $category) {
  $body = @{
    sessions = @(
      @{
        url = "https://$domain"
        domain = $domain
        timeSpent = $timeSpent
        category = $category
        timestamp = (Get-Date).ToString('o')
      }
    )
  } | ConvertTo-Json

  try {
    Invoke-WebRequest -Uri "http://localhost:3000/api/track" `
      -Method POST `
      -Headers @{'Content-Type'='application/json'} `
      -Body $body `
      -UseBasicParsing | Out-Null
    return $true
  } catch {
    Write-Host "❌ Failed to send: $domain"
    return $false
  }
}

# 3. Send test data
Write-Host "`nStep 3: Sending test tracking data..."
$testData = @(
  @{domain="github.com"; time=1200; cat="productive"},
  @{domain="leetcode.com"; time=900; cat="productive"},
  @{domain="stackoverflow.com"; time=600; cat="productive"},
  @{domain="youtube.com"; time=1200; cat="unproductive"},
  @{domain="instagram.com"; time=600; cat="unproductive"},
  @{domain="medium.com"; time=300; cat="neutral"},
  @{domain="wikipedia.org"; time=200; cat="neutral"},
  @{domain="github.com"; time=400; cat="productive"}
)

$sent = 0
foreach ($data in $testData) {
  if (Send-TrackingData $data.domain $data.time $data.cat) {
    Write-Host "✅ Sent: $($data.domain) - $($data.time)s"
    $sent++
  }
}
Write-Host "Summary: Sent $sent/$($testData.Count) records"

# 4. Query report
Write-Host "`nStep 4: Querying analytics report..."
$response = Invoke-WebRequest http://localhost:3000/api/report -UseBasicParsing
$report = $response.Content | ConvertFrom-Json

# 5. Display results
Write-Host "`n========================================="
Write-Host "📊 PRODUCTIVITY ANALYTICS REPORT"
Write-Host "Date: $($report.date)"
Write-Host "========================================="`

Write-Host "`n⏱️  TIME METRICS:"
Write-Host "  Total Time:        $($report.metrics.totalTime)s ($([math]::Round($report.metrics.totalTime / 60, 1))m)"
Write-Host "  Productive:        $($report.metrics.productiveTime)s"
Write-Host "  Unproductive:      $($report.metrics.unproductiveTime)s"
Write-Host "  Neutral:           $($report.metrics.neutralTime)s"

Write-Host "`n🎯 PRODUCTIVITY SCORE:"
Write-Host "  Score: $($report.metrics.score)/100"

Write-Host "`n📈 CATEGORY BREAKDOWN:"
$total = $report.metrics.totalTime
if ($total -gt 0) {
  $prodPercent = [math]::Round(($report.metrics.productiveTime / $total) * 100, 1)
  $unprodPercent = [math]::Round(($report.metrics.unproductiveTime / $total) * 100, 1)
  $neutralPercent = [math]::Round(($report.metrics.neutralTime / $total) * 100, 1)
  
  Write-Host "  Productive:   $($report.categoryBreakdown.productive)s ($prodPercent%)"
  Write-Host "  Unproductive: $($report.categoryBreakdown.unproductive)s ($unprodPercent%)"
  Write-Host "  Neutral:      $($report.categoryBreakdown.neutral)s ($neutralPercent%)"
}

Write-Host "`n⭐ TOP 5 SITES:"
if ($report.topSites.Count -gt 0) {
  $report.topSites | ForEach-Object {
    $percent = [math]::Round(($_.time / $total) * 100, 1)
    Write-Host "  $($_.domain) - $($_.time)s ($percent%) [$($_.category)]"
  }
} else {
  Write-Host "  No sites tracked"
}

Write-Host "`n🏆 MOST VISITED SITE:"
if ($report.mostVisitedSite) {
  Write-Host "  $($report.mostVisitedSite.domain) ($($report.mostVisitedSite.time)s)"
} else {
  Write-Host "  None"
}

Write-Host "`n📊 STATISTICS:"
Write-Host "  Total Sites Tracked: $($report.totalSitesTracked)"
Write-Host "  Report Generated: $($report.reportGenerated)"

# 6. Verification
Write-Host "`n✅ VERIFICATION:"
$catSum = $report.metrics.productiveTime + $report.metrics.unproductiveTime + $report.metrics.neutralTime
$catMatch = $catSum -eq $report.metrics.totalTime
Write-Host "  Category sum matches total: $(if ($catMatch) {'✅'} else {'❌'} )"
$scoreValid = $report.metrics.score -ge 0 -and $report.metrics.score -le 100
Write-Host "  Score in range (0-100): $(if ($scoreValid) {'✅'} else {'❌'} )"
$sitesMatch = $report.topSites.Count -le 5
Write-Host "  Top sites count ≤ 5: $(if ($sitesMatch) {'✅'} else {'❌'} )"

Write-Host "`n✨ TEST COMPLETE! ✨"
```

**Run the test:**

```powershell
cd d:\task4
./FULL_TEST_ANALYTICS.ps1
```

---

## 🔍 **Debug Logging**

When testing, watch the backend console for logs:

```
[getReport] 📋 GET /api/report requested
[getReport] Date: 2026-03-31
[getReport] 🔍 Fetching data from database...
[getReport] ✅ Found 8 site records
[getReport] 📊 Calculating metrics...
[getReport] Score calculated: 41/100
[getReport] 📈 Calculating category breakdown...
[getReport] Categories: {
  productive: 3100,
  unproductive: 1800,
  neutral: 500
}
[getReport] ⭐ Getting top 5 sites...
[getReport] Found 5 top sites
[getReport] Most visited: github.com (1600s)
[getReport] ✅ Report generated successfully
```

---

## ✅ **Checklist**

- [ ] Backend running on port 3000
- [ ] MongoDB connected
- [ ] Test data sent successfully
- [ ] Report endpoint returns 200 OK
- [ ] JSON structure matches schema
- [ ] All metrics calculated correctly
- [ ] Score is between 0-100
- [ ] Top sites sorted by time
- [ ] Category breakdown totals match
- [ ] Edge cases handled (no data, invalid dates)
- [ ] Response times < 100ms

---

## 📚 **Related Documentation**

- [Analytics API Docs](ANALYTICS_API.md)
- [Debugging Guide](DEBUGGING_GUIDE.md)
- [Backend ReadMe](README.md)

---

**Your analytics are ready for production use!** 🚀
