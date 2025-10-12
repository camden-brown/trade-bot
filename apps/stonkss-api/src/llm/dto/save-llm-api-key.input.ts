import { InputType, Field } from '@nestjs/graphql';
import { IntegrationProvider } from '../../integrations/enums/integration-provider.enum';

/**
 * Input for saving a user's LLM API key
 */
@InputType()
export class SaveLLMApiKeyInput {
  @Field(() => String)
  provider!: IntegrationProvider;

  @Field()
  apiKey!: string;
}
