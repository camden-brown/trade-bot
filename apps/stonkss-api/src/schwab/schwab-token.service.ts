import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SchwabToken } from './entities/schwab-token.entity';
import { SchwabTokens } from './interfaces/schwab.interface';

@Injectable()
export class SchwabTokenService {
  private readonly logger = new Logger(SchwabTokenService.name);

  constructor(
    @InjectRepository(SchwabToken)
    private tokenRepository: Repository<SchwabToken>,
  ) {}

  async saveTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    const tokenEntity = this.tokenRepository.create({
      userId,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenType: tokens.token_type,
      expiresIn: tokens.expires_in,
      expiresAt: tokens.expires_at || Date.now() + tokens.expires_in * 1000,
      scope: tokens.scope,
    });

    await this.tokenRepository.save(tokenEntity);
    this.logger.log(`Saved tokens for user ${userId}`);
  }

  async getTokens(userId: string): Promise<SchwabTokens | null> {
    const tokenEntity = await this.tokenRepository.findOne({
      where: { userId },
      order: { createdAt: 'DESC' }, // Get most recent tokens
    });

    if (!tokenEntity) {
      return null;
    }

    return {
      access_token: tokenEntity.accessToken,
      refresh_token: tokenEntity.refreshToken,
      token_type: tokenEntity.tokenType,
      expires_in: tokenEntity.expiresIn,
      expires_at: tokenEntity.expiresAt,
      scope: tokenEntity.scope,
    };
  }

  async updateTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    const existingToken = await this.tokenRepository.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    if (existingToken) {
      existingToken.accessToken = tokens.access_token;
      existingToken.refreshToken = tokens.refresh_token;
      existingToken.tokenType = tokens.token_type;
      existingToken.expiresIn = tokens.expires_in;
      existingToken.expiresAt = tokens.expires_at || Date.now() + tokens.expires_in * 1000;
      existingToken.scope = tokens.scope;

      await this.tokenRepository.save(existingToken);
      this.logger.log(`Updated tokens for user ${userId}`);
    } else {
      await this.saveTokens(userId, tokens);
    }
  }

  async deleteTokens(userId: string): Promise<void> {
    await this.tokenRepository.delete({ userId });
    this.logger.log(`Deleted tokens for user ${userId}`);
  }

  async isAuthenticated(userId: string): Promise<boolean> {
    const tokens = await this.getTokens(userId);
    return tokens !== null;
  }
}
