import { DataSource } from 'typeorm';
import { getDataSourceConfig } from '../config/database.config';
import { User } from '../users/entities/user.entity';
import { TradingStrategy } from '../trading/entities/trading-strategy.entity';
import { Scanner } from '../trading/entities/scanner.entity';
import { ScannerSymbol } from '../trading/entities/scanner-symbol.entity';

/**
 * Seed script to create test scanners for local development
 * Run with: npm run seed:scanners
 */

async function seedTestData() {
  console.log('🌱 Starting scanner seed script...');

  const dataSource = new DataSource(getDataSourceConfig());
  await dataSource.initialize();
  console.log('✅ Database connected');

  try {
    const userRepo = dataSource.getRepository(User);
    const strategyRepo = dataSource.getRepository(TradingStrategy);
    const scannerRepo = dataSource.getRepository(Scanner);
    const symbolRepo = dataSource.getRepository(ScannerSymbol);

    // Get or create a test user
    let user = await userRepo.findOne({ where: {} });

    if (user) {
      console.log(`✅ Using existing user: ${user.id}`);
    } else {
      user = userRepo.create({
        firstName: 'Test',
        lastName: 'User',
        isActive: true,
      });
      await userRepo.save(user);
      console.log(`✅ Created test user: ${user.id}`);
    }

    // Create test strategies
    console.log('\n📊 Creating trading strategies...');

    const strategyData = [
      {
        name: 'Momentum Trading',
        description: 'Identifies stocks with strong upward momentum and high volume',
      },
      {
        name: 'Gap Trading',
        description: 'Catches stocks that gap up or down at market open',
      },
      {
        name: 'Technical Breakout',
        description: 'Monitors stocks breaking through resistance levels',
      },
    ];

    const strategies: TradingStrategy[] = [];

    for (const data of strategyData) {
      const strategy = strategyRepo.create({
        name: data.name,
        description: data.description,
        isActive: true,
        ownerId: user.id, // Assign strategy owner
      });
      await strategyRepo.save(strategy);
      strategies.push(strategy);
      console.log(`  ✓ Created: ${strategy.name}`);
    }

    console.log(`  ✓ Created ${strategies.length} strategies owned by ${user.firstName}`);

    // Create test scanners with various schedules
    console.log('\n🔍 Creating scanners...');

    const scannerData = [
      {
        name: 'High Frequency Tech Scanner',
        description: 'Monitors FAANG stocks every 5 minutes',
        strategy: strategies[0],
        cronExpression: '*/5 * * * *',
        symbols: ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'META'],
      },
      {
        name: 'Market Open Gap Scanner',
        description: 'Scans for gaps at market open (9 AM weekdays)',
        strategy: strategies[1],
        cronExpression: '0 9 * * 1-5',
        symbols: ['SPY', 'QQQ', 'TSLA', 'NVDA', 'AMD'],
      },
      {
        name: 'Market Close Scanner',
        description: 'End of day analysis at market close (4 PM weekdays)',
        strategy: strategies[2],
        cronExpression: '0 16 * * 1-5',
        symbols: ['DIA', 'IWM', 'INTC', 'NFLX', 'BABA'],
      },
      {
        name: 'Hourly Breakout Scanner',
        description: 'Checks for technical breakouts every hour',
        strategy: strategies[2],
        cronExpression: '0 * * * *',
        symbols: ['COIN', 'SQ', 'SNAP', 'UBER', 'LYFT'],
      },
      {
        name: 'Midday Check Scanner',
        description: 'Quick check every 15 minutes during trading hours',
        strategy: strategies[0],
        cronExpression: '*/15 * * * *',
        symbols: ['BA', 'GE', 'CAT', 'F', 'GM'],
      },
    ];

    let totalSymbols = 0;

    for (const data of scannerData) {
      // Create scanner
      const scanner = scannerRepo.create({
        userId: user.id,
        strategyId: data.strategy.id,
        name: data.name,
        description: data.description,
        isActive: true,
        cronExpression: data.cronExpression,
      });
      await scannerRepo.save(scanner);

      // Add symbols to scanner
      for (const symbolName of data.symbols) {
        const scannerSymbol = symbolRepo.create({
          scannerId: scanner.id,
          symbol: symbolName,
          isActive: true,
        });
        await symbolRepo.save(scannerSymbol);
        totalSymbols++;
      }

      console.log(
        `  ✓ Created: ${scanner.name} (${data.symbols.length} symbols, ${scanner.cronExpression})`,
      );
    }

    console.log('\n✨ Seed completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`   - User ID: ${user.id}`);
    console.log(`   - Strategies: ${strategies.length}`);
    console.log(`   - Scanners: ${scannerData.length}`);
    console.log(`   - Total symbols: ${totalSymbols}`);

    console.log('\n🧪 Test the scanners:');
    console.log('   Open GraphQL Playground: http://localhost:3000/graphql');
    console.log('   Query: scannerSchedule(hours: 24)');
    console.log('   Mutation: executeScanners');
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    throw error;
  } finally {
    await dataSource.destroy();
    console.log('\n✅ Database connection closed');
  }
}

// Run the seed
seedTestData()
  .then(() => {
    console.log('✅ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Failed:', error);
    process.exit(1);
  });
