/**
 * Example: Fetching Historical Data from Alpaca
 *
 * This script demonstrates how to fetch and use historical market data
 * from Alpaca for technical analysis.
 */

import { AlpacaApiService } from '../alpaca-api.service';

// Example 1: Get recent daily bars
async function getRecentDailyBars(alpacaService: AlpacaApiService, userId: string, symbol: string) {
  console.log(`\n=== Recent Daily Bars for ${symbol} ===`);

  const data = await alpacaService.getRecentHistoricalData(
    userId,
    symbol,
    '1Day',
    30, // Last 30 trading days
  );

  console.log(`Symbol: ${data.symbol}`);
  console.log(`Timeframe: ${data.timeframe}`);
  console.log(`Total bars: ${data.barCount}`);
  console.log('\nLast 5 closing prices:');

  const last5 = data.close.slice(-5);
  const last5Dates = data.timestamps.slice(-5);

  last5.forEach((price, index) => {
    console.log(`  ${last5Dates[index].toISOString().split('T')[0]}: $${price.toFixed(2)}`);
  });

  return data;
}

// Example 2: Calculate simple moving average
async function calculateSimpleMovingAverage(
  alpacaService: AlpacaApiService,
  userId: string,
  symbol: string,
  period: number,
) {
  console.log(`\n=== ${period}-Day Simple Moving Average for ${symbol} ===`);

  const data = await alpacaService.getRecentHistoricalData(
    userId,
    symbol,
    '1Day',
    period + 10, // Fetch extra bars for context
  );

  // Calculate SMA manually
  const prices = data.close.slice(-period);
  const sma = prices.reduce((sum, price) => sum + price, 0) / period;

  console.log(`${period}-Day SMA: $${sma.toFixed(2)}`);
  console.log(`Current Price: $${data.close[data.close.length - 1].toFixed(2)}`);

  const priceVsSMA = ((data.close[data.close.length - 1] - sma) / sma) * 100;
  console.log(`Price vs SMA: ${priceVsSMA > 0 ? '+' : ''}${priceVsSMA.toFixed(2)}%`);

  return { sma, currentPrice: data.close[data.close.length - 1] };
}

// Example 3: Get historical data for a date range
async function getHistoricalDataByRange(
  alpacaService: AlpacaApiService,
  userId: string,
  symbol: string,
  startDate: Date,
  endDate: Date,
) {
  console.log(
    `\n=== Historical Data for ${symbol} (${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}) ===`,
  );

  const data = await alpacaService.getHistoricalDataByDateRange(
    userId,
    symbol,
    '1Day',
    startDate,
    endDate,
  );

  console.log(`Total bars: ${data.barCount}`);

  // Calculate some basic statistics
  const highestPrice = Math.max(...data.high);
  const lowestPrice = Math.min(...data.low);
  const averageVolume = data.volume.reduce((sum, vol) => sum + vol, 0) / data.volume.length;

  console.log(`Highest: $${highestPrice.toFixed(2)}`);
  console.log(`Lowest: $${lowestPrice.toFixed(2)}`);
  console.log(`Average Volume: ${(averageVolume / 1000000).toFixed(2)}M shares`);

  return data;
}

// Example 4: Get intraday data
async function getIntradayData(alpacaService: AlpacaApiService, userId: string, symbol: string) {
  console.log(`\n=== Intraday 5-Minute Bars for ${symbol} ===`);

  // Get last 100 five-minute bars (approximately last 8 hours of trading)
  const data = await alpacaService.getRecentHistoricalData(userId, symbol, '5Min', 100);

  console.log(`Total bars: ${data.barCount}`);
  console.log('\nFirst and last bars:');
  console.log(`First: ${data.timestamps[0].toISOString()} - Close: $${data.close[0].toFixed(2)}`);
  console.log(
    `Last: ${data.timestamps[data.barCount - 1].toISOString()} - Close: $${data.close[data.barCount - 1].toFixed(2)}`,
  );

  return data;
}

// Example 5: Prepare data for RSI calculation
async function prepareDataForRSI(alpacaService: AlpacaApiService, userId: string, symbol: string) {
  console.log(`\n=== Preparing Data for RSI Calculation (${symbol}) ===`);

  // RSI typically uses 14 periods, fetch 30 for extra context
  const data = await alpacaService.getRecentHistoricalData(userId, symbol, '1Day', 30);

  console.log(`Fetched ${data.barCount} bars`);
  console.log('Closing prices (last 15):');

  const last15 = data.close.slice(-15);
  console.log(last15.map((p) => p.toFixed(2)).join(', '));

  console.log('\n✅ Data is ready for RSI calculation with indicator library');
  console.log('   Use: RSI.calculate({ values: data.close, period: 14 })');

  return data;
}

// Example 6: Compare multiple symbols
async function compareSymbols(alpacaService: AlpacaApiService, userId: string, symbols: string[]) {
  console.log(`\n=== Comparing ${symbols.length} Symbols ===`);

  const results = await Promise.all(
    symbols.map(async (symbol) => {
      const data = await alpacaService.getRecentHistoricalData(userId, symbol, '1Day', 30);

      const firstPrice = data.close[0];
      const lastPrice = data.close[data.barCount - 1];
      const percentChange = ((lastPrice - firstPrice) / firstPrice) * 100;

      return {
        symbol,
        firstPrice,
        lastPrice,
        percentChange,
      };
    }),
  );

  console.log('\n30-Day Performance:');
  results
    .sort((a, b) => b.percentChange - a.percentChange)
    .forEach((result) => {
      const sign = result.percentChange > 0 ? '+' : '';
      console.log(
        `  ${result.symbol}: ${sign}${result.percentChange.toFixed(2)}% ($${result.firstPrice.toFixed(2)} → $${result.lastPrice.toFixed(2)})`,
      );
    });

  return results;
}

// Usage example (would be called from a controller or service)
export async function runHistoricalDataExamples(alpacaService: AlpacaApiService, userId: string) {
  try {
    // Example 1: Get recent daily bars
    await getRecentDailyBars(alpacaService, userId, 'AAPL');

    // Example 2: Calculate SMA
    await calculateSimpleMovingAverage(alpacaService, userId, 'AAPL', 20);

    // Example 3: Get data by date range
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-12-31');
    await getHistoricalDataByRange(alpacaService, userId, 'MSFT', startDate, endDate);

    // Example 4: Get intraday data
    await getIntradayData(alpacaService, userId, 'TSLA');

    // Example 5: Prepare for RSI
    await prepareDataForRSI(alpacaService, userId, 'GOOGL');

    // Example 6: Compare multiple symbols
    await compareSymbols(alpacaService, userId, ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA']);

    console.log('\n✅ All examples completed successfully!');
  } catch (error) {
    console.error('Error running examples:', error);
    throw error;
  }
}

export {
  getRecentDailyBars,
  calculateSimpleMovingAverage,
  getHistoricalDataByRange,
  getIntradayData,
  prepareDataForRSI,
  compareSymbols,
};
