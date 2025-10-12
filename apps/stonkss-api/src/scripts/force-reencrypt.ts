#!/usr/bin/env ts-node
import * as dotenv from 'dotenv';
import { DataSource, Repository } from 'typeorm';
import { getDataSourceConfig } from '../config/database.config';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { IntegrationToken } from '../integrations/entities/integration-token.entity';

// Load environment variables from .env file
dotenv.config();

/**
 * Force Re-encryption Script
 *
 * This script forces re-encryption of ALL encrypted data with the current ENCRYPTION_KEY.
 * Use this after deploying dual-key configuration to complete the migration quickly.
 *
 * **WHEN TO USE**:
 * - After deploying ENCRYPTION_KEY + ENCRYPTION_KEY_OLD configuration
 * - To speed up lazy migration (instead of waiting weeks/months)
 * - Before removing ENCRYPTION_KEY_OLD from configuration
 *
 * **HOW IT WORKS**:
 * 1. Loads all encrypted records (decrypts with current or old key)
 * 2. Saves each record without modification
 * 3. TypeORM automatically re-encrypts with current ENCRYPTION_KEY
 * 4. Old key is no longer needed for that record
 *
 * **PREREQUISITES**:
 * - ENCRYPTION_KEY set in .env (new key)
 * - ENCRYPTION_KEY_OLD set in .env (old key)
 * - Both keys deployed to production
 * - Application running with dual-key support
 *
 * **SAFETY**:
 * - Does NOT modify plaintext values
 * - Only updates encryption format
 * - Can be run multiple times safely
 * - Can be interrupted and resumed
 *
 * **USAGE**:
 * ```bash
 * # Dry run (see what would be updated)
 * npm run encryption:force-reencrypt -- --dry-run
 *
 * # Actually re-encrypt all data
 * npm run encryption:force-reencrypt
 *
 * # Re-encrypt with progress details
 * npm run encryption:force-reencrypt -- --verbose
 * ```
 */

interface ReencryptionStats {
  totalRecords: number;
  alreadyNewKey: number;
  reencrypted: number;
  failed: number;
  errors: Array<{ id: string; error: string }>;
}

interface CommandLineArgs {
  dryRun: boolean;
  verbose: boolean;
  batchSize: number;
}

/**
 * Parses command line arguments for the force re-encryption script.
 *
 * @returns Configuration object with parsed command line options
 *
 * @example
 * ```bash
 * npm run encryption:force-reencrypt -- --dry-run --verbose --batch-size=50
 * ```
 */
function parseArgs(): CommandLineArgs {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    batchSize: parseInt(
      args.find((arg) => arg.startsWith('--batch-size='))?.split('=')[1] || '100',
    ),
  };
}

/**
 * Validates that required encryption keys are configured in environment.
 *
 * @throws {Error} If ENCRYPTION_KEY is not set
 * @remarks
 * - ENCRYPTION_KEY is required for re-encryption
 * - ENCRYPTION_KEY_OLD is optional but recommended during key rotation
 * - Warns if OLD key is missing (script will have limited effect)
 */
function validateConfiguration(): void {
  if (!process.env.ENCRYPTION_KEY) {
    throw new Error(
      '❌ ENCRYPTION_KEY not set. This script requires the new encryption key to be configured.',
    );
  }

  if (!process.env.ENCRYPTION_KEY_OLD) {
    console.warn(
      '⚠️  ENCRYPTION_KEY_OLD not set. This script works best during key rotation.\n' +
        '   If all data is already encrypted with ENCRYPTION_KEY, this script will have no effect.\n',
    );
  }
}

/**
 * Detects if a record was encrypted with the old encryption key by intercepting
 * console output during decryption.
 *
 * @param record - The record to check (UserApiKey or IntegrationToken)
 * @param accessFn - Function that accesses encrypted fields to trigger decryption
 * @returns true if the record was decrypted using ENCRYPTION_KEY_OLD, false otherwise
 *
 * @remarks
 * This function works by temporarily hijacking console.log to detect when
 * EncryptionUtil.decrypt() logs "Decrypted with ENCRYPTION_KEY_OLD".
 * The console is always restored in the finally block.
 *
 * @example
 * ```typescript
 * const needsRotation = wasEncryptedWithOldKey(apiKeyRecord, (r) => r.apiKey);
 * if (needsRotation) {
 *   console.log('This record needs re-encryption');
 * }
 * ```
 */
function wasEncryptedWithOldKey<T>(record: T, accessFn: (record: T) => void): boolean {
  let usedOldKey = false;
  const originalLog = console.log;

  console.log = (...args: unknown[]) => {
    const message = args.join(' ');
    if (message.includes('Decrypted with ENCRYPTION_KEY_OLD')) {
      usedOldKey = true;
    }
  };

  try {
    accessFn(record);
    return usedOldKey;
  } finally {
    console.log = originalLog;
  }
}

