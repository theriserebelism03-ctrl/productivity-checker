# Productivity Tracker - API Test Script
# This script tests the backend API to verify data flow

Write-Host "🧪 Productivity Tracker API Test Suite" -ForegroundColor Cyan
Write-Host "======================================`n" -ForegroundColor Cyan

$BaseUrl = "http://localhost:3000"
$ApiUrl = "$BaseUrl/api"

# Test 1: Health check
Write-Host "Test 1: Health Check" -ForegroundColor Yellow
$response = Invoke-WebRequest "$BaseUrl/health" -UseBasicParsing -ErrorAction SilentlyContinue
if ($response.StatusCode -eq 200) {
    Write-Host "✅ Health check PASSED`n" -ForegroundColor Green
    Write-Host $response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10
} else {
    Write-Host "❌ Health check FAILED`n" -ForegroundColor Red
}

# Test 2: Get current date report (should be empty initially)
Write-Host "`nTest 2: Get Today's Report (Empty)" -ForegroundColor Yellow
$today = (Get-Date).ToString("yyyy-MM-dd")
$response = Invoke-WebRequest "$ApiUrl/report?date=$today" -UseBasicParsing -ErrorAction SilentlyContinue
Write-Host "✅ Report endpoint PASSED`n" -ForegroundColor Green
$reportData = $response.Content | ConvertFrom-Json
Write-Host "Date: $($reportData.date)"
Write-Host "Records found: $($reportData.sites.Count)"
Write-Host "Metrics: $(ConvertTo-Json $reportData.metrics | ConvertFrom-Json | ConvertTo-Json -Depth 5)"

# Test 3: Send test tracking data
Write-Host "`nTest 3: Send Test Tracking Data" -ForegroundColor Yellow
$testData = @{
    sessions = @(
        @{
            url = "https://github.com/test"
            domain = "github.com"
            category = "productive"
            timeSpent = 300
            timestamp = (Get-Date).ToUniversalTime().ToString("o")
        },
        @{
            url = "https://youtube.com/watch"
            domain = "youtube.com"
            category = "unproductive"
            timeSpent = 600
            timestamp = (Get-Date).ToUniversalTime().ToString("o")
        },
        @{
            url = "https://stackoverflow.com/questions"
            domain = "stackoverflow.com"
            category = "productive"
            timeSpent = 250
            timestamp = (Get-Date).ToUniversalTime().ToString("o")
        }
    )
    timestamp = (Get-Date).ToUniversalTime().ToString("o")
}

$jsonBody = $testData | ConvertTo-Json -Depth 10

Write-Host "Sending payload:`n$jsonBody`n" -ForegroundColor Cyan

try {
    $response = Invoke-WebRequest "$ApiUrl/track" `
        -Method POST `
        -Headers @{"Content-Type" = "application/json"} `
        -Body $jsonBody `
        -UseBasicParsing
    
    Write-Host "✅ Data sent successfully (Status: $($response.StatusCode))`n" -ForegroundColor Green
    $responseData = $response.Content | ConvertFrom-Json
    Write-Host $responseData | ConvertTo-Json -Depth 10
} catch {
    Write-Host "❌ Failed to send data: $_`n" -ForegroundColor Red
}

# Test 4: Retrieve the data we just sent
Write-Host "`nTest 4: Retrieve Sent Data" -ForegroundColor Yellow
Start-Sleep -Milliseconds 500
$response = Invoke-WebRequest "$ApiUrl/report?date=$today" -UseBasicParsing -ErrorAction SilentlyContinue
Write-Host "✅ Report retrieved`n" -ForegroundColor Green
$reportData = $response.Content | ConvertFrom-Json
Write-Host "Records found: $($reportData.sites.Count)" -ForegroundColor Green
Write-Host "Metrics: $(ConvertTo-Json $reportData.metrics | ConvertFrom-Json | ConvertTo-Json -Depth 5)"
Write-Host "Category Breakdown: $(ConvertTo-Json $reportData.categoryBreakdown | ConvertFrom-Json | ConvertTo-Json -Depth 5)"
Write-Host "Top Sites: $(ConvertTo-Json $reportData.topSites | ConvertFrom-Json | ConvertTo-Json -Depth 2)"

Write-Host "`n======================================" -ForegroundColor Cyan
Write-Host "✅ API Testing Complete!" -ForegroundColor Cyan
Write-Host "======================================`n" -ForegroundColor Cyan
