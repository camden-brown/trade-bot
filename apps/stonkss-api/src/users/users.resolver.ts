import { Resolver, Query, Mutation, Args, ResolveField, Parent } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { UserType } from './user.type';
import { UsersService } from './users.service';
import { UserApiKeyService } from './services/user-api-key.service';
import { UserApiKey } from './entities/user-api-keys.entity';
import { CreateUserInput } from './dto/create-user.input';
import { UpdateUserInput } from './dto/update-user.input';
import { UserApiKeyType } from '../llm/llm.type';
import { BrokerAccountType } from '../broker/broker.type';
import { BrokerServiceFactory } from '../broker/broker-service.factory';
import { OAuthTokenService } from '../oauth/services/oauth-token.service';
import { BrokerProvider } from '../shared';
import { OAuthProvider } from '../oauth';
import { ScannerType } from '../scanner/scanner.type';
import { ScannerService } from '../scanner/scanner.service';
import { TradingStrategyType } from '../strategy/strategy.type';
import { TradingStrategyService } from '../strategy/services/trading-strategy.service';

@Resolver(() => UserType)
export class UsersResolver {
  private readonly logger = new Logger(UsersResolver.name);

  constructor(
    private usersService: UsersService,
    private userApiKeyService: UserApiKeyService,
    private brokerServiceFactory: BrokerServiceFactory,
    private oauthTokenService: OAuthTokenService,
    private scannerService: ScannerService,
    private tradingStrategyService: TradingStrategyService,
  ) {}

  @Query(() => [UserType])
  async users(): Promise<UserType[]> {
    return this.usersService.findAll();
  }

  @Query(() => UserType, { nullable: true })
  async user(@Args('id') id: string): Promise<UserType | null> {
    return this.usersService.findOne(id);
  }

  @ResolveField(() => [UserApiKeyType])
  async apiKeys(@Parent() user: UserType): Promise<UserApiKeyType[]> {
    const apiKeys = await this.userApiKeyService.getUserApiKeys(user.id);
    return this.mapToUserApiKeyType(apiKeys);
  }

  @ResolveField(() => [BrokerAccountType])
  async brokerageAccounts(@Parent() user: UserType): Promise<BrokerAccountType[]> {
    const supportedBrokers = this.brokerServiceFactory.getSupportedProviders();
    const allAccounts: BrokerAccountType[] = [];

    for (const provider of supportedBrokers) {
      const accounts = await this.fetchBrokerAccounts(user.id, provider);
      if (accounts) {
        allAccounts.push(...accounts);
      }
    }

    return allAccounts;
  }

  @ResolveField(() => [ScannerType])
  async scanners(@Parent() user: UserType): Promise<ScannerType[]> {
    return this.scannerService.findByUserId(user.id);
  }

  @ResolveField(() => [TradingStrategyType])
  async strategies(@Parent() user: UserType): Promise<TradingStrategyType[]> {
    return this.tradingStrategyService.findByOwnerId(user.id);
  }

  private mapToUserApiKeyType(apiKeys: UserApiKey[]): UserApiKeyType[] {
    return apiKeys.map((key) => ({
      id: key.id,
      userId: key.userId,
      provider: key.provider,
      isValid: key.isValid,
      lastValidatedAt: key.lastValidatedAt,
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
    }));
  }

  private async fetchBrokerAccounts(
    userId: string,
    provider: BrokerProvider,
  ): Promise<BrokerAccountType[] | null> {
    try {
      const tokens = await this.oauthTokenService.getTokens(
        userId,
        provider as unknown as OAuthProvider,
      );

      if (!tokens) {
        return null;
      }

      const brokerService = this.brokerServiceFactory.getBrokerService(provider);
      return await brokerService.getAccounts(userId);
    } catch (error) {
      this.logger.warn(`Failed to fetch accounts from ${provider} for user ${userId}: ${error}`);
      return null;
    }
  }

  @Mutation(() => UserType)
  async createUser(@Args('createUserInput') createUserInput: CreateUserInput): Promise<UserType> {
    return this.usersService.create(createUserInput.firstName, createUserInput.lastName);
  }

  @Mutation(() => UserType, { nullable: true })
  async updateUser(
    @Args('updateUserInput') updateUserInput: UpdateUserInput,
  ): Promise<UserType | null> {
    const { id, ...updateData } = updateUserInput;
    return this.usersService.update(id, updateData);
  }

  @Mutation(() => Boolean)
  async deleteUser(@Args('id') id: string): Promise<boolean> {
    return this.usersService.remove(id);
  }
}
