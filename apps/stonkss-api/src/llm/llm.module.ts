import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { LLMService } from './llm.service';
import { LLMProviderFactory } from './providers/llm-provider.factory';
import { LLMResolver } from './llm.resolver';
import { TradingAnalysisService } from './services/trading-analysis.service';

/**
 * LLM Integration Module
 *
 * Provides LLM API key management for multiple providers:
 * - OpenAI (GPT models)
 * - Anthropic Claude
 * - xAI Grok (coming soon)
 * - Google Gemini (coming soon)
 *
 * Features:
 * - User-specific API key management
 * - Encrypted API key storage (AES-256-GCM)
 * - API key validation
 * - Provider-agnostic interface
 * - GraphQL API for key management
 * - AI-powered trading analysis
 *
 * @remarks
 * All API keys are stored encrypted in the database.
 * Each user can configure their own API keys for each provider.
 */
@Module({
  imports: [TypeOrmModule.forFeature([UserApiKey]), HttpModule],
  providers: [LLMService, LLMProviderFactory, LLMResolver, TradingAnalysisService],
  exports: [LLMService, TradingAnalysisService],
})
export class LLMModule {}
