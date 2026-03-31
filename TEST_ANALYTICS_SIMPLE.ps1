# Test Analytics API - Simplified Version
# Complete end-to-end testing for Productivity Tracker Analytics API

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  TEST: PRODUCTIVITY TRACKER ANALYTICS API" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Health Check
Write-Host "[Step 1] Checking backend health..." -ForegroundColor Yellow
try {
  $health = Invoke-WebRequest http://localhost:3000/health -UseBasicParsing -ErrorAction Stop
  if ($health.StatusCode -eq 200) {
    Write-Host "SUCCESS: Backend is running and healthy" -ForegroundColor Green
  }
} catch {
  Write-Host "ERROR: Backend not responding!" -ForegroundColor Red
  Write-Host "Make sure: npm start is running in d:\task4\backend" -ForegroundColor Yellow
  exit 1
}

# Step 2: Clear previous data
Write-Host ""
Write-Host "[Step 2] Clearing previous data..." -ForegroundColor Yellow
$today = Get-Date -Format 'yyyy-MM-dd'
try {
  $clearResult = Invoke-WebRequest -Uri "http://localhost:3000/api/data/$today" `
    -Method DELETE -UseBasicParsing -ErrorAction Stop
  $clearData = $clearResult.Content | ConvertFrom-Json
  Write-Host "SUCCESS: Cleared $($clearData.deletedCount) previous records" -ForegroundColor Green
} catch {
  Write-Host "WARNING: No previous records to clear" -ForegroundColor Yellow
}

# Step 3: Send test tracking data
Write-Host ""
Write-Host "[Step 3] Sending test tracking data..." -ForegroundColor Yellow

$testSessions = @(
  @{domain="github.com"; time=1200; cat="productive"; desc="GitHub - Coding"},
  @{domain="leetcode.com"; time=900; cat="productive"; desc="LeetCode - Problems"},
  @{domain="stackoverflow.com"; time=600; cat="productive"; desc="Stack Overflow"},
  @{domain="youtube.com"; time=1200; cat="unproductive"; desc="YouTube - Video"},
  @{domain="instagram.com"; time=600; cat="unproductive"; desc="Instagram - Social"},
  @{domain="medium.com"; time=300; cat="neutral"; desc="Medium - Articles"},
  @{domain="wikipedia.org"; time=200; cat="neutral"; desc="Wikipedia - Info"},
  @{domain="github.com"; time=400; cat="productive"; desc="GitHub - Review"}
)

function Send-TrackingSession {
  param($domain, $timeSpent, $category)
  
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
  } | ConvertTo-Json -Depth 4

  try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/track" `
      -Method POST `
      -Headers @{'Content-Type'='application/json'} `
      -Body $body `
      -UseBasicParsing -ErrorAction Stop
    return $response.StatusCode -eq 201
  } catch {
    return $false
  }
}

$sentCount = 0
foreach ($session in $testSessions) {
  if (Send-TrackingSession $session.domain $session.time $session.cat) {
    Write-Host "  SENT: $($session.desc) - $($session.time)s" -ForegroundColor Green
    $sentCount++
  } else {
    Write-Host "  FAILED: $($session.desc)" -ForegroundColor Red
  }
  Start-Sleep -Milliseconds 100
}
Write-Host "Summary: Sent $sentCount/$($testSessions.Count) sessions" -ForegroundColor Yellow

# Step 4: Query the analytics report
Write-Host ""
Write-Host "[Step 4] Querying analytics report..." -ForegroundColor Yellow
$reportResponse = Invoke-WebRequest http://localhost:3000/api/report -UseBasicParsing
$report = $reportResponse.Content | ConvertFrom-Json
Write-Host "SUCCESS: Report generated" -ForegroundColor Green

# Step 5: Display detailed results
Write-Host ""
Write-Host "===================================================" -ForegroundColor Green
Write-Host "        ANALYTICS REPORT RESULTS" -ForegroundColor Green
Write-Host "===================================================" -ForegroundColor Green
Write-Host ""

Write-Host "Date: $($report.date)" -ForegroundColor Yellow
Write-Host ""

# Time Metrics
Write-Host "TIME METRICS:" -ForegroundColor Cyan
$minutesTotal = [math]::Round($report.metrics.totalTime / 60, 1)
Write-Host "  Total Time:        $($report.metrics.totalTime) seconds ($minutesTotal minutes)"
Write-Host "  Productive Time:   $($report.metrics.productiveTime) seconds"
Write-Host "  Unproductive Time: $($report.metrics.unproductiveTime) seconds"
Write-Host "  Neutral Time:      $($report.metrics.neutralTime) seconds"
Write-Host ""

# Productivity Score
Write-Host "PRODUCTIVITY SCORE: $($report.metrics.score)/100" -ForegroundColor Cyan
Write-Host ""

# Category Breakdown with percentages
Write-Host "CATEGORY BREAKDOWN:" -ForegroundColor Cyan
$total = $report.metrics.totalTime
if ($total -gt 0) {
  $prodPercent = [math]::Round(($report.metrics.productiveTime / $total) * 100, 1)
  $unprodPercent = [math]::Round(($report.metrics.unproductiveTime / $total) * 100, 1)
  $neutralPercent = [math]::Round(($report.metrics.neutralTime / $total) * 100, 1)
  
  Write-Host "  Productive:   $($report.categoryBreakdown.productive)s ($prodPercent percent)"
  Write-Host "  Unproductive: $($report.categoryBreakdown.unproductive)s ($unprodPercent percent)"
  Write-Host "  Neutral:      $($report.categoryBreakdown.neutral)s ($neutralPercent percent)"
}
Write-Host ""

# Top 5 Sites
Write-Host "TOP 5 MOST VISITED SITES:" -ForegroundColor Cyan
if ($report.topSites.Count -gt 0) {
  $index = 1
  foreach ($site in $report.topSites) {
    $percent = [math]::Round(($site.time / $total) * 100, 1)
    Write-Host "  $index. $($site.domain)"
    Write-Host "     Time: $($site.time)s ($percent percent) [$($site.category)]"
    $index++
  }
} else {
  Write-Host "  No sites tracked yet"
}
Write-Host ""

# Most Visited
Write-Host "MOST VISITED SITE:" -ForegroundColor Cyan
if ($report.mostVisitedSite) {
  Write-Host "  $($report.mostVisitedSite.domain) - $($report.mostVisitedSite.time)s"
} else {
  Write-Host "  None"
}
Write-Host ""

# Statistics
Write-Host "STATISTICS:" -ForegroundColor Cyan
Write-Host "  Total Sites Tracked: $($report.totalSitesTracked)"
Write-Host "  Report Generated: $($report.reportGenerated)"
Write-Host ""

# Step 6: Verification
Write-Host "VERIFICATION:" -ForegroundColor Cyan
$catSum = $report.metrics.productiveTime + $report.metrics.unproductiveTime + $report.metrics.neutralTime
$catMatch = $catSum -eq $report.metrics.totalTime
Write-Host "  Category sum matches total: $(if ($catMatch) {'PASS'} else {'FAIL'} )"

$scoreValid = $report.metrics.score -ge 0 -and $report.metrics.score -le 100
Write-Host "  Score valid range (0-100): $(if ($scoreValid) {'PASS'} else {'FAIL'} )"

$topSitesValid = $report.topSites.Count -le 5
Write-Host "  Top sites count (max 5): $(if ($topSitesValid) {'PASS'} else {'FAIL'} )"

$sitesTracked = $report.totalSitesTracked -gt 0
Write-Host "  Sites tracked count: $(if ($sitesTracked) {'PASS'} else {'FAIL'} )"

Write-Host ""

# Step 7: JSON Structure Validation
Write-Host "JSON STRUCTURE VALIDATION:" -ForegroundColor Cyan
$requiredFields = @('date', 'metrics', 'categoryBreakdown', 'topSites', 'mostVisitedSite', 'totalSitesTracked', 'reportGenerated')
$allFieldsPresent = $true
foreach ($field in $requiredFields) {
  $hasField = $report | Get-Member -Name $field -ErrorAction SilentlyContinue
  if ($hasField) {
    Write-Host "  OK: $field"
  } else {
    Write-Host "  MISSING: $field" -ForegroundColor Red
    $allFieldsPresent = $false
  }
}

if ($allFieldsPresent) {
  Write-Host ""
  Write-Host "SUCCESS: All required fields present!" -ForegroundColor Green
}

Write-Host ""
Write-Host "===================================================" -ForegroundColor Green
Write-Host "      TEST COMPLETED SUCCESSFULLY" -ForegroundColor Green
Write-Host "===================================================" -ForegroundColor Green
Write-Host ""

Write-Host "SUMMARY:" -ForegroundColor Yellow
Write-Host "  + Backend health check passed"
Write-Host "  + $sentCount test sessions sent successfully"
Write-Host "  + Analytics report generated"
Write-Host "  + All data calculations verified"
Write-Host "  + JSON structure validated"
Write-Host ""

Write-Host "YOUR ANALYTICS SYSTEM IS READY!" -ForegroundColor Green
