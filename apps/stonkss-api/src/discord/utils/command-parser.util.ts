/**
 * Parse arguments handling quoted strings for multi-word values
 *
 * Supports parsing commands like:
 * - `!command "multi word arg" value1 value2`
 * - `!command "arg1" "arg2" "arg3"`
 *
 * @param argsString - The full argument string to parse
 * @returns Array of parsed arguments with quotes removed
 *
 * @example
 * parseQuotedArgs('"Oversold RSI" AAPL MSFT')
 * // Returns: ['Oversold RSI', 'AAPL', 'MSFT']
 */
export function parseQuotedArgs(argsString: string): string[] {
  const args: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < argsString.length; i++) {
    const char = argsString[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ' ' && !inQuotes) {
      if (current) {
        args.push(current);
        current = '';
      }
    } else {
      current += char;
    }
  }

  if (current) {
    args.push(current);
  }

  return args;
}
