import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';

const baseConfig = {
  type: 'postgres' as const,
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USERNAME || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'password',
  database: process.env.DATABASE_NAME || 'stonkss_db',
  entities: ['src/users/entities/*.entity.ts', 'src/schwab/entities/*.entity.ts'],
  migrations: ['src/migrations/*.ts'],
};

export const getDatabaseConfig = (): TypeOrmModuleOptions => ({
  ...baseConfig,
  synchronize: process.env.NODE_ENV !== 'production',
});

export const getDataSourceConfig = (): DataSourceOptions => ({
  ...baseConfig,
  synchronize: false, // Always disable for CLI operations
});
