import { InputType, Field } from '@nestjs/graphql';

/**
 * Input for adding symbols to an existing scanner
 */
@InputType()
export class AddSymbolsInput {
  @Field(() => String, { description: 'Scanner ID' })
  scannerId!: string;

  @Field(() => [String], { description: 'Array of stock symbols to add (e.g., ["AAPL", "GOOGL"])' })
  symbols!: string[];
}
