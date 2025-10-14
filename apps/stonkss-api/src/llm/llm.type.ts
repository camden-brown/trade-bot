import { ObjectType, Field, registerEnumType } from '@nestjs/graphql';
import { OAuthProvider } from '../oauth';

/**
 * Register OAuthProvider enum for GraphQL
 */
registerEnumType(OAuthProvider, {
  name: 'OAuthProvider',
  description: 'Supported OAuth and API key providers',
});

/**
 * GraphQL type for user API key information.
 * Does not expose the actual API key for security.
 */
@ObjectType()
export class UserApiKeyType {
  @Field()
  id!: string;

  @Field()
  userId!: string;

  @Field(() => OAuthProvider)
  provider!: OAuthProvider;

  @Field()
  isValid!: boolean;

  @Field({ nullable: true })
  lastValidatedAt?: Date;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}

/**
 * GraphQL type for API key validation result
 */
@ObjectType()
export class ApiKeyValidationResult {
  @Field(() => OAuthProvider)
  provider!: OAuthProvider;

  @Field()
  isValid!: boolean;

  @Field({ nullable: true })
  message?: string;
}
