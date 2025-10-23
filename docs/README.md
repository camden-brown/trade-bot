# Stonkss AI Documentation

Welcome to the Stonkss AI documentation! This directory contains comprehensive documentation for the project architecture, features, and development guides.

## 📁 Documentation Structure

### 🏗️ [Architecture](./architecture/)
System architecture, design patterns, and integration documentation.

- **[Broker Hybrid Approach](./architecture/broker-hybrid-approach.md)** - ⭐ **NEW**: Generic vs provider-specific implementation guide
- [Broker Abstraction Layer](./architecture/broker-abstraction.md) - Unified interface for common broker operations
- [Alpaca Integration](./architecture/alpaca-integration.md) - Free paper trading integration with Alpaca Markets
- [Alpaca Database Credentials](./architecture/alpaca-database-credentials.md) - Per-user encrypted API key storage implementation
- **[Alpaca Auth Error Handling](./architecture/alpaca-auth-error-handling.md)** - ⭐ **NEW**: Handling expired/invalid credentials gracefully
- [Integration Token System](./architecture/integration-token-system.md) - Generic token management for third-party OAuth integrations
- [LLM Integration](./architecture/llm-integration.md) - Multi-provider LLM API key management with encryption
- **[LLM Tools Optimization](./architecture/llm-tools-optimization.md)** - ⭐ **NEW**: Avoiding over-generalization in LLM tool design
- [Discord Command Handler Refactoring](./architecture/discord-command-handler-refactoring.md) - Handler-based command architecture pattern
- [Discord DM Service](./architecture/discord-dm-service.md) - Dedicated service for DM-only financial commands
- [Trading Scanner System](./architecture/trading-scanner-system.md) - Real-time market scanning and analysis
- [Trading Strategy](./architecture/trading-strategy.md) - Algorithmic trading logic and execution
- [Strategy Entry/Exit Conditions](./architecture/strategy-entry-exit-conditions.md) - Strongly-typed condition system for trading strategies
- **[Strategy Market Data Integration](./architecture/strategy-market-data-integration.md)** - Bridge between Alpaca data and strategy evaluation
- **[Technical Analysis System](./architecture/technical-analysis-system.md)** - ⭐ **NEW**: Custom-built RSI, MACD, Moving Averages, Support/Resistance, Fibonacci calculators

### 🚀 [MVP Documentation](./mvp/)
Minimum Viable Product specifications and implementation guides.

- [Discord Bot MVP](./mvp/discord-bot-mvp.md) - White-label Discord bot setup guide
- [Discord MVP Summary](./mvp/discord-mvp-summary.md) - Implementation summary and next steps

### 📖 [User Guides](./guides/)
Setup guides, how-tos, and operational documentation.

- [Discord Bot Setup](./guides/discord-bot-setup.md) - Creating and configuring Discord bots
- [Discord Bot Auto-Start](./guides/discord-bot-auto-start.md) - Bot lifecycle and startup behavior
- [Discord Authorization](./guides/discord-authorization.md) - User permission system
- [Discord Channel Authorization](./guides/discord-channel-authorization.md) - Restrict bot responses to specific channels
- [Discord DM-Only Commands](./guides/discord-dm-commands.md) - Private message routing for sensitive data
- [Discord Seed Script](./guides/discord-seed-script.md) - Database seeding for local development
- [Database Console Alternatives](./guides/database-console-alternatives.md) - Rails console equivalents in NestJS
- [API Key Encryption](./guides/encryption.md) - Using encrypted columns for sensitive data
- [Claude API Key Setup](./guides/claude-api-key-setup.md) - Setting up Anthropic Claude API keys
- **[Claude API Testing](./guides/claude-api-testing.md)** - ⭐ **NEW**: Testing Claude API with your credentials
- [LLM GraphQL API](./guides/llm-graphql-api.md) - Managing LLM API keys via GraphQL
- [Broker API Examples](./guides/broker-api-examples.md) - GraphQL queries for unified broker operations
- [Alpaca Paper Trading Setup](./guides/alpaca-paper-trading-setup.md) - Free paper trading with Alpaca Markets
- [Alpaca Quick Start](./guides/alpaca-quick-start.md) - Getting started with Alpaca API integration
- [Alpaca Historical Data](./guides/alpaca-historical-data.md) - Fetching and using historical market data for technical analysis
- [Alpaca GraphQL Historical Data](./guides/alpaca-graphql-historical-data.md) - GraphQL queries for historical market data and RSI calculation
- [Alpaca Historical Complete](./guides/alpaca-historical-complete.md) - Implementation summary and next steps
- [Alpaca Quick Reference](./guides/alpaca-quick-reference.md) - **⚡ Copy-paste queries and code snippets**
- **[Alpaca Auth Error Quick Reference](./guides/alpaca-auth-error-quick-reference.md)** - ⭐ **NEW**: Pattern for handling expired credentials
- **[Scanner Command Test Setup](./guides/scanner-command-test-setup.md)** - ⭐ **NEW**: Test data setup for Discord scanner command
- **[Scanner Claude Testing Guide](./guides/scanner-claude-testing.md)** - ⭐ **NEW**: Testing Claude AI-powered scanner analysis
- **[Scanner Symbol Management](./guides/scanner-symbol-management.md)** - ⭐ **NEW**: Adding and removing symbols from scanners via GraphQL

