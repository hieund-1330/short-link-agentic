# Short Link Agentic API Documentation

## Overview

Short Link Agentic API provides a simple RESTful interface for creating and managing short URLs with custom aliases support.

**Base URL**: `http://localhost:3000` (development)  
**API Version**: 1.0.0  

## Authentication

Currently, the API does not require authentication (MVP mode). In future versions, API key authentication will be available.

## Rate Limiting

- **Limit**: 10 requests per minute per IP address
- **Headers**: Rate limit information is included in response headers
- **Response**: HTTP 429 with error details when limit exceeded

## Endpoints

### 1. Create Short URL

Create a new short URL from a long URL with optional custom alias.

**Endpoint**: `POST /api/urls`

#### Request Body

```json
{
  "originalUrl": "https://www.example.com/very/long/url",
  "customAlias": "my-link" // Optional
}
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| originalUrl | string | Yes | URL to shorten (must be valid, max 2048 chars) |
| customAlias | string | No | Custom alias (3-20 chars, alphanumeric, hyphen, underscore) |

#### Response

**201 Created**

```json
{
  "id": "clp1234567890",
  "shortCode": "abc123",
  "shortUrl": "https://localhost:3000/abc123",
  "originalUrl": "https://www.example.com/very/long/url",
  "customAlias": "my-link",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

#### Error Responses

- **400 Bad Request** - Invalid URL format or alias
- **409 Conflict** - Custom alias already exists
- **429 Too Many Requests** - Rate limit exceeded
- **500 Internal Error** - Server error

#### Example

```bash
curl -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -d '{"originalUrl": "https://www.example.com"}'
```

### 2. Check Short Code Availability

Check if a short code or custom alias is available before creating a URL.

**Endpoint**: `GET /api/urls/{shortCode}/exists`

#### Parameters

| Parameter | Type | In | Description |
|-----------|------|----|-------------|
| shortCode | string | path | Short code or alias to check |

#### Response

**200 OK**

```json
{
  "shortCode": "my-link",
  "exists": false,
  "available": true
}
```

#### Example

```bash
curl http://localhost:3000/api/urls/my-link/exists
```

### 3. Health Check

Check the health status of the API and its dependencies.

**Endpoint**: `GET /api/health`

#### Response

**200 OK**

```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600.5,
  "version": "1.0.0",
  "checks": {
    "database": {
      "status": "healthy",
      "responseTime": 5.2
    },
    "redis": {
      "status": "healthy",
      "responseTime": 2.1
    }
  }
}
```

#### Example

```bash
curl http://localhost:3000/api/health
```

## Error Format

All error responses follow this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

### Common Error Codes

| Code | Description |
|------|-------------|
| VALIDATION_ERROR | Invalid input parameters |
| CONFLICT | Resource already exists |
| RATE_LIMITED | Too many requests |
| NOT_FOUND | Resource not found |
| INTERNAL_ERROR | Server error |
| SERVICE_UNAVAILABLE | Service unavailable |

## SDK Examples

### JavaScript/TypeScript

```javascript
// Create short URL
const response = await fetch('http://localhost:3000/api/urls', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    originalUrl: 'https://www.example.com',
    customAlias: 'my-link'
  })
});

const result = await response.json();
console.log(result.shortUrl); // https://localhost:3000/my-link

// Check availability
const checkResponse = await fetch('http://localhost:3000/api/urls/my-link/exists');
const { available } = await checkResponse.json();
```

### Python

```python
import requests

# Create short URL
response = requests.post('http://localhost:3000/api/urls', json={
    'originalUrl': 'https://www.example.com',
    'customAlias': 'my-link'
})

result = response.json()
print(result['shortUrl'])  # https://localhost:3000/my-link

# Check availability
check_response = requests.get('http://localhost:3000/api/urls/my-link/exists')
available = check_response.json()['available']
```

## Testing

Use the provided curl examples or import the Postman collection from `docs/api/postman-collection.json`.

## Support

For API support, please contact the development team or create an issue in the project repository.
