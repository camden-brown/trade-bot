import 'dotenv/config';
import { AppDataSource } from '../data-source';
import * as repl from 'repl';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Interactive REPL for database operations
 * Similar to Rails console
 *
 * Usage:
 *   npm run console
 *
 * Example commands:
 *   const users = await User.find()
 *   const user = await User.findOne({ where: { id: 'uuid' } })
 *   const newUser = User.create({ email: 'test@example.com' })
 *   await newUser.save()
 *   await user.remove()
 *
 * Note: All entities and custom repositories are automatically loaded
 */

interface CustomRepository {
  name: string;
  instance: unknown;
}

/**
 * Dynamically loads all custom repository classes from the codebase
 */
async function loadCustomRepositories(): Promise<CustomRepository[]> {
  const repositories: CustomRepository[] = [];
  const srcDir = path.join(__dirname, '..');

  /**
   * Recursively finds all *repository.ts files
   */
  function findRepositoryFiles(dir: string): string[] {
    const files: string[] = [];

    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory() && entry.name !== 'node_modules') {
          files.push(...findRepositoryFiles(fullPath));
        } else if (
          entry.isFile() &&
          entry.name.endsWith('.repository.ts') &&
          !entry.name.endsWith('.spec.ts')
        ) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // Skip directories we can't read
    }

    return files;
  }

  const repositoryFiles = findRepositoryFiles(srcDir);

  for (const filePath of repositoryFiles) {
    try {
      const module = await import(filePath);

      // Find all exported classes that look like repositories
      for (const [exportName, exportValue] of Object.entries(module)) {
        if (typeof exportValue === 'function' && exportName.endsWith('Repository')) {
          try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const RepositoryClass = exportValue as any;
            const instance = new RepositoryClass(AppDataSource);
            const repoName = exportName.replace('Repository', 'Repo');

            repositories.push({
              name: repoName,
              instance,
            });
          } catch (error) {
            // Skip if we can't instantiate
          }
        }
      }
    } catch (error) {
      // Skip files that can't be imported
    }
  }

  return repositories;
}

/**
 * Loads entities and repositories into the REPL context
 */
async function loadContext(replServer: repl.REPLServer): Promise<void> {
  // Clear module cache to pick up changes
  Object.keys(require.cache).forEach((key) => {
    if (
      key.includes('/entities/') ||
      key.includes('/repositories/') ||
      key.includes('.entity.ts') ||
      key.includes('.repository.ts')
    ) {
      delete require.cache[key];
    }
  });

  // Get all entities from TypeORM metadata
  const entities = AppDataSource.entityMetadatas;

  // Load all custom repositories dynamically
  const customRepositories = await loadCustomRepositories();

  // Dynamically make all entity repositories available in the REPL context
  entities.forEach((entity) => {
    const repository = AppDataSource.getRepository(entity.target);
    replServer.context[entity.name] = repository;
  });

  // Add custom repositories with helper methods
  customRepositories.forEach((repo) => {
    replServer.context[repo.name] = repo.instance;
  });

  // Add AppDataSource for raw queries
  replServer.context.AppDataSource = AppDataSource;

  return;
}

async function startConsole() {
  console.log('🚀 Initializing database connection...\n');

  try {
    await AppDataSource.initialize();
    console.log('✅ Database connected!\n');

    // Get all entities from TypeORM metadata
    const entities = AppDataSource.entityMetadatas;
    const entityNames = entities.map((entity) => entity.name).sort();

    // Load all custom repositories dynamically
    const customRepositories = await loadCustomRepositories();

    console.log('📚 Available entities:');
    entityNames.forEach((name) => {
      console.log(`   - ${name}`);
    });

    if (customRepositories.length > 0) {
      console.log('\n📦 Custom Repositories (with helper methods):');
      customRepositories.forEach((repo) => {
        console.log(`   - ${repo.name}`);
      });
    }

    console.log('\n�💡 Example commands:');
    console.log('   // Basic repository methods:');
    console.log('   const users = await User.find()');
    console.log('   const user = await User.findOne({ where: { id: "uuid" } })');
    console.log('');
    console.log('   // Custom repository methods (with relations):');
    console.log('   const user = await UserRepo.findWithApiKeys("uuid")');
    console.log('   const user = await UserRepo.findWithAllRelations("uuid")');
    console.log('   const users = await UserRepo.findActiveUsersWithApiKeys()');
    console.log('\n🔍 Use .tables to see all tables');
    console.log('📦 Use .models to list available entities');
    console.log('🔄 Use .reload to reload entities and repositories');
    console.log('� Type .exit or press Ctrl+D to exit\n');

    const replServer = repl.start({
      prompt: 'stonkss-api > ',
      useColors: true,
    });

    // Load initial context
    await loadContext(replServer);

    // Add custom commands
    replServer.defineCommand('reload', {
      help: 'Reload entities and repositories',
      async action() {
        console.log('\n🔄 Reloading entities and repositories...');
        try {
          await loadContext(replServer);
          const reloadedEntities = AppDataSource.entityMetadatas;
          const reloadedRepos = await loadCustomRepositories();

          console.log(
            `✅ Reloaded ${reloadedEntities.length} entities and ${reloadedRepos.length} custom repositories\n`,
          );
        } catch (error) {
          console.error('❌ Failed to reload:', error);
        }
        this.displayPrompt();
      },
    });

    // Add custom commands
    replServer.defineCommand('tables', {
      help: 'List all database tables',
      action() {
        console.log('\n📋 Available tables:');
        AppDataSource.entityMetadatas.forEach((entity) => {
          console.log(`   - ${entity.tableName} (${entity.name})`);
        });
        console.log('');
        this.displayPrompt();
      },
    });

    replServer.defineCommand('models', {
      help: 'List all available models',
      action() {
        console.log('\n📦 Available models:');
        const sortedEntities = AppDataSource.entityMetadatas.map((e) => e.name).sort();
        sortedEntities.forEach((name) => {
          console.log(`   - ${name}`);
        });
        console.log('');
        this.displayPrompt();
      },
    });

    // Clean up on exit
    replServer.on('exit', async () => {
      console.log('\n👋 Closing database connection...');
      await AppDataSource.destroy();
      console.log('✅ Goodbye!\n');
      process.exit(0);
    });
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
}

startConsole();