### 💹 [MVP Features](./mvp/)
Complete feature implementation documentation.

- **[Discord Scanner Claude Integration](./mvp/discord-scanner-claude-integration.md)** - ⭐ **NEW**: Claude AI integration with rich embeds and interactive buttons
- [Discord Scanner Command](./mvp/discord-scanner-command.md) - AI-powered technical analysis command
- [Discord Bot MVP](./mvp/discord-bot-mvp.md) - White-label Discord bot setup guide
- [Discord MVP Summary](./mvp/discord-mvp-summary.md) - Implementation summary and next steps

### 🗄️ [Database Migrations](./migrations/)
Database migration guides and best practices.

- [Migration Refactoring](./migrations/migration-refactor.md) - ORM vs Raw SQL approach

## 🎯 Quick Start Guides

### For Developers
1. Review the [Architecture Overview](./architecture/integration-token-system.md)
2. Understand the [Database Migration Strategy](./migrations/migration-refactor.md)
3. Follow the [Discord Bot MVP Guide](./mvp/discord-bot-mvp.md) for feature implementation

### For Product/Business
1. Read the [Discord MVP Summary](./mvp/discord-mvp-summary.md) for business model overview
2. Understand the white-label SaaS approach
3. Review monetization strategies

## 📚 Key Concepts

### White-Label Architecture
Users provide their own API keys for third-party services (Discord, Finnhub, Schwab), allowing you to monetize the infrastructure without bearing enterprise API costs.

- GraphQL API with Apollo Server

### Integration Token System
Generic, reusable token management supporting multiple OAuth providers:
- Schwab (brokerage)
- Finnhub (market data)
- Extensible for additional providers

### TypeORM Best Practices
All database migrations use TypeORM's API instead of raw SQL for:
- Type safety
- Database independence
- Better maintainability

## 🔗 Related Files

- [Main README](../README.md) - Project overview and setup
- [Copilot Instructions](../.github/copilot-instructions.md) - AI agent development guidelines
- [GraphQL Schema](../schema.gql) - Auto-generated API schema

## 🤝 Contributing

When adding new documentation:
1. Place architecture docs in `docs/architecture/`
2. Place MVP/feature docs in `docs/mvp/`
3. Place user guides in `docs/guides/`
4. Place migration docs in `docs/migrations/`
5. Update this index with links to new documents
6. Follow the existing markdown formatting style

## 📝 Documentation Standards

- Use clear, descriptive headings
- Include code examples where applicable
- Add diagrams for complex architectures (use Mermaid or ASCII)
- Keep examples up-to-date with the codebase
- Include testing/validation steps
- Provide "Next Steps" or "Further Reading" sections

---

**Last Updated**: October 14, 2025  
**Maintainer**: Stonkss AI Team
