# API Key Encryption Guide

## Overview

Stonkss AI uses AES-256-GCM encryption to protect sensitive data like API keys at rest in the database. This guide explains how to use the encryption transformer in your TypeORM entities.

## Table of Contents

- [Setup](#setup)
- [Using the Encryption Transformer](#using-the-encryption-transformer)
- [How It Works](#how-it-works)
- [Security Considerations](#security-considerations)
- [Testing Encryption](#testing-encryption)
- [Troubleshooting](#troubleshooting)
- [Key Rotation](#key-rotation)

## Setup

### 1. Environment Configuration

Generate and add an `ENCRYPTION_KEY` to your `.env` file:

```bash
# Option 1: Use the helper script (recommended)
npm run encryption:generate-key

# Option 2: Generate manually with Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Add the generated key to .env file
ENCRYPTION_KEY=64f7794ae9bf7271db62417be205a24b701dca09973ff0846e4fff4b0e82d3a8
```

**⚠️ Important**: 
- The encryption key must be at least 32 characters long (64 hex characters)
- Store this key securely (use secrets management in production)
- **Never commit the `.env` file to version control**
- Changing this key will make all existing encrypted data unreadable
- Use different keys for different environments (dev, staging, prod)

### 2. Verify Setup

The encryption utilities are located in:
- `src/common/utils/encryption.util.ts` - Core encryption logic
- `src/common/utils/encrypted-column.transformer.ts` - TypeORM transformer
- `src/scripts/generate-encryption-key.ts` - Key generation helper
- `src/scripts/rotate-encryption-key.ts` - Key rotation script

## Using the Encryption Transformer

### Basic Usage

To encrypt a column in your entity, import and apply the `EncryptedColumnTransformer`:

```typescript
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { EncryptedColumnTransformer } from '../../common/utils/encrypted-column.transformer';

@Entity('user_api_keys')
export class UserApiKey {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ 
    name: 'api_key', 
    type: 'text',
    transformer: EncryptedColumnTransformer  // ✅ Add this line
  })
  apiKey!: string;

  @Column()
  provider!: string;
}
```

### What Gets Encrypted

The transformer automatically:
- **Encrypts** data when saving to the database (`INSERT` or `UPDATE`)
- **Decrypts** data when reading from the database (`SELECT`)
- Handles `null` and `undefined` values gracefully
- Provides backward compatibility for unencrypted legacy data

### Example: Saving an API Key

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserApiKey } from './entities/user-api-key.entity';

@Injectable()
export class UserApiKeyService {
  constructor(
    @InjectRepository(UserApiKey)
    private readonly userApiKeyRepository: Repository<UserApiKey>,
  ) {}

  async saveApiKey(userId: string, provider: string, apiKey: string): Promise<UserApiKey> {
    // Create entity with plaintext API key
    const userApiKey = this.userApiKeyRepository.create({
      userId,
      provider,
      apiKey: 'sk-proj-1234567890abcdef',  // Plaintext in code
    });

    // TypeORM automatically encrypts before saving to database
    const saved = await this.userApiKeyRepository.save(userApiKey);
    
    // Returns decrypted value for use in application
    console.log(saved.apiKey); // 'sk-proj-1234567890abcdef'
    
    return saved;
  }

  async getApiKey(id: string): Promise<string | null> {
    const userApiKey = await this.userApiKeyRepository.findOne({ where: { id } });
    
    // TypeORM automatically decrypts when loading from database
    return userApiKey?.apiKey ?? null;  // Returns plaintext
  }
}
```

### Example: OAuth Tokens (IntegrationToken)

For OAuth integrations, both `accessToken` and `refreshToken` are automatically encrypted:

```typescript
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { EncryptedColumnTransformer } from '../../common/utils/encrypted-column.transformer';

@Entity('integration_tokens')
export class IntegrationToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  provider!: string;

  @Column({ 
    type: 'text',
    transformer: EncryptedColumnTransformer  // ✅ Encrypted at rest
  })
  accessToken!: string;

  @Column({ 
    type: 'text',
    transformer: EncryptedColumnTransformer  // ✅ Encrypted at rest
  })
  refreshToken!: string;
}
```

Both fields work transparently in your service layer:

```typescript
// Tokens are plaintext in your code
const token = await integrationTokenRepo.save({
  provider: 'schwab',
  accessToken: 'eyJhbGciOi...',  // Plaintext
  refreshToken: 'def50200...',   // Plaintext
});

// Automatically encrypted in database
// Automatically decrypted when reading
console.log(token.accessToken);  // 'eyJhbGciOi...'
```

## How It Works

### Encryption Algorithm

- **Algorithm**: AES-256-GCM (Galois/Counter Mode)
- **Key Derivation**: scrypt with random 32-byte salt
- **IV (Initialization Vector)**: Random 16-byte value per encryption
- **Authentication**: 16-byte auth tag to prevent tampering

### Storage Format

Encrypted data is stored in the database as a colon-separated hex string:

```
salt:iv:authTag:encryptedData
```

Example:
```
a1b2c3d4...e5f6:0011223344556677:8899aabbccddeeff:fedcba9876543210...
```

### Encryption Flow

```
┌─────────────────────┐
│ Application Code    │
│ apiKey = "sk-..."   │
└──────────┬──────────┘
           │ Plaintext
           ▼
┌─────────────────────┐
│ TypeORM Transformer │
│ EncryptedColumn     │
│ .to() method        │
└──────────┬──────────┘
           │ Encrypts
           ▼
┌─────────────────────┐
│ PostgreSQL Database │
│ salt:iv:tag:data    │
└─────────────────────┘
```

### Decryption Flow

```
┌─────────────────────┐
│ PostgreSQL Database │
│ salt:iv:tag:data    │
└──────────┬──────────┘
           │ Encrypted
           ▼
┌─────────────────────┐
│ TypeORM Transformer │
│ EncryptedColumn     │
│ .from() method      │
└──────────┬──────────┘
           │ Decrypts
           ▼
┌─────────────────────┐
│ Application Code    │
│ apiKey = "sk-..."   │
└─────────────────────┘
```

## Security Considerations

### What Is Protected

✅ **Data at Rest**: API keys are encrypted in the database
✅ **Tampering Detection**: Auth tags prevent modification
✅ **Unique Encryption**: Each value uses unique salt and IV

### What Is NOT Protected

❌ **Data in Transit**: Use TLS/HTTPS for network security
❌ **Data in Memory**: Keys are decrypted in application memory
❌ **Database Backups**: Encrypted data is in backups (still need encryption key)
❌ **Application Logs**: Never log decrypted API keys

### Best Practices

1. **Key Management**
   - Store `ENCRYPTION_KEY` in secure secrets management (AWS Secrets Manager, HashiCorp Vault, etc.)
   - Use different keys per environment (dev, staging, prod)
   - Rotate keys periodically (see [Key Rotation](#key-rotation))

2. **Access Control**
   - Limit database access to necessary services only
   - Use read-only database users where possible
   - Enable database audit logging

3. **Monitoring**
   - Log encryption/decryption failures
   - Alert on repeated decryption errors (may indicate attacks)
   - Monitor for unusual API key access patterns

4. **Code Security**
   - Never log decrypted API keys
   - Clear sensitive data from memory after use
   - Use prepared statements to prevent SQL injection

## Testing Encryption

### Automated Testing Script (Recommended)

We provide a comprehensive end-to-end test script:

```bash
# Run the automated test
npm run encryption:test
```

**The test script will:**
1. ✅ Verify ENCRYPTION_KEY is set
2. ✅ Create a test API key with plaintext value
3. ✅ Save to database (should encrypt automatically)
4. ✅ Verify database storage is encrypted (salt:iv:tag:data format)
5. ✅ Verify database doesn't contain plaintext
6. ✅ Load from database (should decrypt automatically)
7. ✅ Verify decrypted value matches original
8. ✅ Test update cycle (re-encryption on save)
9. ✅ Clean up test data

**Example Output:**
```
============================================================
ENCRYPTION END-TO-END TEST
============================================================

✅ ENCRYPTION_KEY found in environment

🔌 Connecting to database...
✅ Database connected

📝 Test 1: Create and save API key
   Plaintext: sk-test-a1b2c3d4...
   ✅ Saved with ID: 12345678-1234-1234-1234-123456789012
   ✅ Returned value matches plaintext

📖 Test 2: Check database storage format
   Encrypted: f3a2b1c0d9e8...
   ✅ Format is salt:iv:authTag:encryptedData
   ✅ Salt length: 32 bytes
   ✅ IV length: 16 bytes
   ✅ Auth tag length: 16 bytes
   ✅ Database does not contain plaintext

🔍 Test 3: Load and decrypt from database
   Decrypted: sk-test-a1b2c3d4...
   ✅ Decrypted value matches original plaintext

🔄 Test 4: Update and re-encrypt
   Updated to: sk-updated-f9e8d7c6...
   ✅ Update and re-encryption successful

============================================================
🎉 ALL TESTS PASSED!
============================================================
✅ Encryption on save: Working
✅ Database storage: Encrypted
✅ Decryption on load: Working
✅ Update cycle: Working
✅ Format validation: Passed
============================================================
```

### Manual Testing

```bash
# 1. Start your application
npm run start:stonkss-api

# 2. Create a user API key via GraphQL or REST API
# The API key will be automatically encrypted

# 3. Check the database to verify encryption
psql -U postgres -d stonkss_db
SELECT id, provider, api_key FROM user_api_keys;

# You should see encrypted format: salt:iv:tag:data
# Example: a1b2c3d4e5f6...
```

### Custom Programmatic Testing

You can create your own test script based on our template:

```typescript
// custom-test-encryption.ts
import { DataSource } from 'typeorm';
import { UserApiKey } from './src/users/entities/user-api-key.entity';
import { getDataSourceConfig } from './src/config/database.config';

async function testEncryption() {
  const dataSource = new DataSource(getDataSourceConfig());
  await dataSource.initialize();

  const repository = dataSource.getRepository(UserApiKey);

  // Create test API key
  const testKey = 'sk-test-1234567890abcdef';
  const apiKey = repository.create({
    userId: 'test-user-id',
    provider: 'OPENAI',
    apiKey: testKey,
  });

  // Save and verify encryption
  const saved = await repository.save(apiKey);
  console.log('✅ Saved API key:', saved.apiKey === testKey ? 'PASS' : 'FAIL');

  // Load and verify decryption
  const loaded = await repository.findOne({ where: { id: saved.id } });
  console.log('✅ Loaded API key:', loaded?.apiKey === testKey ? 'PASS' : 'FAIL');

  // Check database storage is encrypted
  const raw = await dataSource.query(
    'SELECT api_key FROM user_api_keys WHERE id = $1',
    [saved.id]
  );
  const isEncrypted = raw[0].api_key.includes(':'); // Has salt:iv:tag:data format
  console.log('✅ Database encrypted:', isEncrypted ? 'PASS' : 'FAIL');

  // Cleanup
  await repository.delete(saved.id);
  await dataSource.destroy();
}

testEncryption().catch(console.error);
```

Run the test:
```bash
npx ts-node apps/stonkss-api/test-encryption.ts
```

## Troubleshooting

### Error: "ENCRYPTION_KEY environment variable is not set"

**Cause**: Missing `ENCRYPTION_KEY` in `.env` file

**Solution**:
```bash
# Generate key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Add to .env
echo "ENCRYPTION_KEY=<generated-key>" >> .env
```

### Error: "Failed to decrypt value"

**Causes**:
1. `ENCRYPTION_KEY` changed after data was encrypted
2. Database value was manually modified
3. Corrupted data

**Solutions**:
1. Restore correct `ENCRYPTION_KEY` from backup
2. Check database for manual modifications
3. If using key rotation, ensure old keys are accessible
4. For corrupted data, you may need to re-enter API keys

### Warning: "Attempting to decrypt a value that does not appear to be encrypted"

**Cause**: Legacy data exists that was saved before encryption was enabled

**Solution**: This is expected during migration. The transformer handles this gracefully:
- Unencrypted data is returned as-is on read
- On next save, it will be encrypted automatically
- To force encryption of all existing data, run a migration script

### Performance Issues

**Symptom**: Slow database queries on encrypted columns

**Solutions**:
1. **Don't encrypt unnecessarily**: Only encrypt sensitive fields
2. **Don't search on encrypted columns**: Use indexed, non-encrypted fields for searches
3. **Cache decrypted values**: If reading frequently, cache in memory (securely)
4. **Batch operations**: Process multiple records together to reduce overhead

## Key Rotation

### When to Rotate Keys

- **Periodic rotation**: Every 90-180 days (industry standard)
- **Security incident**: Immediately if key may be compromised
- **Personnel changes**: When staff with key access leave
- **Compliance requirements**: As required by your security policy

### Zero-Downtime Rotation (Recommended) ⭐

We support **dual-key encryption** for zero-downtime key rotation. This is the industry-standard approach used by AWS, Google Cloud, and other major platforms.

#### How Dual-Key Works

1. **ENCRYPTION_KEY** - Current key used for encryption
2. **ENCRYPTION_KEY_OLD** - Previous key (optional, only during rotation)
3. **Encryption** - Always uses ENCRYPTION_KEY
4. **Decryption** - Tries ENCRYPTION_KEY first, falls back to ENCRYPTION_KEY_OLD
5. **Lazy Migration** - On next save, data re-encrypts with new key

#### Step-by-Step Zero-Downtime Rotation

```bash
# Run the interactive guide
npm run encryption:rotate-key
```

The guide will walk you through:
1. Generating a new key
2. Updating .env with both keys
3. Deploying the configuration  
4. Monitoring lazy migration
5. Removing the old key after migration

**Full Process:**

```bash
# 1. Generate new key
npm run encryption:generate-key
# Output: a1b2c3d4e5f6...

# 2. Update .env file
# BEFORE:
#   ENCRYPTION_KEY=old-key-here

# AFTER:
#   ENCRYPTION_KEY=new-key-here           # New key
#   ENCRYPTION_KEY_OLD=old-key-here       # Old key

# 3. Deploy updated .env to all instances
# No restart required! Zero downtime!

# 4. Force re-encrypt all data (recommended)
npm run encryption:force-reencrypt

# This completes migration in minutes instead of waiting weeks/months
# for lazy migration (API keys rarely get updated)

# Preview first:
npm run encryption:force-reencrypt -- --dry-run

# 5. Verify migration complete
# Should see no "ENCRYPTION_KEY_OLD" warnings in logs

# 6. After confirming migration (wait 7+ days for safety)
# Remove ENCRYPTION_KEY_OLD from .env and deploy
```

**The script will:**
1. ✅ Prompt for old and new encryption keys
2. ✅ Validate both keys are correct format
3. ✅ Decrypt all records with old key
4. ✅ Re-encrypt all records with new key
5. ✅ Validate all data was rotated correctly
6. ✅ Provide detailed success/failure report
7. ✅ Give clear next steps

**Safety Features:**
- Interactive prompts with confirmation at each step
- Validates encryption key format before proceeding
- Decrypts all data before re-encrypting (verifies old key works)
- Validates rotation by re-reading and decrypting with new key
- Detailed error reporting with record IDs
- Rollback instructions if errors occur
- Does NOT modify .env file (manual step for safety)

**Example Output:**
```
============================================================
ENCRYPTION KEY ROTATION SCRIPT
============================================================

⚠️  WARNING: This script will re-encrypt all sensitive data
⚠️  PREREQUISITES:
   - Database backup completed
   - No other processes accessing encrypted data
   - Both old and new encryption keys ready

Do you want to proceed? (yes/no): yes

📝 Enter the OLD encryption key (currently in use):
Old Key: ************************************************************
✅ Old Key validation passed (64 characters)

📝 Enter the NEW encryption key:
New Key: ************************************************************
✅ New Key validation passed (64 characters)
✅ Keys are different

🔌 Connecting to database...
✅ Database connected

📖 Step 1: Decrypting all records with old key...
   Found 15 records to decrypt
   ✓ Decrypted record 12345678...
   ✓ Decrypted record 87654321...
   ... (13 more)
✅ Successfully decrypted 15 records

Ready to re-encrypt 15 records with new key. Proceed? (yes/no): yes

🔐 Step 2: Re-encrypting all records with new key...
   ✓ Re-encrypted record 12345678...
   ✓ Re-encrypted record 87654321...
   ... (13 more)
✅ Re-encryption complete: 15/15 successful

🔍 Step 3: Validating rotation...
   ✓ Validated record 12345678...
   ✓ Validated record 87654321...
   ... (13 more)
✅ All 15 records validated successfully

============================================================
KEY ROTATION SUMMARY
============================================================
Total Records:         15
Successful Rotations:  15
Failed Rotations:      0
Validation:            ✅ PASSED
============================================================

🎉 KEY ROTATION COMPLETED SUCCESSFULLY!

📋 NEXT STEPS:
   1. Update ENCRYPTION_KEY in your .env file with the new key
   2. Update ENCRYPTION_KEY in production secrets manager
   3. Restart all application instances
   4. Verify application can read encrypted data
   5. Keep old key in secure backup for 30 days
   6. Securely destroy old key after verification period
```

### Force Re-encryption (Completing Migration)

After deploying dual-key configuration, use the force re-encryption script to complete migration quickly:

```bash
# Preview what will be updated
npm run encryption:force-reencrypt -- --dry-run

# Re-encrypt all data with current key
npm run encryption:force-reencrypt

# Verbose output with progress per record
npm run encryption:force-reencrypt -- --verbose
```

**Why Use Force Re-encryption:**
- **API keys are rarely updated** - lazy migration could take months or never complete
- **Complete migration in minutes** instead of waiting weeks
- **Verify all data can be decrypted** before removing old key
- **Required before removing ENCRYPTION_KEY_OLD** from configuration

**What It Does:**
1. Processes all encrypted entities (UserApiKey, IntegrationToken)
2. Loads all encrypted records from each entity
3. Decrypts using current key or old key (whichever works)
4. Re-saves each record (triggers re-encryption with current key)
5. Reports statistics: total, already migrated, newly encrypted, failed

**Example Output:**
```
============================================================
FORCE RE-ENCRYPTION SCRIPT
============================================================

🔌 Connecting to database...
✅ Database connected

📖 Loading UserApiKey records...
   Found 150 UserApiKey records
🔐 Processing UserApiKey records...
   Progress: 150/150 (100%)
   UserApiKey: 150 processed, 120 re-encrypted, 30 already new key

📖 Loading IntegrationToken records...
   Found 45 IntegrationToken records
🔐 Processing IntegrationToken records...
   Progress: 45/45 (100%)
   IntegrationToken: 45 processed, 40 re-encrypted, 5 already new key

============================================================
RE-ENCRYPTION SUMMARY
============================================================
Total Records:           195
Already New Key:         35
Re-encrypted:            160
Failed:                  0
============================================================

🎉 RE-ENCRYPTION COMPLETED SUCCESSFULLY!

📋 NEXT STEPS:
   1. Verify application is working correctly
   2. Monitor logs - should see no more "ENCRYPTION_KEY_OLD" warnings
   3. Wait 7 days to ensure no issues
   4. Remove ENCRYPTION_KEY_OLD from .env
   5. Deploy updated configuration
```

**Safety Features:**
- Does NOT modify plaintext values
- Only updates encryption format
- Can be interrupted and resumed
- Can be run multiple times (idempotent)
- Dry-run mode to preview changes

**Options:**
- `--dry-run` - Preview without making changes
- `--verbose` - Show progress for each record
- `--batch-size=N` - Process N records at a time

## Rotation Checklist

**Pre-Rotation:**
- [ ] Generate new encryption key: `npm run encryption:generate-key`
- [ ] Test rotation in staging/dev environment first
- [ ] Schedule maintenance window (recommended for production)
- [ ] **Create database backup** (critical - don't skip!)
- [ ] Verify old encryption key is accessible
- [ ] Ensure no active processes are modifying encrypted data
- [ ] Notify team of planned rotation

**During Rotation:**
- [ ] Run rotation script: `npm run encryption:rotate-key`
- [ ] Provide old encryption key when prompted
- [ ] Provide new encryption key when prompted
- [ ] Confirm at each interactive prompt
- [ ] Monitor script output for errors
- [ ] **Wait for "KEY ROTATION COMPLETED SUCCESSFULLY" message**
- [ ] Review rotation summary statistics

**Post-Rotation:**
- [ ] Update `ENCRYPTION_KEY` in `.env` file with new key
- [ ] Update `ENCRYPTION_KEY` in production secrets manager (AWS, Vault, etc.)
- [ ] Update `ENCRYPTION_KEY` in all environments (staging, prod)
- [ ] Restart all application instances
- [ ] Verify application can read encrypted data
- [ ] Test key API endpoints to confirm functionality
- [ ] Store old key in secure backup for 30-90 days (rollback safety)
- [ ] Document rotation in security audit logs
- [ ] Securely destroy old key after verification period

**If Rotation Fails:**
- [ ] **DO NOT update ENCRYPTION_KEY in .env**
- [ ] Review error messages from script output
- [ ] Restore database from backup if data corrupted
- [ ] Fix issues identified in error messages
- [ ] Retry rotation after fixes

## When to Use Encryption

### ✅ DO Encrypt

- API keys (OpenAI, Finnhub, Stripe, etc.)
- OAuth client secrets
- Service account credentials
- Personal identification numbers (SSN, passport, etc.)
- Payment card details (if storing - prefer tokenization)
- Health information (HIPAA compliance)
- Financial account details

### ❌ DON'T Encrypt

- OAuth access tokens (use `IntegrationToken` table - these expire quickly)
- User IDs or non-sensitive identifiers
- Searchable fields (usernames, emails - use hashing if needed)
- Audit logs (may need to be readable for compliance)
- Data that requires range queries or sorting
- Frequently accessed, non-sensitive data (performance impact)

## Related Documentation

- [User API Keys vs Integration Tokens](../architecture/api-keys-vs-oauth-tokens.md) - Understanding the two-table strategy
- [Database Migrations](../migrations/README.md) - How to create migrations for encrypted columns
- [Security Best Practices](../architecture/security.md) - Overall application security

## Support

If you encounter issues with encryption:

1. Check this documentation first
2. Review the [Troubleshooting](#troubleshooting) section
3. Check application logs for specific error messages
4. Create an issue on GitHub with error details

---

**Last Updated**: October 12, 2025  
**Maintainer**: Stonkss AI Development Team
