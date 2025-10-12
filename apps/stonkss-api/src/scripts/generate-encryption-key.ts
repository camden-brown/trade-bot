#!/usr/bin/env ts-node
import { randomBytes } from 'crypto';

/**
 * Generate a secure encryption key for AES-256-GCM
 *
 * This script generates a cryptographically secure random key
 * that can be used as the ENCRYPTION_KEY environment variable.
 *
 * **USAGE**:
 * ```bash
 * # Generate a new key
 * ts-node apps/stonkss-api/src/scripts/generate-encryption-key.ts
 *
 * # Or with npm
 * npm run generate:encryption-key
 * ```
 */

function generateEncryptionKey(): string {
  // Generate 32 random bytes (256 bits for AES-256)
  const key = randomBytes(32).toString('hex');
  return key;
}

function main() {
  console.log('\n' + '='.repeat(60));
  console.log('ENCRYPTION KEY GENERATOR');
  console.log('='.repeat(60) + '\n');

  const key = generateEncryptionKey();

  console.log('✅ Generated secure encryption key:\n');
  console.log(key);
  console.log('\n📋 Next steps:');
  console.log('   1. Copy the key above');
  console.log('   2. Add to your .env file:');
  console.log('      ENCRYPTION_KEY=' + key);
  console.log('   3. Add to production secrets manager');
  console.log('   4. Never commit the key to version control');
  console.log('\n⚠️  SECURITY:');
  console.log('   - Store this key securely');
  console.log('   - Changing this key will make existing encrypted data unreadable');
  console.log('   - Use different keys for different environments');
  console.log('   - Rotate keys periodically (every 90-180 days)\n');
  console.log('='.repeat(60) + '\n');
}

if (require.main === module) {
  main();
}

export { generateEncryptionKey };
