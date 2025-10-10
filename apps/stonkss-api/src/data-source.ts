import { DataSource } from 'typeorm';
import { getDataSourceConfig } from './config/database.config';

export const AppDataSource = new DataSource(getDataSourceConfig());
