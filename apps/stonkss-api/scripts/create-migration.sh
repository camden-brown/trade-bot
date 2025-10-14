#!/bin/bash

# Script to create or generate TypeORM migrations with unique timestamps
# Usage: 
#   ./scripts/create-migration.sh create MigrationName    (empty template)
#   ./scripts/create-migration.sh generate MigrationName  (auto-generate from entities)
#   ./scripts/create-migration.sh MigrationName           (defaults to create)

set -e

MODE="create"
MIGRATION_NAME=""

# Parse arguments
if [ "$1" == "create" ] || [ "$1" == "generate" ]; then
  MODE=$1
  MIGRATION_NAME=$2
else
  MIGRATION_NAME=$1
fi

# Check if migration name is provided
if [ -z "$MIGRATION_NAME" ]; then
  echo "❌ Error: Migration name is required"
  echo ""
  echo "Usage:"
  echo "  npm run migration:create MigrationName           # Empty template (manual)"
  echo "  npm run migration:generate MigrationName         # Auto-generate from entities"
  echo ""
  echo "Examples:"
  echo "  npm run migration:create CreateUsersTable"
  echo "  npm run migration:generate UpdateUserSchema"
  exit 1
fi

TIMESTAMP=$(date +%s%3N)
MIGRATIONS_DIR="src/migrations"
FILE_NAME="${TIMESTAMP}-${MIGRATION_NAME}.ts"
FULL_PATH="${MIGRATIONS_DIR}/${FILE_NAME}"

if [ "$MODE" == "generate" ]; then
  echo "🔄 Generating migration from entity changes: ${MIGRATION_NAME}"
  echo "⏰ Timestamp: ${TIMESTAMP}"
  echo "📊 Comparing entities to database schema..."
  echo ""
  
  npx ts-node -P tsconfig.typeorm.json ../../node_modules/typeorm/cli.js migration:generate "src/migrations/${TIMESTAMP}-${MIGRATION_NAME}" -d src/data-source.ts --pretty
  
  echo ""
  echo "✅ Migration generated successfully!"
  echo "📁 File: ${FILE_NAME}"
  
else
  echo "📝 Creating empty migration: ${MIGRATION_NAME}"
  echo "⏰ Timestamp: ${TIMESTAMP}"
  echo "📁 File: ${FILE_NAME}"
  
  # Create the migration file
  cat > "${FULL_PATH}" << EOF
import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration: ${MIGRATION_NAME}
 * 
 * TODO: Add migration description here
 */
export class ${MIGRATION_NAME}${TIMESTAMP} implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // TODO: Implement migration
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // TODO: Implement rollback
  }
}
EOF
  
  echo "✅ Migration created successfully!"
fi

echo ""
echo "Next steps:"
echo "  1. Review/edit: ${FULL_PATH}"
if [ "$MODE" == "create" ]; then
  echo "  2. Implement the up() and down() methods"
fi
echo "  3. Run: npm run migration:run"
echo ""
echo "💡 Tips:"
echo "  - Use TypeORM API methods (createTable, addColumn, etc.) instead of raw SQL"
echo "  - Always implement down() for rollback support"
echo "  - Use queryRunner.getTable() to dynamically discover constraints in down()"
