import { InputType, Field } from '@nestjs/graphql';
import { OAuthProvider } from '../../oauth';

/**
 * Input for validating a user's API key
 */
@InputType()
export class ValidateApiKeyInput {
  @Field(() => String)
  userId!: string;

  @Field(() => String)
  provider!: OAuthProvider;
}
