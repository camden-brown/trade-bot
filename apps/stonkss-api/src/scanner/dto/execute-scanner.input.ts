import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class ExecuteScannerInput {
  @Field({ nullable: true, description: 'Optional ISO 8601 timestamp to test execution at a specific time' })
  targetTime?: string;
}
