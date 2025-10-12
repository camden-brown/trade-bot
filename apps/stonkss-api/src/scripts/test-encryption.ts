#!/usr/bin/env ts-node
import { DataSource } from 'typeorm';
import { getDataSourceConfig } from '../config/database.config';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { IntegrationProvider } from '../integrations/enums/integration-provider.enum';
import { randomBytes } from 'crypto';

/**
 * Test Encryption End-to-End
 *
 * This script tests the encryption system by:
 * 1. Creating a test API key with plaintext value
 * 2. Saving to database (should encrypt)
 * 3. Verifying database storage is encrypted
 * 4. Loading from database (should decrypt)
 * 5. Verifying decrypted value matches original
 * 6. Cleaning up test data
 *
 * **USAGE**:
 * ```bash
 * ts-node apps/stonkss-api/src/scripts/test-encryption.ts
 *
 * # Or with npm
 * npm run test:encryption
 * ```
 */

const TEST_USER_ID = '00000000-0000-0000-0000-000000000000';
const TEST_API_KEY = 'sk-test-' + randomBytes(16).toString('hex');

async function testEncryption(): Promise<void> {
  console.log('\n' + '='.repeat(60));
  console.log('ENCRYPTION END-TO-END TEST');
  console.log('='.repeat(60) + '\n');

  // Verify ENCRYPTION_KEY is set
  if (!process.env.ENCRYPTION_KEY) {
    console.error('❌ ENCRYPTION_KEY not set in environment');
    console.error('   Run: npm run encryption:generate-key\n');
    process.exit(1);
  }
  console.log('✅ ENCRYPTION_KEY found in environment\n');

  // Connect to database
  console.log('🔌 Connecting to database...');
  const dataSource = new DataSource(getDataSourceConfig());
  await dataSource.initialize();
  console.log('✅ Database connected\n');

  const repository = dataSource.getRepository(UserApiKey);
  let testRecordId: string | null = null;

  try {
    // Test 1: Create and save API key
    console.log('📝 Test 1: Create and save API key');
    console.log(`   Plaintext: ${TEST_API_KEY}`);

    const apiKey = repository.create({
      userId: TEST_USER_ID,
      provider: IntegrationProvider.FINNHUB,
      apiKey: TEST_API_KEY,
      isValid: true,
    });

    const saved = await repository.save(apiKey);
    testRecordId = saved.id;
    console.log(`   ✅ Saved with ID: ${testRecordId}`);

    // Verify the returned value is still plaintext (transformer decrypts on load)
    if (saved.apiKey !== TEST_API_KEY) {
      throw new Error(`Saved API key doesn't match: expected ${TEST_API_KEY}, got ${saved.apiKey}`);
    }
    console.log('   ✅ Returned value matches plaintext\n');

    // Test 2: Verify database storage is encrypted
    console.log('📖 Test 2: Check database storage format');
    const rawResult = await dataSource.query('SELECT api_key FROM user_api_keys WHERE id = $1', [
      testRecordId,
    ]);

    const encryptedValue = rawResult[0]?.api_key;
    console.log(`   Encrypted: ${encryptedValue.substring(0, 50)}...`);

    // Encrypted format should be: salt:iv:authTag:encryptedData
    const parts = encryptedValue.split(':');
    if (parts.length !== 4) {
      throw new Error(`Invalid encrypted format: expected 4 parts, got ${parts.length}`);
    }
    console.log('   ✅ Format is salt:iv:authTag:encryptedData');
    console.log(`   ✅ Salt length: ${parts[0].length / 2} bytes`);
    console.log(`   ✅ IV length: ${parts[1].length / 2} bytes`);
    console.log(`   ✅ Auth tag length: ${parts[2].length / 2} bytes\n`);

    // Verify it's actually encrypted (doesn't contain plaintext)
    if (encryptedValue.includes(TEST_API_KEY)) {
      throw new Error('Database contains plaintext - encryption failed!');
    }
    console.log('   ✅ Database does not contain plaintext\n');

    // Test 3: Load and decrypt
    console.log('🔍 Test 3: Load and decrypt from database');
    const loaded = await repository.findOne({ where: { id: testRecordId } });

    if (!loaded) {
      throw new Error('Failed to load test record');
    }
    console.log(`   Decrypted: ${loaded.apiKey}`);

    if (loaded.apiKey !== TEST_API_KEY) {
      throw new Error(
        `Decrypted value doesn't match: expected ${TEST_API_KEY}, got ${loaded.apiKey}`,
      );
    }
    console.log('   ✅ Decrypted value matches original plaintext\n');

    // Test 4: Update and re-encrypt
    console.log('🔄 Test 4: Update and re-encrypt');
    const newValue = 'sk-updated-' + randomBytes(16).toString('hex');
    loaded.apiKey = newValue;
    await repository.save(loaded);
    console.log(`   Updated to: ${newValue}`);

    const reloaded = await repository.findOne({ where: { id: testRecordId } });
    if (reloaded?.apiKey !== newValue) {
      throw new Error(`Updated value doesn't match: expected ${newValue}, got ${reloaded?.apiKey}`);
    }
    console.log('   ✅ Update and re-encryption successful\n');

    // All tests passed
    console.log('='.repeat(60));
    console.log('🎉 ALL TESTS PASSED!');
    console.log('='.repeat(60));
    console.log('✅ Encryption on save: Working');
    console.log('✅ Database storage: Encrypted');
    console.log('✅ Decryption on load: Working');
    console.log('✅ Update cycle: Working');
    console.log('✅ Format validation: Passed');
    console.log('='.repeat(60) + '\n');
  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌ TEST FAILED');
    console.error('='.repeat(60));
    console.error('Error:', error instanceof Error ? error.message : 'Unknown error');
    console.error('='.repeat(60) + '\n');
    throw error;
  } finally {
    // Cleanup: Delete test record
    if (testRecordId) {
      console.log('🧹 Cleaning up test data...');
      await repository.delete(testRecordId);
      console.log('✅ Test data deleted\n');
    }

    await dataSource.destroy();
    console.log('🔌 Database connection closed\n');
  }
}

// Run the test
if (require.main === module) {
  testEncryption()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { testEncryption };
