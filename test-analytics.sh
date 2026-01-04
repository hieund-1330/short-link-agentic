#!/bin/bash

# Script test analytics dashboard trên localhost

echo "🚀 Testing Analytics Dashboard..."

# 1. Kiểm tra services đang chạy
echo "📋 Checking services..."
docker compose ps

# 2. Tạo short URL test
echo "🔗 Creating test short URL..."
RESPONSE=$(curl -s -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -d '{"originalUrl": "https://example.com/test-'$(date +%s)'"}')

SHORT_CODE=$(echo $RESPONSE | grep -o '"shortCode":"[^"]*"' | cut -d'"' -f4)
echo "Created short code: $SHORT_CODE"

if [ -z "$SHORT_CODE" ]; then
  echo "❌ Failed to create short URL"
  exit 1
fi

# 3. Test clicks từ different user agents
echo "🖱️  Simulating clicks from different browsers..."

# Chrome Desktop
curl -s -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" \
  http://localhost:3000/$SHORT_CODE > /dev/null

# Firefox Desktop  
curl -s -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0" \
  http://localhost:3000/$SHORT_CODE > /dev/null

# Safari Mobile
curl -s -H "User-Agent: Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" \
  http://localhost:3000/$SHORT_CODE > /dev/null

# Edge Desktop
curl -s -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0" \
  http://localhost:3000/$SHORT_CODE > /dev/null

# 4. Wait a moment for aggregation
echo "⏳ Waiting for data aggregation..."
sleep 2

# 5. Clear cache để get fresh data
echo "🗑️  Clearing analytics cache..."
curl -s -X POST http://localhost:3000/api/analytics/$SHORT_CODE \
  -H "Content-Type: application/json" \
  -d '{"invalidateCache": true}' > /dev/null

# 6. Get analytics data
echo "📊 Getting analytics data..."
ANALYTICS=$(curl -s http://localhost:3000/api/analytics/$SHORT_CODE)
echo "Analytics Response:"
echo $ANALYTICS | jq '.' 2>/dev/null || echo $ANALYTICS

# 7. Open dashboard in browser
echo "🌐 Opening analytics dashboard..."
if command -v xdg-open > /dev/null; then
  xdg-open http://localhost:3000/analytics/$SHORT_CODE
elif command -v open > /dev/null; then
  open http://localhost:3000/analytics/$SHORT_CODE
else
  echo "Please open: http://localhost:3000/analytics/$SHORT_CODE"
fi

echo "✅ Test completed! Check the dashboard for results."
