// Test script to verify signature generation matches OME documentation
// Documentation example:
// URL: ws://192.168.0.100:3333/app/stream
// Policy: {"url_expire":1399721581}
// Secret: 1kU^b6
// Expected Signature: dvVdBpoxAeCPl94Kt5RoiqLI0YE

const testCases = [
    {
        name: 'Documentation Example',
        baseUrl: 'ws://192.168.0.100:3333/app/stream',
        secretKey: '1kU^b6',
        policy: { url_expire: 1399721581 },
        policyQueryKey: 'policy',
        signatureQueryKey: 'signature',
        expectedSignature: 'dvVdBpoxAeCPl94Kt5RoiqLI0YE',
        expectedPolicy: 'eyJ1cmxfZXhwaXJlIjoxMzk5NzIxNTgxfQ'
    },
    {
        name: 'RTMP with Default Port',
        baseUrl: 'rtmp://myserver.com:1935/app/stream',
        secretKey: 'testkey123',
        policy: { url_expire: Date.now() + 60000 },
        policyQueryKey: 'policy',
        signatureQueryKey: 'signature'
    },
    {
        name: 'SRT Provider Format',
        baseUrl: 'srt://myserver:9999?streamid=srt://myserver:9999/app/stream',
        secretKey: 'ome_is_the_best',
        policy: { url_expire: Date.now() + 60000 },
        policyQueryKey: 'policy',
        signatureQueryKey: 'signature'
    },
    {
        name: 'SRT Publisher Format',
        baseUrl: 'srt://default/app/stream',
        secretKey: 'ome_is_the_best',
        policy: { url_expire: Date.now() + 60000 },
        policyQueryKey: 'policy',
        signatureQueryKey: 'signature'
    },
    {
        name: 'WebSocket Secure',
        baseUrl: 'wss://stream.example.com:3334/app/stream',
        secretKey: 'secure_key',
        policy: { 
            url_expire: Date.now() + 60000,
            url_activate: Date.now(),
            stream_expire: Date.now() + 120000,
            allow_ip: '192.168.1.0/24'
        },
        policyQueryKey: 'policy',
        signatureQueryKey: 'signature'
    }
];

async function runTests() {
    console.log('\n🧪 Running Signature Generation Tests\n');
    console.log('═'.repeat(70) + '\n');
    
    let passed = 0;
    let failed = 0;
    
    for (const testCase of testCases) {
        console.log(`Test: ${testCase.name}`);
        console.log('─'.repeat(70));
        
        try {
            const response = await fetch('http://localhost:3000/api/generate-signed-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    baseUrl: testCase.baseUrl,
                    secretKey: testCase.secretKey,
                    policy: testCase.policy,
                    policyQueryKey: testCase.policyQueryKey,
                    signatureQueryKey: testCase.signatureQueryKey
                })
            });
            
            const result = await response.json();
            
            if (!result.success) {
                console.log(`❌ FAILED: ${result.error}\n`);
                failed++;
                continue;
            }
            
            console.log(`Base URL: ${testCase.baseUrl}`);
            console.log(`Policy: ${JSON.stringify(testCase.policy)}`);
            console.log(`Encoded Policy: ${result.encodedPolicy}`);
            console.log(`Signature: ${result.signature}`);
            console.log(`Signed URL: ${result.signedUrl}`);
            
            // Validate expected values if provided
            let testPassed = true;
            
            if (testCase.expectedSignature) {
                if (result.signature === testCase.expectedSignature) {
                    console.log(`✓ Signature matches expected value`);
                } else {
                    console.log(`✗ Signature mismatch!`);
                    console.log(`  Expected: ${testCase.expectedSignature}`);
                    console.log(`  Got:      ${result.signature}`);
                    testPassed = false;
                }
            }
            
            if (testCase.expectedPolicy) {
                if (result.encodedPolicy === testCase.expectedPolicy) {
                    console.log(`✓ Encoded policy matches expected value`);
                } else {
                    console.log(`✗ Encoded policy mismatch!`);
                    console.log(`  Expected: ${testCase.expectedPolicy}`);
                    console.log(`  Got:      ${result.encodedPolicy}`);
                    testPassed = false;
                }
            }
            
            // Validate Base64URL encoding (no +, /, or = characters)
            const hasInvalidChars = /[+/=]/.test(result.signature) || /[+/=]/.test(result.encodedPolicy);
            if (hasInvalidChars) {
                console.log(`✗ Base64URL encoding invalid (contains +, /, or =)`);
                testPassed = false;
            } else {
                console.log(`✓ Base64URL encoding valid`);
            }
            
            // Check SRT handling
            if (testCase.baseUrl.startsWith('srt://')) {
                console.log(`✓ SRT URL detected: ${result.isSrt ? 'Yes' : 'No'}`);
                if (result.isSrt) {
                    console.log(`  Provider format: ${result.isSrtProvider ? 'Yes' : 'No'}`);
                }
            }
            
            if (testPassed) {
                console.log(`\n✅ PASSED\n`);
                passed++;
            } else {
                console.log(`\n❌ FAILED\n`);
                failed++;
            }
            
        } catch (error) {
            console.log(`❌ FAILED: ${error.message}\n`);
            failed++;
        }
    }
    
    console.log('═'.repeat(70));
    console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed\n`);
    
    if (failed === 0) {
        console.log('🎉 All tests passed!\n');
        process.exit(0);
    } else {
        console.log('⚠️  Some tests failed!\n');
        process.exit(1);
    }
}

// Run tests
runTests().catch(error => {
    console.error('Test execution error:', error);
    process.exit(1);
});
