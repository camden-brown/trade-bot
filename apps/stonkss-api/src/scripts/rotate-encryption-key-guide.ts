#!/usr/bin/env ts-node
import { randomBytes } from 'crypto';

/**
 * Zero-Downtime Key Rotation Guide
 *
 * This script guides you through rotating encryption keys with ZERO downtime
 * using the dual-key support feature.
 *
 * **HOW IT WORKS**:
 * 1. Add new key as ENCRYPTION_KEY
 * 2. Move old key to ENCRYPTION_KEY_OLD
 * 3. Deploy the updated .env
 * 4. New data encrypts with new key
 * 5. Old data decrypts with old key (fallback)
 * 6. On next save, data re-encrypts with new key (lazy migration)
 * 7. After all data migrated, remove ENCRYPTION_KEY_OLD
 *
 * **ADVANTAGES**:
 * - Zero downtime
 * - No database backup required
 * - Gradual migration
 * - Easy rollback
 * - Works across deployments
 *
 * **USAGE**:
 * ```bash
 * npm run encryption:rotate-key-guide
 * ```
 */

interface RotationStep {
  number: number;
  title: string;
  description: string;
  command?: string;
  example?: string;
  warning?: string;
}

const rotationSteps: RotationStep[] = [
  {
    number: 1,
    title: 'Generate New Encryption Key',
    description: 'Create a new secure encryption key that will replace the current one.',
    command: 'npm run encryption:generate-key',
    example: 'Example output: a1b2c3d4e5f6...',
  },
  {
    number: 2,
    title: 'Backup Current .env File',
    description: 'Create a backup of your current .env file for safety.',
    command: 'cp .env .env.backup',
    warning: 'Keep this backup secure - it contains your current encryption key!',
  },
  {
    number: 3,
    title: 'Update .env File',
    description:
      'Update your .env file with both keys:\n' +
      '   - Set ENCRYPTION_KEY to the NEW key\n' +
      '   - Set ENCRYPTION_KEY_OLD to the CURRENT key',
    example:
      'Before:\n' +
      '   ENCRYPTION_KEY=old-key-here\n\n' +
      'After:\n' +
      '   ENCRYPTION_KEY=new-key-here\n' +
      '   ENCRYPTION_KEY_OLD=old-key-here',
    warning: 'Double-check you have the keys in the correct order!',
  },
  {
    number: 4,
    title: 'Update Production Secrets',
    description:
      'Update your secrets management system (AWS Secrets Manager, etc.) with both keys.',
    warning: 'Ensure both ENCRYPTION_KEY and ENCRYPTION_KEY_OLD are set in ALL environments',
  },
  {
    number: 5,
    title: 'Deploy Updated Configuration',
    description:
      'Deploy the updated .env to all running instances.\n' +
      '   This can be done with zero downtime - no restart required if using hot-reload.',
    warning: 'Verify deployment succeeded on all instances before proceeding',
  },
  {
    number: 6,
    title: 'Verify Dual-Key Operation',
    description: 'Test that both encryption and decryption work correctly.',
    command: 'npm run encryption:test',
    example: 'Should see: ✅ ALL TESTS PASSED',
  },
  {
    number: 7,
    title: 'Monitor Application Logs',
    description:
      'Watch for warning messages about old key usage:\n' +
      '   "⚠️  Decrypted with ENCRYPTION_KEY_OLD - data should be re-encrypted"',
    warning: 'These warnings are normal during the transition period',
  },
  {
    number: 8,
    title: 'Force Re-encryption (Optional but Recommended)',
    description:
      'Speed up migration by force re-encrypting all data immediately.\n' +
      '   Lazy migration can take weeks/months if API keys are rarely updated.\n' +
      '   Force re-encryption completes migration in minutes.',
    command: 'npm run encryption:force-reencrypt',
    example:
      'Options:\n' +
      '   --dry-run     See what would be updated\n' +
      '   --verbose     Show detailed progress\n' +
      '   npm run encryption:force-reencrypt -- --dry-run',
    warning: 'Recommended to complete migration quickly',
  },
  {
    number: 9,
    title: 'Verify Migration Complete',
    description:
      'Confirm all data has been migrated to the new key.\n' +
      '   After force re-encryption, no "ENCRYPTION_KEY_OLD" warnings should appear.',
    command: 'npm run encryption:test',
    example: 'Monitor logs - should see zero old key usage warnings',
  },
  {
    number: 10,
    title: 'Remove Old Key',
    description:
      'After confirming all data migrated (no more old key warnings for 7+ days):\n' +
      '   1. Remove ENCRYPTION_KEY_OLD from .env\n' +
      '   2. Remove from production secrets\n' +
      '   3. Deploy updated configuration',
    warning: 'Keep old key in secure archive for 30 days in case rollback needed',
  },
  {
    number: 11,
    title: 'Securely Destroy Old Key',
    description: 'After 30-day retention period, securely delete the old key from all backups.',
    warning: 'Document the key rotation in your security audit logs',
  },
];

function printHeader(): void {
  console.log('\n' + '='.repeat(70));
  console.log('ZERO-DOWNTIME ENCRYPTION KEY ROTATION GUIDE');
  console.log('='.repeat(70) + '\n');
  console.log('This guide will walk you through rotating your encryption key with');
  console.log('ZERO downtime using the dual-key support feature.\n');
  console.log('📋 Total Steps: 11');
  console.log('⏱️  Estimated Time: 30 minutes (+ days for lazy migration)');
  console.log('🔒 Downtime Required: NONE\n');
  console.log('='.repeat(70) + '\n');
}

