import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { DiscordAuthorizationService } from '../services/discord-authorization.service';

/**
 * Base handler for authorization-related commands.
 */
abstract class BaseAuthorizationCommandHandler extends BaseCommandHandler {
  constructor(
    protected readonly authorizationService: DiscordAuthorizationService,
    loggerContext: string,
  ) {
    super(loggerContext);
  }
}

/**
 * Handler for !authorize command.
 * Grants Discord user access to bot commands.
 */
@Injectable()
export class AuthorizeCommandHandler extends BaseAuthorizationCommandHandler {
  constructor(authorizationService: DiscordAuthorizationService) {
    super(authorizationService, AuthorizeCommandHandler.name);
  }

  getCommandName(): string {
    return 'authorize';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await this.authorizationService.handleAuthorizeCommand(message, args, userId);
  }
}

/**
 * Handler for !revoke command.
 * Revokes Discord user access to bot commands.
 */
@Injectable()
export class RevokeCommandHandler extends BaseAuthorizationCommandHandler {
  constructor(authorizationService: DiscordAuthorizationService) {
    super(authorizationService, RevokeCommandHandler.name);
  }

  getCommandName(): string {
    return 'revoke';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await this.authorizationService.handleRevokeCommand(message, userId);
  }
}

/**
 * Handler for !authorized command.
 * Lists all authorized Discord users.
 */
@Injectable()
export class AuthorizedCommandHandler extends BaseAuthorizationCommandHandler {
  constructor(authorizationService: DiscordAuthorizationService) {
    super(authorizationService, AuthorizedCommandHandler.name);
  }

  getCommandName(): string {
    return 'authorized';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await this.authorizationService.handleAuthorizedCommand(message, userId);
  }
}

/**
 * Handler for !authchannel command.
 * Authorizes a Discord channel for bot commands.
 */
@Injectable()
export class AuthorizeChannelCommandHandler extends BaseAuthorizationCommandHandler {
  constructor(authorizationService: DiscordAuthorizationService) {
    super(authorizationService, AuthorizeChannelCommandHandler.name);
  }

  getCommandName(): string {
    return 'authchannel';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await this.authorizationService.handleAuthorizeChannelCommand(message, args, userId);
  }
}

/**
 * Handler for !deauthchannel command.
 * Removes channel authorization.
 */
@Injectable()
export class DeauthorizeChannelCommandHandler extends BaseAuthorizationCommandHandler {
  constructor(authorizationService: DiscordAuthorizationService) {
    super(authorizationService, DeauthorizeChannelCommandHandler.name);
  }

  getCommandName(): string {
    return 'deauthchannel';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await this.authorizationService.handleDeauthorizeChannelCommand(message, args, userId);
  }
}
