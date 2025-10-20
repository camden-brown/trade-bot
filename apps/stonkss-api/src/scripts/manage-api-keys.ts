import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as readline from 'readline';
import { getDataSourceConfig } from '../config/database.config';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { OAuthProvider } from '../oauth/enums/oauth-provider.enum';

/**
 * CLI tool for managing user API keys
 *
 * Usage:
 *   npm run manage-api-keys
 *
 * Features:
 *   - Add new API keys for users
 *   - List existing API keys
 *   - Delete API keys
 *   - Validate API keys
 */

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * Prompts the user for input
 */
function prompt(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

/**
 * Providers that require two API keys (dual-key authentication)
 */
const DUAL_KEY_PROVIDERS = [OAuthProvider.ALPACA];

/**
 * Check if a provider requires two API keys
 */
function isDualKeyProvider(provider: OAuthProvider): boolean {
  return DUAL_KEY_PROVIDERS.includes(provider);
}

/**
 * Get the display name for the primary key based on provider
 */
function getPrimaryKeyName(provider: OAuthProvider): string {
  switch (provider) {
    case OAuthProvider.ALPACA:
      return 'API Key ID';
    default:
      return 'API Key';
  }
}

/**
 * Get the display name for the secondary key based on provider
 */
function getSecondaryKeyName(provider: OAuthProvider): string {
  switch (provider) {
    case OAuthProvider.ALPACA:
      return 'API Secret';
    default:
      return 'Secondary API Key';
  }
}

/**
 * Displays the main menu
 */
function displayMenu(): void {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║     API Key Management Tool           ║');
  console.log('╚════════════════════════════════════════╝\n');
  console.log('1. Add API Key');
  console.log('2. List API Keys');
  console.log('3. Delete API Key');
  console.log('4. Validate API Key');
  console.log('5. Exit\n');
}

/**
 * Displays available providers
 */
function displayProviders(): void {
  console.log('\nAvailable Providers:');
  const providers = [
    OAuthProvider.OPENAI,
    OAuthProvider.ANTHROPIC,
    OAuthProvider.ALPACA,
    OAuthProvider.GROK,
    OAuthProvider.GOOGLE,
    OAuthProvider.SCHWAB,
    OAuthProvider.FINNHUB,
  ];
  providers.forEach((provider, index) => {
    console.log(`${index + 1}. ${provider}`);
  });
  console.log('');
}

/**
 * Gets provider from user selection
 */
async function selectProvider(): Promise<OAuthProvider> {
  displayProviders();
  const selection = await prompt('Select provider (number): ');
  const providers = [
    OAuthProvider.OPENAI,
    OAuthProvider.ANTHROPIC,
    OAuthProvider.ALPACA,
    OAuthProvider.GROK,
    OAuthProvider.GOOGLE,
    OAuthProvider.SCHWAB,
    OAuthProvider.FINNHUB,
  ];

  const index = parseInt(selection) - 1;
  if (index < 0 || index >= providers.length) {
    throw new Error('Invalid provider selection');
  }

  return providers[index];
}

/**
 * Adds a new API key
 */
async function addApiKey(dataSource: DataSource): Promise<void> {
  console.log('\n--- Add API Key ---\n');

  const userId = await prompt('Enter User ID (UUID): ');
  const provider = await selectProvider();

  const repository = dataSource.getRepository(UserApiKey);

  // Check if key already exists
  const existing = await repository.findOne({
    where: { userId, provider },
  });

  // Handle dual-key providers (Alpaca, AWS, etc.)
  if (isDualKeyProvider(provider)) {
    const primaryKeyName = getPrimaryKeyName(provider);
    const secondaryKeyName = getSecondaryKeyName(provider);

    const primaryKey = await prompt(`Enter ${primaryKeyName}: `);
    const secondaryKey = await prompt(`Enter ${secondaryKeyName}: `);

    if (!userId || !primaryKey || !secondaryKey) {
      console.log('❌ All fields are required');
      return;
    }

    if (existing) {
      const overwrite = await prompt('API key already exists. Overwrite? (y/n): ');
      if (overwrite.toLowerCase() !== 'y') {
        console.log('❌ Cancelled');
        return;
      }

      existing.apiKey = primaryKey;
      existing.secondaryApiKey = secondaryKey;
      existing.isValid = true;
      existing.lastValidatedAt = new Date();
      await repository.save(existing);
      console.log('✅ API credentials updated successfully');
    } else {
      const userApiKey = repository.create({
        userId,
        provider,
        apiKey: primaryKey,
        secondaryApiKey: secondaryKey,
        isValid: true,
        lastValidatedAt: new Date(),
      });

      await repository.save(userApiKey);
      console.log('✅ API credentials added successfully');
    }

    console.log(`\nProvider: ${provider}`);
    console.log(`User ID: ${userId}`);

    // Provider-specific display logic
    if (provider === OAuthProvider.ALPACA) {
      const isPaper = primaryKey.startsWith('PK');
      console.log(`Account Type: ${isPaper ? 'Paper Trading' : 'Live Trading'}`);
      console.log(`Key ID Prefix: ${primaryKey.substring(0, 2)}`);
    } else {
      console.log(`${primaryKeyName}: ${primaryKey.substring(0, 4)}...${primaryKey.slice(-4)}`);
    }

    return;
  }

  // Regular API key handling for single-key providers
  const apiKey = await prompt('Enter API Key: ');

  if (!userId || !provider || !apiKey) {
    console.log('❌ All fields are required');
    return;
  }

  if (existing) {
    const overwrite = await prompt('API key already exists. Overwrite? (y/n): ');
    if (overwrite.toLowerCase() !== 'y') {
      console.log('❌ Cancelled');
      return;
    }

    existing.apiKey = apiKey; // Will be encrypted by transformer
    existing.isValid = false;
    existing.lastValidatedAt = undefined;
    await repository.save(existing);
    console.log('✅ API key updated successfully');
  } else {
    const userApiKey = repository.create({
      userId,
      provider,
      apiKey, // Will be encrypted by transformer
      isValid: false,
    });

    await repository.save(userApiKey);
    console.log('✅ API key added successfully');
  }

  console.log(`\nProvider: ${provider}`);
  console.log(`User ID: ${userId}`);
  console.log('Note: Run validation to verify the key works');
}

/**
 * Lists all API keys
 */
async function listApiKeys(dataSource: DataSource): Promise<void> {
  console.log('\n--- List API Keys ---\n');

  const userId = await prompt('Enter User ID (leave empty for all users): ');

  const repository = dataSource.getRepository(UserApiKey);
  const query = repository.createQueryBuilder('key');

  if (userId) {
    query.where('key.userId = :userId', { userId });
  }

  const keys = await query.orderBy('key.createdAt', 'DESC').getMany();

  if (keys.length === 0) {
    console.log('No API keys found');
    return;
  }

  console.log(`Found ${keys.length} API key(s):\n`);

  keys.forEach((key, index) => {
    console.log(`${index + 1}. ───────────────────────────────────`);
    console.log(`   ID: ${key.id}`);
    console.log(`   User ID: ${key.userId}`);
    console.log(`   Provider: ${key.provider}`);
    console.log(`   Valid: ${key.isValid ? '✅' : '❌'}`);
    console.log(`   Last Validated: ${key.lastValidatedAt || 'Never'}`);
    console.log(`   Created: ${key.createdAt}`);

    // Handle dual-key providers
    if (isDualKeyProvider(key.provider)) {
      if (key.apiKey && key.secondaryApiKey) {
        const primaryKeyName = getPrimaryKeyName(key.provider);
        const secondaryKeyName = getSecondaryKeyName(key.provider);

        // Provider-specific display
        if (key.provider === OAuthProvider.ALPACA) {
          const isPaper = key.apiKey.startsWith('PK');
          console.log(`   Account Type: ${isPaper ? 'Paper Trading' : 'Live Trading'}`);
          console.log(`   Key ID: ${key.apiKey.substring(0, 2)}...${key.apiKey.slice(-4)}`);
          console.log(
            `   Secret: ${key.secondaryApiKey.substring(0, 4)}...${key.secondaryApiKey.slice(-4)}`,
          );
        } else {
          // Generic dual-key display
          console.log(
            `   ${primaryKeyName}: ${key.apiKey.substring(0, 4)}...${key.apiKey.slice(-4)}`,
          );
          console.log(
            `   ${secondaryKeyName}: ${key.secondaryApiKey.substring(0, 4)}...${key.secondaryApiKey.slice(-4)}`,
          );
        }
      } else {
        console.log(`   Credentials: [Incomplete - missing primary or secondary key]`);
      }
    } else {
      // Single-key providers
      try {
        const decrypted = key.apiKey; // Auto-decrypted by transformer
        const masked =
          decrypted.length > 8 ? `${decrypted.slice(0, 4)}...${decrypted.slice(-4)}` : '****';
        console.log(`   Key: ${masked}`);
      } catch (error) {
        console.log(`   Key: [Decryption Error]`);
      }
    }
    console.log('');
  });
}

/**
 * Deletes an API key
 */
async function deleteApiKey(dataSource: DataSource): Promise<void> {
  console.log('\n--- Delete API Key ---\n');

  const userId = await prompt('Enter User ID: ');
  const provider = await selectProvider();

  const repository = dataSource.getRepository(UserApiKey);
  const key = await repository.findOne({
    where: { userId, provider },
  });

  if (!key) {
    console.log('❌ API key not found');
    return;
  }

  console.log(`\nFound API key:`);
  console.log(`User ID: ${userId}`);
  console.log(`Provider: ${provider}`);

  const confirm = await prompt('\nAre you sure you want to delete this key? (y/n): ');

  if (confirm.toLowerCase() === 'y') {
    await repository.remove(key);
    console.log('✅ API key deleted successfully');
  } else {
    console.log('❌ Cancelled');
  }
}

/**
 * Validates an API key by making a test request to the provider
 */
async function validateApiKey(dataSource: DataSource): Promise<void> {
  console.log('\n--- Validate API Key ---\n');
  console.log('⚠️  Validation requires the LLMService and provider implementations');
  console.log('⚠️  This is a placeholder - implement provider validation logic\n');

  const userId = await prompt('Enter User ID: ');
  const provider = await selectProvider();

  const repository = dataSource.getRepository(UserApiKey);
  const key = await repository.findOne({
    where: { userId, provider },
  });

  if (!key) {
    console.log('❌ API key not found');
    return;
  }

  console.log(`\nFound API key for provider: ${provider}`);
  console.log('TODO: Implement provider-specific validation');
  console.log('Hint: Use LLMProviderFactory to create provider and call validateApiKey()');
}

/**
 * Main CLI loop
 */
async function main(): Promise<void> {
  console.log('Initializing database connection...');

  const config = getDataSourceConfig();
  const dataSource = new DataSource(config);

  try {
    await dataSource.initialize();
    console.log('✅ Database connected\n');

    let exit = false;

    while (!exit) {
      displayMenu();
      const choice = await prompt('Select an option: ');

      try {
        switch (choice) {
          case '1':
            await addApiKey(dataSource);
            break;
          case '2':
            await listApiKeys(dataSource);
            break;
          case '3':
            await deleteApiKey(dataSource);
            break;
          case '4':
            await validateApiKey(dataSource);
            break;
          case '5':
            exit = true;
            console.log('\nGoodbye! 👋\n');
            break;
          default:
            console.log('❌ Invalid option');
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('❌ Error:', errorMessage);
      }

      if (!exit) {
        await prompt('\nPress Enter to continue...');
      }
    }
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
    rl.close();
  }
}

// Run the CLI
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
