# OvenMediaEngine Signed Policy URL Generator

A simple web application for generating signed policy URLs for OvenMediaEngine access control.

## Features

- Generate signed policy URLs with HMAC-SHA1 signatures
- Support for all policy parameters: url_expire, url_activate, stream_expire, allow_ip, real_ip
- Configurable query key names to match your OME configuration
- Date/time picker with offset inputs (days/hours/minutes)
- Special handling for SRT URLs (provider and publisher formats)
- Base64URL encoding per RFC 4648 Section 5

## Installation

```bash
npm install
```

## Usage

1. Start the server:
```bash
npm start
```

2. Open your browser to http://localhost:3000

3. Enter your base URL, secret key, and policy parameters

4. Click "Generate Signed URL" to create the signed policy URL

## API

A simple REST API is also exposed, to which you can send POST requests instead of using the web interface. The API accepts JSON payloads with the following structure:
```
{
    "baseUrl": "http://example.com/live/stream",
    "secretKey": "your-secret-key",
    "policy": {
        "url_expire": 1672531199,
        "url_activate": 1672444800,
        "stream_expire": 1672531199,
        "allow_ip": "192.168.1.1",
        "real_ip": "203.0.113.1"
    },
    "policyQueryKey": "policy",
    "signatureQueryKey": "signature"
}
```

## Documentation

For more information on OvenMediaEngine Signed Policy, see:
https://ovenmedialabs.com/docs/ome/access-control/signedpolicy