/**
 * Displays progress information during batch processing.
 *
 * @param recordNum - Current record number (1-indexed)
 * @param total - Total number of records
 * @param verbose - Whether to show verbose output
 */
function displayProgress(recordNum: number, total: number, verbose: boolean): void {
  if (verbose || recordNum % 10 === 0 || recordNum === total) {
    const percentage = Math.round((recordNum / total) * 100);
    console.log(`   Progress: ${recordNum}/${total} (${percentage}%)`);
  }
}

/**
 * Displays summary statistics and error details after processing.
 *
 * @param stats - Statistics object containing results
 */
function displaySummary(stats: ReencryptionStats): void {
  console.log('\n' + '='.repeat(70));
  console.log('RE-ENCRYPTION SUMMARY');
  console.log('='.repeat(70));
  console.log(`Total Records:           ${stats.totalRecords}`);
  console.log(`Already New Key:         ${stats.alreadyNewKey}`);
  console.log(`Re-encrypted:            ${stats.reencrypted}`);
  console.log(`Failed:                  ${stats.failed}`);
  console.log('='.repeat(70) + '\n');

  if (stats.errors.length > 0) {
    console.log('❌ ERRORS:\n');
    stats.errors.forEach((error) => {
      console.log(`   ${error.id}: ${error.error}`);
    });
    console.log();
  }
}

/**
 * Displays next steps and recommendations based on operation results.
 *
 * @param stats - Statistics object containing results
 * @param args - Command-line arguments
 */
function displayNextSteps(stats: ReencryptionStats, args: CommandLineArgs): void {
  if (args.dryRun) {
    console.log('ℹ️  DRY RUN COMPLETE - No changes were made');
    console.log('   Run without --dry-run to actually re-encrypt data\n');
  } else if (stats.failed === 0) {
    console.log('🎉 RE-ENCRYPTION COMPLETED SUCCESSFULLY!\n');

    if (stats.reencrypted > 0) {
      console.log('📋 NEXT STEPS:');
      console.log('   1. Verify application is working correctly');
      console.log('   2. Monitor logs - should see no more "ENCRYPTION_KEY_OLD" warnings');
      console.log('   3. Wait 7 days to ensure no issues');
      console.log('   4. Remove ENCRYPTION_KEY_OLD from .env');
      console.log('   5. Deploy updated configuration');
      console.log('   6. Keep old key in secure archive for 30 days\n');
    } else {
      console.log('ℹ️  All records already encrypted with current key');
      console.log('   ENCRYPTION_KEY_OLD can be safely removed\n');
    }
  } else {
    console.log('⚠️  RE-ENCRYPTION COMPLETED WITH ERRORS');
    console.log('   Review errors above and retry failed records\n');
  }
}

/**
 * Processes a single record for re-encryption.
 *
 * @param record - The record to process (with id property)
 * @param recordNum - Current record number (1-indexed)
 * @param stats - Statistics object to update
 * @param repository - TypeORM repository for saving
 * @param args - Command-line arguments
 * @param accessFn - Function that accesses encrypted fields to trigger decryption check
 *
 * @remarks
 * - Checks if record needs re-encryption using wasEncryptedWithOldKey()
 * - In dry-run mode, only simulates re-encryption
 * - In normal mode, saves record to trigger transformer re-encryption
 * - Updates stats object with results
 * - Logs progress based on verbose flag
 */
async function processRecord<T extends { id: string }>(
  record: T,
  recordNum: number,
  stats: ReencryptionStats,
  repository: Repository<T>,
  args: CommandLineArgs,
  accessFn: (record: T) => void,
): Promise<void> {
  const needsReencryption = wasEncryptedWithOldKey(record, accessFn);
  const shortId = record.id.substring(0, 8);

  if (!needsReencryption) {
    stats.alreadyNewKey++;
    if (args.verbose) {
      console.log(
        `   [${recordNum}/${stats.totalRecords}] ✓ ${shortId}... - Already using new key`,
      );
    }
    return;
  }

  if (args.dryRun) {
    stats.reencrypted++;
    console.log(
      `   [${recordNum}/${stats.totalRecords}] 🔄 ${shortId}... - Would re-encrypt (dry run)`,
    );
  } else {
    await repository.save(record);
    stats.reencrypted++;

    if (args.verbose) {
      console.log(
        `   [${recordNum}/${stats.totalRecords}] ✅ ${shortId}... - Re-encrypted successfully`,
      );
    } else {
      displayProgress(recordNum, stats.totalRecords, args.verbose);
    }
  }
}

/**
 * Processes all records of a specific entity type for re-encryption.
 *
 * @param dataSource - Active database connection
 * @param entityClass - Entity class to process
 * @param entityName - Display name for the entity type
 * @param accessFn - Function to access encrypted fields
 * @param stats - Statistics object to update
 * @param args - Command-line arguments
 */
