// DOM Elements
const form = document.getElementById('policyForm');
const generateBtn = document.getElementById('generateBtn');
const btnText = document.getElementById('btnText');
const btnLoading = document.getElementById('btnLoading');

const outputSection = document.getElementById('outputSection');
const outputUrl = document.getElementById('outputUrl');
const copyBtn = document.getElementById('copyBtn');
const copyBtnText = document.getElementById('copyBtnText');
const copyBtnSuccess = document.getElementById('copyBtnSuccess');

const errorSection = document.getElementById('errorSection');
const errorMessage = document.getElementById('errorMessage');

const policyJson = document.getElementById('policyJson');
const encodedPolicy = document.getElementById('encodedPolicy');
const signature = document.getElementById('signature');
const urlForSignature = document.getElementById('urlForSignature');
const srtInfo = document.getElementById('srtInfo');
const srtInfoText = document.getElementById('srtInfoText');

// Toggle visibility of optional parameter inputs
const enableUrlActivate = document.getElementById('enableUrlActivate');
const urlActivateInputs = document.getElementById('urlActivateInputs');

const enableStreamExpire = document.getElementById('enableStreamExpire');
const streamExpireInputs = document.getElementById('streamExpireInputs');

const enableAllowIp = document.getElementById('enableAllowIp');
const allowIpInput = document.getElementById('allowIpInput');

const enableRealIp = document.getElementById('enableRealIp');
const realIpInput = document.getElementById('realIpInput');

// Event listeners for checkbox toggles
enableUrlActivate.addEventListener('change', () => {
    urlActivateInputs.style.display = enableUrlActivate.checked ? 'block' : 'none';
});

enableStreamExpire.addEventListener('change', () => {
    streamExpireInputs.style.display = enableStreamExpire.checked ? 'block' : 'none';
});

enableAllowIp.addEventListener('change', () => {
    allowIpInput.style.display = enableAllowIp.checked ? 'block' : 'none';
});

enableRealIp.addEventListener('change', () => {
    realIpInput.style.display = enableRealIp.checked ? 'block' : 'none';
});

/**
 * Calculates Unix timestamp in milliseconds from datetime input or offset values
 * @param {string} datetimeValue - Value from datetime-local input
 * @param {number} days - Days offset from now
 * @param {number} hours - Hours offset from now
 * @param {number} minutes - Minutes offset from now
 * @returns {number} Unix timestamp in milliseconds
 */
function calculateTimestamp(datetimeValue, days, hours, minutes) {
    // If datetime value is provided, use it
    if (datetimeValue) {
        return new Date(datetimeValue).getTime();
    }
    
    // Otherwise, calculate from offsets
    const now = Date.now();
    const offset = (
        (parseInt(days) || 0) * 24 * 60 * 60 * 1000 +
        (parseInt(hours) || 0) * 60 * 60 * 1000 +
        (parseInt(minutes) || 0) * 60 * 1000
    );
    
    return now + offset;
}

/**
 * Builds the policy object from form inputs
 * @returns {object} Policy object with timestamps in milliseconds
 */
function buildPolicy() {
    const policy = {};
    
    // url_expire (required)
    const urlExpireDatetime = document.getElementById('urlExpireDatetime').value;
    const urlExpireDays = document.getElementById('urlExpireDays').value;
    const urlExpireHours = document.getElementById('urlExpireHours').value;
    const urlExpireMinutes = document.getElementById('urlExpireMinutes').value;
    
    policy.url_expire = calculateTimestamp(
        urlExpireDatetime,
        urlExpireDays,
        urlExpireHours,
        urlExpireMinutes
    );
    
    // url_activate (optional)
    if (enableUrlActivate.checked) {
        const urlActivateDatetime = document.getElementById('urlActivateDatetime').value;
        const urlActivateDays = document.getElementById('urlActivateDays').value;
        const urlActivateHours = document.getElementById('urlActivateHours').value;
        const urlActivateMinutes = document.getElementById('urlActivateMinutes').value;
        
        policy.url_activate = calculateTimestamp(
            urlActivateDatetime,
            urlActivateDays,
            urlActivateHours,
            urlActivateMinutes
        );
    }
    
    // stream_expire (optional)
    if (enableStreamExpire.checked) {
        const streamExpireDatetime = document.getElementById('streamExpireDatetime').value;
        const streamExpireDays = document.getElementById('streamExpireDays').value;
        const streamExpireHours = document.getElementById('streamExpireHours').value;
        const streamExpireMinutes = document.getElementById('streamExpireMinutes').value;
        
        policy.stream_expire = calculateTimestamp(
            streamExpireDatetime,
            streamExpireDays,
            streamExpireHours,
            streamExpireMinutes
        );
    }
    
    // allow_ip (optional)
    if (enableAllowIp.checked) {
        const allowIpValue = document.getElementById('allowIp').value.trim();
        if (allowIpValue) {
            policy.allow_ip = allowIpValue;
        }
    }
    
    // real_ip (optional)
    if (enableRealIp.checked) {
        const realIpValue = document.getElementById('realIp').value.trim();
        if (realIpValue) {
            policy.real_ip = realIpValue;
        }
    }
    
    return policy;
}

