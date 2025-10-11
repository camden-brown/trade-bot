# Database Migration Guide

## Overview

This guide documents the database migration strategy for Stonkss AI, focusing on using **TypeORM's API** instead of raw SQL for better type safety and maintainability.

## Migration Philosophy

### ✅ Use TypeORM API (Recommended)
```typescript
await queryRunner.createTable(new Table({
  name: 'users',
  columns: [/* ... */]
}));
```

### ❌ Avoid Raw SQL
```typescript
await queryRunner.query(`CREATE TABLE users (...)`);
```

## Benefits of ORM Approach

| Benefit | Description |
|---------|-------------|
| **Type Safety** | TypeScript validates all operations at compile time |
| **Database Agnostic** | Works across PostgreSQL, MySQL, SQLite, etc. |
| **Self-Documenting** | Clear object structure vs SQL strings |
| **IDE Support** | Autocomplete and IntelliSense |
| **Easier Rollbacks** | `down()` methods mirror `up()` exactly |

## Migration Commands

```bash
# Create a new migration
npm run migration:create -- MigrationName

# Generate migration from entity changes
npm run migration:generate -- MigrationName

# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

## Migration Structure

### Basic Template

```typescript
import { 
  MigrationInterface, 
  QueryRunner, 
  Table, 
  TableIndex, 
  TableForeignKey 
} from "typeorm";

export class CreateUsersTable1234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create table, indexes, foreign keys
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reverse all operations from up()
  }
}
```

## Common Operations

### Creating Tables

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.createTable(
    new Table({
      name: 'users',
      columns: [
        {
          name: 'id',
          type: 'uuid',
          isPrimary: true,
          generationStrategy: 'uuid',
          default: 'uuid_generate_v4()',
        },
        {
          name: 'email',
          type: 'varchar',
          length: '255',
          isNullable: false,
          isUnique: true,
        },
        {
          name: 'created_at',
          type: 'timestamp',
          default: 'now()',
          isNullable: false,
        },
      ],
    }),
    true, // ifNotExists
  );
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.dropTable('users');
}
```

### Adding Foreign Keys

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.createForeignKey(
    'posts',
    new TableForeignKey({
      name: 'fk_posts_user',
      columnNames: ['user_id'],
      referencedTableName: 'users',
      referencedColumnNames: ['id'],
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    }),
  );
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.dropForeignKey('posts', 'fk_posts_user');
}
```

### Creating Indexes

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.createIndex(
    'users',
    new TableIndex({
      name: 'idx_users_email',
      columnNames: ['email'],
      isUnique: true,
    }),
  );
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.dropIndex('users', 'idx_users_email');
}
```

### Adding Unique Constraints

```typescript
// Method 1: In table definition
await queryRunner.createTable(
  new Table({
    name: 'user_settings',
    columns: [/* ... */],
    uniques: [
      {
        name: 'uq_user_setting_key',
        columnNames: ['user_id', 'setting_key'],
      },
    ],
  }),
  true,
);

// Method 2: Separately
await queryRunner.createUniqueConstraint(
  'user_settings',
  new TableUnique({
    name: 'uq_user_setting_key',
    columnNames: ['user_id', 'setting_key'],
  }),
);
```

### Modifying Columns

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.changeColumn(
    'users',
    'email',
    new TableColumn({
      name: 'email',
      type: 'varchar',
      length: '500', // Changed from 255
      isNullable: false,
    }),
  );
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.changeColumn(
    'users',
    'email',
    new TableColumn({
      name: 'email',
      type: 'varchar',
      length: '255', // Original
      isNullable: false,
    }),
  );
}
```

### Renaming Tables

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.renameTable('old_table_name', 'new_table_name');
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.renameTable('new_table_name', 'old_table_name');
}
```

