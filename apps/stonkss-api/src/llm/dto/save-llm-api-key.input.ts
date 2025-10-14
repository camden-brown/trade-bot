import { InputType, Field } from '@nestjs/graphql';
import { OAuthProvider } from '../../oauth';

/**
 * Input for saving a user's LLM API key
 */
@InputType()
export class SaveLLMApiKeyInput {
  @Field(() => String)
  provider!: OAuthProvider;

  @Field()
  apiKey!: string;
}