/**
 * Formats a timestamp for display
 * @param {number} timestamp - Unix timestamp in milliseconds
 * @returns {string} Formatted date/time string
 */
function formatTimestamp(timestamp) {
    return new Date(timestamp).toLocaleString();
}

/**
 * Displays the generated signed URL and details
 * @param {object} result - Response from the API
 */
function displayResult(result) {
    // Hide error section
    errorSection.style.display = 'none';
    
    // Show and populate output section
    outputSection.style.display = 'block';
    outputUrl.textContent = result.signedUrl;
    
    // Format policy JSON with readable timestamps
    const policyWithDates = { ...result.policy };
    const policyComments = {};
    
    if (policyWithDates.url_expire) {
        policyComments.url_expire_readable = formatTimestamp(policyWithDates.url_expire);
    }
    if (policyWithDates.url_activate) {
        policyComments.url_activate_readable = formatTimestamp(policyWithDates.url_activate);
    }
    if (policyWithDates.stream_expire) {
        policyComments.stream_expire_readable = formatTimestamp(policyWithDates.stream_expire);
    }
    
    const policyDisplay = {
        ...policyWithDates,
        ...policyComments
    };
    
    policyJson.textContent = JSON.stringify(policyDisplay, null, 2);
    encodedPolicy.textContent = result.encodedPolicy;
    signature.textContent = result.signature;
    urlForSignature.textContent = result.urlUsedForSignature;
    
    // Show SRT info if applicable
    if (result.isSrt) {
        srtInfo.style.display = 'block';
        if (result.isSrtProvider) {
            srtInfoText.textContent = 'SRT Provider URL detected. The streamid parameter was used for signature generation.';
        } else {
            srtInfoText.textContent = 'SRT Publisher URL detected. Use this as the streamid parameter value with your SRT server address.';
        }
    } else {
        srtInfo.style.display = 'none';
    }
    
    // Reset copy button
    copyBtnText.style.display = 'inline';
    copyBtnSuccess.style.display = 'none';
    
    // Scroll to output
    outputSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Displays an error message
 * @param {string} message - Error message to display
 */
function displayError(message) {
    outputSection.style.display = 'none';
    errorSection.style.display = 'block';
    errorMessage.textContent = message;
    errorSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Sets loading state on the generate button
 * @param {boolean} loading - Whether to show loading state
 */
function setLoading(loading) {
    if (loading) {
        generateBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoading.style.display = 'inline';
    } else {
        generateBtn.disabled = false;
        btnText.style.display = 'inline';
        btnLoading.style.display = 'none';
    }
}

/**
 * Handles form submission and generates signed URL
 */
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    setLoading(true);
    
    try {
        // Get form values
        const baseUrl = document.getElementById('baseUrl').value.trim();
        const secretKey = document.getElementById('secretKey').value.trim();
        const policyQueryKey = document.getElementById('policyQueryKey').value.trim() || 'policy';
        const signatureQueryKey = document.getElementById('signatureQueryKey').value.trim() || 'signature';
        
        // Build policy object
        const policy = buildPolicy();
        
        // Validate required fields
        if (!baseUrl) {
            throw new Error('Base URL is required');
        }
        if (!secretKey) {
            throw new Error('Secret Key is required');
        }
        
        // Call API to generate signed URL
        const response = await fetch('/api/generate-signed-url', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                baseUrl,
                secretKey,
                policy,
                policyQueryKey,
                signatureQueryKey
            })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to generate signed URL');
        }
        
        if (!result.success) {
            throw new Error(result.error || 'Unknown error occurred');
        }
        
        // Display result
        displayResult(result);
        
    } catch (error) {
        console.error('Error:', error);
        displayError(error.message || 'An unexpected error occurred');
    } finally {
        setLoading(false);
    }
});

/**
 * Handles copy to clipboard functionality
 */
copyBtn.addEventListener('click', async () => {
    try {
        const url = outputUrl.textContent;
        await navigator.clipboard.writeText(url);
        
        // Show success feedback
        copyBtnText.style.display = 'none';
        copyBtnSuccess.style.display = 'inline';
        
        // Reset after 2 seconds
        setTimeout(() => {
            copyBtnText.style.display = 'inline';
            copyBtnSuccess.style.display = 'none';
        }, 2000);
    } catch (error) {
        console.error('Failed to copy:', error);
        alert('Failed to copy to clipboard. Please copy manually.');
    }
});

// Initialize: Set focus on base URL input
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('baseUrl').focus();
});
