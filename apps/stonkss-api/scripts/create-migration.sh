#!/bin/bash
# Script to create a TypeORM migration
# Usage: ./create-migration.sh MigrationName

if [ -z "$1" ]; then
  echo "Error: Migration name is required"
  echo "Usage: npm run migration:create -- MigrationName"
  exit 1
fi

cd "$(dirname "$0")/.."
npx ts-node -P tsconfig.typeorm.json ../../node_modules/typeorm/cli.js migration:create "src/migrations/$1"