async function processEntityType<T extends { id: string }>(
  dataSource: DataSource,
  entityClass: new () => T,
  entityName: string,
  accessFn: (record: T) => void,
  stats: ReencryptionStats,
  args: CommandLineArgs,
): Promise<void> {
  const repository = dataSource.getRepository(entityClass);

  console.log(`\n📖 Loading ${entityName} records...`);
  const allRecords = await repository.find();
  const recordCount = allRecords.length;
  console.log(`   Found ${recordCount} ${entityName} record${recordCount !== 1 ? 's' : ''}`);

  if (recordCount === 0) {
    return;
  }

  console.log(`🔐 Processing ${entityName} records...\n`);
  const startingTotal = stats.totalRecords;

  for (let i = 0; i < allRecords.length; i++) {
    const record = allRecords[i];
    const recordNum = i + 1;
    stats.totalRecords++;

    try {
      await processRecord(record, recordNum, stats, repository, args, accessFn);
    } catch (error) {
      stats.failed++;
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      stats.errors.push({ id: record.id, error: errorMsg });
      console.error(
        `   [${recordNum}/${recordCount}] ❌ ${record.id.substring(0, 8)}... - Failed: ${errorMsg}`,
      );
    }
  }

  console.log(
    `   ${entityName}: ${stats.totalRecords - startingTotal} processed, ` +
      `${stats.reencrypted} re-encrypted, ${stats.alreadyNewKey} already new key\n`,
  );
}

/**
 * Forces re-encryption of all encrypted records in the database.
 *
 * @param args - Command-line arguments controlling execution
 * @returns Statistics about the re-encryption operation
 *
 * @throws {Error} If database connection fails or configuration is invalid
 *
 * @remarks
 * This function:
 * 1. Validates encryption key configuration
 * 2. Connects to the database
 * 3. Processes UserApiKey records (apiKey field)
 * 4. Processes IntegrationToken records (accessToken and refreshToken fields)
 * 5. Displays summary statistics
 *
 * Records encrypted with ENCRYPTION_KEY_OLD are detected and re-encrypted
 * with ENCRYPTION_KEY. Records already using the new key are skipped.
 *
 * @example
 * ```typescript
 * const args = parseArgs();
 * const stats = await forceReencryptAll(args);
 * console.log(`Re-encrypted ${stats.reencrypted} records`);
 * ```
 */
async function forceReencryptAll(args: CommandLineArgs): Promise<ReencryptionStats> {
  console.log('\n' + '='.repeat(70));
  console.log('FORCE RE-ENCRYPTION SCRIPT');
  console.log('='.repeat(70) + '\n');

  if (args.dryRun) {
    console.log('🔍 DRY RUN MODE - No changes will be made\n');
  }

  validateConfiguration();

  console.log('🔌 Connecting to database...');
  const dataSource = new DataSource(getDataSourceConfig());
  await dataSource.initialize();
  console.log('✅ Database connected\n');

  const stats: ReencryptionStats = {
    totalRecords: 0,
    alreadyNewKey: 0,
    reencrypted: 0,
    failed: 0,
    errors: [],
  };

  try {
    await processEntityType(
      dataSource,
      UserApiKey,
      'UserApiKey',
      (record: UserApiKey) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _ = record.apiKey;
      },
      stats,
      args,
    );

    await processEntityType(
      dataSource,
      IntegrationToken,
      'IntegrationToken',
      (record: IntegrationToken) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _a = record.accessToken;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _r = record.refreshToken;
      },
      stats,
      args,
    );

    displaySummary(stats);
    displayNextSteps(stats, args);
  } catch (error) {
    console.error('\n❌ FATAL ERROR:');
    console.error(error instanceof Error ? error.message : 'Unknown error');
    console.error('\n📋 TROUBLESHOOTING:');
    console.error('   1. Verify ENCRYPTION_KEY is set correctly');
    console.error('   2. Verify ENCRYPTION_KEY_OLD is set (if during rotation)');
    console.error('   3. Check database connectivity');
    console.error('   4. Review error message above\n');
    throw error;
  } finally {
    await dataSource.destroy();
    console.log('🔌 Database connection closed\n');
  }

  return stats;
}

/**
 * Main entry point for the force re-encryption script.
 *
 * Parses command-line arguments, displays configuration, executes the
 * re-encryption process, and exits with appropriate status code.
 *
 * @throws {Error} If configuration is invalid or database connection fails
 *
 * @remarks
 * Exit codes:
 * - 0: Success (all records processed without errors)
 * - 1: Failure (one or more records failed to re-encrypt)
 */
async function main(): Promise<void> {
  const args = parseArgs();

  console.log('Configuration:');
  console.log(`   Dry Run:     ${args.dryRun ? 'Yes' : 'No'}`);
  console.log(`   Verbose:     ${args.verbose ? 'Yes' : 'No'}`);
  console.log(`   Batch Size:  ${args.batchSize}`);

  const stats = await forceReencryptAll(args);

  if (stats.failed > 0) {
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { forceReencryptAll, parseArgs };
