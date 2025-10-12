import { DataSource, Repository } from 'typeorm';
import { getDataSourceConfig } from '../config/database.config';
import * as readline from 'readline';
import { User } from '../users/entities/user.entity';
import { DiscordBot } from '../discord/entities/discord-bot.entity';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { IntegrationProvider } from '../integrations/enums/integration-provider.enum';

/**
 * Seed script to create a test user with Discord bot and Finnhub API key
 *
 * Usage: npm run seed:discord-bot
 *
 * This will prompt you for:
 * - Discord bot token
 * - Discord client ID
 * - Finnhub API key
 */

interface UserInput {
  firstName: string;
  lastName: string;
  botToken: string;
  clientId: string;
  botName: string;
  ownerDiscordId: string;
  finnhubKey: string;
}

interface SeedResult {
  user: User;
  discordBot: DiscordBot;
  apiKey: UserApiKey;
}

/**
 * Prompt user for input with optional default value
 */
async function promptUser(
  rl: readline.Interface,
  prompt: string,
  defaultValue?: string,
): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer || defaultValue || '');
    });
  });
}

/**
 * Collect all required user inputs
 */
async function collectUserInputs(rl: readline.Interface): Promise<UserInput> {
  console.log('📋 Please provide the following information:\n');

  const firstName = await promptUser(rl, 'First Name (default: Test): ', 'Test');
  const lastName = await promptUser(rl, 'Last Name (default: User): ', 'User');
  const botToken = await promptUser(rl, 'Discord Bot Token: ');
  const clientId = await promptUser(rl, 'Discord Client ID: ');
  const botName = await promptUser(rl, 'Bot Name (default: My Stock Bot): ', 'My Stock Bot');

  console.log('\n📝 To find your Discord User ID:');
  console.log('   1. Enable Developer Mode in Discord (Settings > Advanced > Developer Mode)');
  console.log('   2. Right-click your username and select "Copy User ID"\n');
  const ownerDiscordId = await promptUser(rl, 'Your Discord User ID: ');

  const finnhubKey = await promptUser(rl, 'Finnhub API Key: ');

  return { firstName, lastName, botToken, clientId, botName, ownerDiscordId, finnhubKey };
}

/**
 * Validate required inputs
 */
function validateInputs(inputs: UserInput): void {
  if (!inputs.botToken || !inputs.clientId || !inputs.ownerDiscordId || !inputs.finnhubKey) {
    throw new Error('Bot token, client ID, owner Discord ID, and Finnhub API key are required!');
  }
}

/**
 * Find or create user
 */
async function findOrCreateUser(
  userRepo: Repository<User>,
  firstName: string,
  lastName: string,
): Promise<User> {
  let user = await userRepo.findOne({ where: { firstName, lastName } });

  if (user) {
    console.log(`✅ Using existing user: ${firstName} ${lastName} (${user.id})`);
  } else {
    user = userRepo.create({
      firstName,
      lastName,
      isActive: true,
    });
    await userRepo.save(user);
    console.log(`✅ Created user: ${firstName} ${lastName} (${user.id})`);
  }

  return user;
}

/**
 * Create or update Discord bot credentials
 */
async function upsertDiscordBot(
  botRepo: Repository<DiscordBot>,
  userId: string,
  botToken: string,
  clientId: string,
  botName: string,
  ownerDiscordId: string,
): Promise<DiscordBot> {
  let bot = await botRepo.findOne({ where: { userId } });

  if (bot) {
    bot.botToken = botToken;
    bot.clientId = clientId;
    bot.botName = botName;
    bot.ownerDiscordId = ownerDiscordId;
    bot.isActive = true;
    await botRepo.save(bot);
    console.log(`✅ Updated Discord bot: ${botName}`);
  } else {
    bot = botRepo.create({
      userId,
      botToken,
      clientId,
      botName,
      ownerDiscordId,
      isActive: true,
    });
    await botRepo.save(bot);
    console.log(`✅ Created Discord bot: ${botName}`);
  }

  return bot;
}

/**
 * Create or update Finnhub API key
 */
async function upsertApiKey(
  apiKeyRepo: Repository<UserApiKey>,
  userId: string,
  apiKey: string,
): Promise<UserApiKey> {
  let userApiKey = await apiKeyRepo.findOne({
    where: { userId, provider: IntegrationProvider.FINNHUB },
  });

  if (userApiKey) {
    userApiKey.apiKey = apiKey;
    userApiKey.isValid = true;
    await apiKeyRepo.save(userApiKey);
    console.log(`✅ Updated Finnhub API key`);
  } else {
    userApiKey = apiKeyRepo.create({
      userId,
      provider: IntegrationProvider.FINNHUB,
      apiKey,
      isValid: true,
    });
    await apiKeyRepo.save(userApiKey);
    console.log(`✅ Created Finnhub API key`);
  }

  return userApiKey;
}

/**
 * Display configuration summary
 */
function displaySummary(result: SeedResult): void {
  console.log('\n🔍 Verifying configuration...\n');
  console.log('📊 Configuration Summary:');
  console.log('========================');
  console.log(`User: ${result.user.firstName} ${result.user.lastName}`);
  console.log(`User ID: ${result.user.id}`);
  console.log(`Bot: ${result.discordBot.botName} (${result.discordBot.clientId})`);
  console.log(`Bot Active: ${result.discordBot.isActive}`);
  console.log(`API Provider: ${result.apiKey.provider}`);
  console.log(`API Key Valid: ${result.apiKey.isValid}`);
}

/**
 * Main seed function
 */
async function seedDiscordBot() {
  console.log('🌱 Starting Discord Bot Seed Script...\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    // Collect user inputs
    const inputs = await collectUserInputs(rl);
    rl.close();

    // Validate inputs
    validateInputs(inputs);

    console.log('\n� Connecting to database...');

    // Initialize database connection
    const dataSource = new DataSource(getDataSourceConfig());
    await dataSource.initialize();

    console.log('✅ Connected to database\n');

    // Get repositories
    const userRepo = dataSource.getRepository(User);
    const botRepo = dataSource.getRepository(DiscordBot);
    const apiKeyRepo = dataSource.getRepository(UserApiKey);

    // Find or create user
    const user = await findOrCreateUser(userRepo, inputs.firstName, inputs.lastName);

    // Upsert Discord bot
    const discordBot = await upsertDiscordBot(
      botRepo,
      user.id,
      inputs.botToken,
      inputs.clientId,
      inputs.botName,
      inputs.ownerDiscordId,
    );

    // Upsert Finnhub API key
    const apiKey = await upsertApiKey(apiKeyRepo, user.id, inputs.finnhubKey);

    // Display summary
    displaySummary({ user, discordBot, apiKey });

    await dataSource.destroy();

    console.log('\n✅ Seed completed successfully!');
    console.log('\n🚀 Next steps:');
    console.log('1. Run: npm run start:stonkss-api');
    console.log('2. Check your Discord server - bot should be online');
    console.log('3. Test with: !price AAPL\n');
  } catch (error) {
    console.error('\n❌ Error during seeding:', error);
    process.exit(1);
  }
}

seedDiscordBot();
