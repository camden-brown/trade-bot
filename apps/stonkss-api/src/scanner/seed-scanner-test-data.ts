import { DataSource } from 'typeorm';
import { getDataSourceConfig } from '../config/database.config';
import { TradingStrategy } from '../strategy/entities';
import { Scanner, ScannerSymbol } from './entities';
import { PositionSizingMethod } from '../shared/enums';

/**
 * Seed script to create test scanner data for Discord command testing
 *
 * Creates:
 * 1. Trading strategy "Oversold RSI Bounce"
 * 2. Scanner for that strategy
 * 3. Scanner symbols (AAPL, MSFT, GOOGL, TSLA, NVDA)
 */
async function seedScannerTestData() {
  const userId = 'c29780b1-620a-40fe-bbfc-69319315d9ef';

  console.log('🌱 Starting scanner test data seed...');

  const config = getDataSourceConfig();
  const dataSource = new DataSource(config);

  try {
    await dataSource.initialize();
    console.log('✅ Database connected');

    const strategyRepo = dataSource.getRepository(TradingStrategy);
    const scannerRepo = dataSource.getRepository(Scanner);
    const symbolRepo = dataSource.getRepository(ScannerSymbol);

    // Check if strategy already exists
    let strategy = await strategyRepo.findOne({
      where: {
        ownerId: userId,
        name: 'Oversold RSI Bounce',
      },
    });

    if (!strategy) {
      // Create trading strategy
      strategy = strategyRepo.create({
        ownerId: userId,
        name: 'Oversold RSI Bounce',
        description:
          'Look for oversold stocks (RSI < 30) with high volume for potential bounce trades',
        isActive: true,
        stopLossPercentage: 2.0,
        takeProfitPercentage: 5.0,
        trailingStopEnabled: true,
        trailingStopPercentage: 1.5,
        minDailyVolume: 1000000,
        minStockPrice: 10.0,
        maxStockPrice: 500.0,
        aiPromptTemplate: `Using Technical analysis, I'm looking for long positions for these stocks because they are oversold due to the RSI breaking beneath 30. Can you provide Entry and Exits for these stocks based on technical and fundamental analysis? Technical analysis should include but not limited to supports and resistances, MA and EMA, MACD, and Fibonacci Retracements.`,
      });

      await strategyRepo.save(strategy);
      console.log(`✅ Created strategy: ${strategy.name} (${strategy.id})`);
    } else {
      console.log(`ℹ️  Strategy already exists: ${strategy.name} (${strategy.id})`);
    }

    // Check if scanner already exists
    let scanner = await scannerRepo.findOne({
      where: {
        userId,
        strategyId: strategy.id,
      },
    });

    if (!scanner) {
      // Create scanner
      scanner = scannerRepo.create({
        userId,
        strategyId: strategy.id,
        name: 'Oversold RSI Bounce',
        description: 'Daily scanner for oversold tech stocks with RSI < 30',
        isActive: true,
        cronExpression: '0 16 * * 1-5', // 4 PM weekdays (after market close)
        autoExecute: false,
        allocatedCash: 10000.0,
        positionSizingMethod: PositionSizingMethod.EQUAL_WEIGHT,
        maxPositionsCount: 5,
      });

      await scannerRepo.save(scanner);
      console.log(`✅ Created scanner: ${scanner.name} (${scanner.id})`);
    } else {
      console.log(`ℹ️  Scanner already exists: ${scanner.name} (${scanner.id})`);
    }

    // Create scanner symbols
    const symbolsToAdd = ['AAPL', 'MSFT', 'GOOGL', 'TSLA', 'NVDA'];
    const existingSymbols = await symbolRepo.find({
      where: { scannerId: scanner.id },
    });

    const existingSymbolNames = new Set(existingSymbols.map((s) => s.symbol));
    const newSymbols = symbolsToAdd.filter((s) => !existingSymbolNames.has(s));

    if (newSymbols.length > 0) {
      const scannerSymbols = newSymbols.map((symbol) =>
        symbolRepo.create({
          scannerId: scanner.id,
          symbol,
          isActive: true,
        }),
      );

      await symbolRepo.save(scannerSymbols);
      console.log(`✅ Created ${scannerSymbols.length} scanner symbols: ${newSymbols.join(', ')}`);
    } else {
      console.log(`ℹ️  All symbols already exist for scanner`);
    }

    // Display summary
    console.log('\n📊 Scanner Test Data Summary:');
    console.log(`   User ID: ${userId}`);
    console.log(`   Strategy: ${strategy.name}`);
    console.log(`   Scanner: ${scanner.name}`);
    console.log(`   Symbols: ${symbolsToAdd.join(', ')}`);
    console.log('\n🎯 Test the Discord command with:');
    console.log(`   !scanner "Oversold RSI Bounce"`);
    console.log('\n✅ Seed completed successfully!');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  } finally {
    await dataSource.destroy();
    console.log('🔌 Database connection closed');
  }
}

seedScannerTestData()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
