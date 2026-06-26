const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

/**
 * Converts standard Base64 to Base64URL encoding per RFC 4648 Section 5
 * - Replace + with -
 * - Replace / with _
 * - Remove = padding
 */
function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Detects if URL is an SRT URL and extracts the appropriate portion for signature
 * Based on OME documentation rules:
 * - SRT provider: Extract streamid parameter value
 * - SRT publisher: Use the path format directly (srt://default/app/stream)
 */
function processSrtUrl(url) {
  if (!url.startsWith('srt://')) {
    return { isSrt: false, urlForSignature: url };
  }

  // Check if it's SRT provider format (has ?streamid=)
  const streamIdMatch = url.match(/\?streamid=(.+)/);
  if (streamIdMatch) {
    // SRT Provider: use the streamid portion for signature
    const streamIdValue = decodeURIComponent(streamIdMatch[1]);
    return { 
      isSrt: true, 
      isSrtProvider: true,
      urlForSignature: streamIdValue,
      originalUrl: url 
    };
  }

  // SRT Publisher: use the URL as-is for signature (format: srt://default/app/stream)
  return { 
    isSrt: true, 
    isSrtProvider: false,
    urlForSignature: url,
    originalUrl: url 
  };
}

/**
 * Generates a signed policy URL for OvenMediaEngine
 * 
 * @param {string} baseUrl - The streaming URL (rtmp://, ws://, wss://, srt://, etc.)
 * @param {string} secretKey - HMAC secret key from OME Server.xml
 * @param {object} policy - Policy object with url_expire (required) and optional parameters
 * @param {string} policyQueryKey - Query key name for policy (default: "policy")
 * @param {string} signatureQueryKey - Query key name for signature (default: "signature")
 * @returns {object} - Generated signed URL and metadata
 */
function generateSignedUrl(baseUrl, secretKey, policy, policyQueryKey = 'policy', signatureQueryKey = 'signature') {
  // Validate required policy parameter
  if (!policy.url_expire) {
    throw new Error('Policy must contain url_expire parameter');
  }

  // Build clean policy object with only provided parameters
  const cleanPolicy = {};
  if (policy.url_expire) cleanPolicy.url_expire = policy.url_expire;
  if (policy.url_activate) cleanPolicy.url_activate = policy.url_activate;
  if (policy.stream_expire) cleanPolicy.stream_expire = policy.stream_expire;
  if (policy.allow_ip) cleanPolicy.allow_ip = policy.allow_ip;
  if (policy.real_ip) cleanPolicy.real_ip = policy.real_ip;

  // Encode policy as Base64URL
  const policyJson = JSON.stringify(cleanPolicy);
  const encodedPolicy = base64UrlEncode(policyJson);

  // Check if this is an SRT URL and get the appropriate URL for signature
  const srtInfo = processSrtUrl(baseUrl);
  const urlForSignature = srtInfo.urlForSignature;

  // Build URL with policy parameter for signature calculation
  const separator = urlForSignature.includes('?') ? '&' : '?';
  const urlWithPolicy = `${urlForSignature}${separator}${policyQueryKey}=${encodedPolicy}`;

  // Generate HMAC-SHA1 signature
  const hmac = crypto.createHmac('sha1', secretKey);
  hmac.update(urlWithPolicy);
  const signature = hmac.digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  // Build final signed URL
  let signedUrl;
  
  if (srtInfo.isSrt && srtInfo.isSrtProvider) {
    // SRT Provider: rebuild with encoded streamid
    const baseWithoutStreamId = baseUrl.split('?')[0];
    const signedStreamId = `${urlForSignature}${separator}${policyQueryKey}=${encodedPolicy}&${signatureQueryKey}=${signature}`;
    const encodedStreamId = encodeURIComponent(signedStreamId);
    signedUrl = `${baseWithoutStreamId}?streamid=${encodedStreamId}`;
  } else if (srtInfo.isSrt && !srtInfo.isSrtProvider) {
    // SRT Publisher: needs to be used as streamid parameter
    const signedStreamId = `${urlForSignature}${separator}${policyQueryKey}=${encodedPolicy}&${signatureQueryKey}=${signature}`;
    const encodedStreamId = encodeURIComponent(signedStreamId);
    signedUrl = `srt://[HOST]:[PORT]?streamid=${encodedStreamId}`;
  } else {
    // Standard URL (RTMP, WebSocket, etc.)
    signedUrl = `${urlWithPolicy}&${signatureQueryKey}=${signature}`;
  }

  return {
    signedUrl,
    policy: cleanPolicy,
    encodedPolicy,
    signature,
    urlUsedForSignature: urlWithPolicy,
    isSrt: srtInfo.isSrt,
    isSrtProvider: srtInfo.isSrtProvider
  };
}

// API endpoint for generating signed URLs
app.post('/api/generate-signed-url', (req, res) => {
  try {
    const { baseUrl, secretKey, policy, policyQueryKey, signatureQueryKey } = req.body;

    // Validate required fields
    if (!baseUrl || !secretKey || !policy) {
      return res.status(400).json({ 
        error: 'Missing required fields: baseUrl, secretKey, and policy are required' 
      });
    }

    if (!policy.url_expire) {
      return res.status(400).json({ 
        error: 'Policy must contain url_expire parameter' 
      });
    }

    // Generate signed URL
    const result = generateSignedUrl(
      baseUrl, 
      secretKey, 
      policy, 
      policyQueryKey || 'policy', 
      signatureQueryKey || 'signature'
    );

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('Error generating signed URL:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to generate signed URL' 
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'OME Signed Policy Generator' });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  OvenMediaEngine Signed Policy URL Generator                  ║
║  Server running on http://localhost:${PORT}                      ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});
