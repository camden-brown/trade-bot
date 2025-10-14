/**
 * Schwab API Enums
 * Provides type-safe constants for Schwab API parameters
 */

export enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT',
}

export enum OrderSide {
  BUY = 'BUY',
  SELL = 'SELL',
}

export enum PeriodType {
  DAY = 'day',
  MONTH = 'month',
  YEAR = 'year',
  YTD = 'ytd',
}

export enum FrequencyType {
  MINUTE = 'minute',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export enum MarketIndex {
  DOW_JONES = '$DJI',
  NASDAQ = '$COMPX',
  SP500 = '$SPX',
}

export enum MoverDirection {
  UP = 'up',
  DOWN = 'down',
}

export enum MoverChange {
  VALUE = 'value',
  PERCENT = 'percent',
}

export enum ContractType {
  CALL = 'CALL',
  PUT = 'PUT',
  ALL = 'ALL',
}

export enum OptionRange {
  ITM = 'ITM', // In the money
  NTM = 'NTM', // Near the money
  OTM = 'OTM', // Out of the money
  SAK = 'SAK', // Strikes above market
  SBK = 'SBK', // Strikes below market
  SNK = 'SNK', // Strikes near market
  ALL = 'ALL',
}

export enum OptionStrategy {
  SINGLE = 'SINGLE',
  ANALYTICAL = 'ANALYTICAL',
  COVERED = 'COVERED',
  VERTICAL = 'VERTICAL',
  CALENDAR = 'CALENDAR',
  STRANGLE = 'STRANGLE',
  STRADDLE = 'STRADDLE',
  BUTTERFLY = 'BUTTERFLY',
  CONDOR = 'CONDOR',
  DIAGONAL = 'DIAGONAL',
  COLLAR = 'COLLAR',
  ROLL = 'ROLL',
}

export enum ExpirationMonth {
  ALL = 'ALL',
  JAN = 'JAN',
  FEB = 'FEB',
  MAR = 'MAR',
  APR = 'APR',
  MAY = 'MAY',
  JUN = 'JUN',
  JUL = 'JUL',
  AUG = 'AUG',
  SEP = 'SEP',
  OCT = 'OCT',
  NOV = 'NOV',
  DEC = 'DEC',
}

export enum OptionType {
  STANDARD = 'S',
  NON_STANDARD = 'NS',
  ALL = 'ALL',
}

export enum PutCall {
  PUT = 'PUT',
  CALL = 'CALL',
}
