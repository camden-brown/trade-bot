#!/bin/bash
# Script to generate a TypeORM migration from entity changes
# Usage: ./generate-migration.sh MigrationName

if [ -z "$1" ]; then
  echo "Error: Migration name is required"
  echo "Usage: npm run migration:generate -- MigrationName"
  exit 1
fi

cd "$(dirname "$0")/.."
npx ts-node -P tsconfig.typeorm.json ../../node_modules/typeorm/cli.js migration:generate "src/migrations/$1" -d src/data-source.ts --pretty