### Adding Columns

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.addColumn(
    'users',
    new TableColumn({
      name: 'phone_number',
      type: 'varchar',
      length: '20',
      isNullable: true,
    }),
  );
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.dropColumn('users', 'phone_number');
}
```

## Real-World Examples

### Example 1: User Table

```typescript
export class CreateUsersTable1699123456789 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'username',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'users',
      new TableIndex({
        name: 'idx_users_email',
        columnNames: ['email'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('users', 'idx_users_email');
    await queryRunner.dropTable('users');
  }
}
```

### Example 2: Many-to-One Relationship

```typescript
export class CreateDiscordBotsTable1760190456820 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'discord_bots',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'bot_token',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
        ],
      }),
      true,
    );

    // Foreign key to users table
    await queryRunner.createForeignKey(
      'discord_bots',
      new TableForeignKey({
        name: 'fk_discord_bots_user',
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    // Index for faster lookups
    await queryRunner.createIndex(
      'discord_bots',
      new TableIndex({
        name: 'idx_discord_bots_user_id',
        columnNames: ['user_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('discord_bots', 'idx_discord_bots_user_id');
    await queryRunner.dropForeignKey('discord_bots', 'fk_discord_bots_user');
    await queryRunner.dropTable('discord_bots');
  }
}
```

## Best Practices

### 1. Always Provide Rollback Logic

```typescript
// ✅ Good
public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.dropIndex('table', 'index_name');
  await queryRunner.dropForeignKey('table', 'fk_name');
  await queryRunner.dropTable('table');
}

// ❌ Bad
public async down(queryRunner: QueryRunner): Promise<void> {
  // Empty - can't rollback!
}
```

### 2. Clean Up in Reverse Order

```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.createTable(table);     // 1
  await queryRunner.createForeignKey(fk);   // 2
  await queryRunner.createIndex(index);     // 3
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.dropIndex(index);       // 3 (reverse)
  await queryRunner.dropForeignKey(fk);     // 2
  await queryRunner.dropTable(table);       // 1
}
```

### 3. Use Descriptive Names

```typescript
// ✅ Good
'fk_discord_bots_user'
'idx_users_email'
'uq_user_api_keys_provider'

// ❌ Bad
'fk_1'
'index1'
'unique_constraint'
```

### 4. Add Indexes for Foreign Keys

```typescript
// Always add index for foreign key columns
await queryRunner.createIndex(
  'posts',
  new TableIndex({
    name: 'idx_posts_user_id',
    columnNames: ['user_id'],
  }),
);
```

### 5. Use Transactions Implicitly

TypeORM migrations run in transactions by default. If any operation fails, the entire migration rolls back.

## Testing Migrations

### 1. Test Forward Migration
```bash
npm run migration:run
```

### 2. Test Rollback
```bash
npm run migration:revert
```

### 3. Test Re-applying
```bash
npm run migration:run
```

### 4. Verify in Database
```bash
psql -d stonkss -c "\dt"  # List tables
psql -d stonkss -c "\d table_name"  # Describe table
```

## Common Issues & Solutions

### Issue: Foreign Key References Non-Existent Table

```typescript
// ❌ Problem: References 'users' but table is 'user'
referencedTableName: 'users'

// ✅ Solution: Use correct table name
referencedTableName: 'user'
```

### Issue: Migration Fails with Circular Dependencies

```typescript
// ❌ Problem: Table entities imported cause circular deps
import { User } from '../entities/user.entity';

// ✅ Solution: Don't import entities in migrations
// Use plain TypeORM objects
```

### Issue: ts-node vs tsx

```typescript
// ✅ Solution: Use ts-node with proper tsconfig
// See tsconfig.typeorm.json with:
// - emitDecoratorMetadata: true
// - experimentalDecorators: true
```

## Migration History

| Timestamp | Migration | Description |
|-----------|-----------|-------------|
| 1699123456789 | CreateUsersTable | Initial user table |
| 1760123491123 | CreateSchwabTokensTable | Schwab OAuth tokens |
| 1760187379996 | RenameTokensToIntegrationTokens | Generic token table |
| 1760190456820 | CreateDiscordBotsTable | Discord bot credentials |
| 1760190468573 | CreateUserApiKeysTable | User API keys storage |

## Related Documentation

- [Architecture Overview](../architecture/integration-token-system.md)
- [TypeORM Documentation](https://typeorm.io/migrations)
- [PostgreSQL Data Types](https://www.postgresql.org/docs/current/datatype.html)

---

**Last Updated**: October 11, 2025