function printStep(step: RotationStep): void {
  console.log(`${'='.repeat(70)}`);
  console.log(`STEP ${step.number}: ${step.title}`);
  console.log(`${'='.repeat(70)}`);
  console.log(`\n📝 ${step.description}\n`);

  if (step.command) {
    console.log('💻 Command:');
    console.log(`   ${step.command}\n`);
  }

  if (step.example) {
    console.log('📄 Example:');
    step.example.split('\n').forEach((line) => console.log(`   ${line}`));
    console.log();
  }

  if (step.warning) {
    console.log('⚠️  WARNING:');
    console.log(`   ${step.warning}\n`);
  }

  console.log('─'.repeat(70) + '\n');
}

function printQuickReference(): void {
  console.log('='.repeat(70));
  console.log('QUICK REFERENCE');
  console.log('='.repeat(70) + '\n');

  console.log('🔑 Key Management Commands:');
  console.log('   npm run encryption:generate-key              # Generate new key');
  console.log('   npm run encryption:test                      # Test encryption');
  console.log('   npm run encryption:force-reencrypt           # Force migrate all data');
  console.log('   npm run encryption:force-reencrypt -- --dry-run  # Preview migration\n');

  console.log('📁 Configuration Files:');
  console.log('   .env                    # Local environment config');
  console.log('   .env.example            # Template with documentation');
  console.log('   .env.backup             # Backup (create before rotation)\n');

  console.log('🔐 Environment Variables:');
  console.log('   ENCRYPTION_KEY          # Current/new encryption key');
  console.log('   ENCRYPTION_KEY_OLD      # Previous key (during rotation only)\n');

  console.log('📊 Monitoring:');
  console.log('   Watch logs for: "⚠️  Decrypted with ENCRYPTION_KEY_OLD"');
  console.log('   Decreasing warnings = migration progress\n');

  console.log('='.repeat(70) + '\n');
}

function printRollbackInstructions(): void {
  console.log('='.repeat(70));
  console.log('ROLLBACK INSTRUCTIONS');
  console.log('='.repeat(70) + '\n');

  console.log('If something goes wrong during rotation:\n');

  console.log('1️⃣  Immediate Rollback (before removing ENCRYPTION_KEY_OLD):');
  console.log('   - Swap keys: Set ENCRYPTION_KEY back to old value');
  console.log('   - Keep ENCRYPTION_KEY_OLD as the "new" key');
  console.log('   - Deploy updated .env');
  console.log('   - Data encrypted with new key will use fallback\n');

  console.log('2️⃣  Emergency Rollback (if new key lost/corrupted):');
  console.log('   - Restore .env from .env.backup');
  console.log('   - Deploy immediately');
  console.log('   - All data will decrypt with original key\n');

  console.log('3️⃣  After Removing ENCRYPTION_KEY_OLD:');
  console.log('   - Can only rollback if you have old key in secure archive');
  console.log('   - Restore from database backup if needed');
  console.log('   - This is why we keep old key for 30 days!\n');

  console.log('='.repeat(70) + '\n');
}

function printComparison(): void {
  console.log('='.repeat(70));
  console.log('DUAL-KEY vs TRADITIONAL ROTATION');
  console.log('='.repeat(70) + '\n');

  console.log('✅ DUAL-KEY APPROACH (This Method):');
  console.log('   - Zero downtime');
  console.log('   - No database backup required');
  console.log('   - Gradual, lazy migration');
  console.log('   - Easy rollback');
  console.log('   - Works across deployments');
  console.log('   - Production-safe\n');

  console.log('❌ TRADITIONAL APPROACH:');
  console.log('   - Requires downtime or maintenance window');
  console.log('   - Database backup required');
  console.log('   - Must re-encrypt all data at once');
  console.log('   - Risky rollback');
  console.log('   - Requires precise deployment coordination');
  console.log('   - Higher failure risk\n');

  console.log('='.repeat(70) + '\n');
}

async function main(): Promise<void> {
  printHeader();

  // Generate new key for user
  const newKey = randomBytes(32).toString('hex');
  console.log('🎁 PRE-GENERATED NEW KEY FOR YOU:\n');
  console.log(`   ${newKey}\n`);
  console.log("   Save this key - you'll need it in Step 3!\n");
  console.log('─'.repeat(70) + '\n');

  // Print all steps
  rotationSteps.forEach(printStep);

  // Additional sections
  printQuickReference();
  printRollbackInstructions();
  printComparison();

  // Final notes
  console.log('='.repeat(70));
  console.log('IMPORTANT NOTES');
  console.log('='.repeat(70) + '\n');

  console.log('📌 Timeline:');
  console.log('   - Configuration update: 30 minutes');
  console.log('   - Lazy migration: Days to weeks (depends on data access patterns)');
  console.log('   - Old key retention: 30 days after migration complete');
  console.log('   - Total process: ~30-60 days\n');

  console.log('📌 Best Practices:');
  console.log('   - Test in staging/dev environment first');
  console.log('   - Rotate keys every 90-180 days');
  console.log('   - Document all rotations in security audit logs');
  console.log('   - Use different keys per environment');
  console.log('   - Store keys in secrets management system\n');

  console.log('📌 Support:');
  console.log('   - Documentation: docs/guides/encryption.md');
  console.log('   - Scripts README: apps/stonkss-api/src/scripts/README.md');
  console.log('   - Test encryption: npm run encryption:test\n');

  console.log('='.repeat(70) + '\n');
  console.log('🎉 Ready to start? Begin with Step 1!\n');
}

if (require.main === module) {
  main().catch(console.error);
}

export { rotationSteps, printStep };
