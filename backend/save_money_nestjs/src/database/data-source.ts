/**
 * Data source for the TypeORM CLI (migration:generate / run / revert / show).
 * Reads the same DB_* variables as the app. The app itself does not import this file.
 *
 *   npm run migration:generate -- src/database/migrations/AddSomething
 *   npm run migration:run
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ENTITIES, MIGRATIONS } from './entities';

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '3306', 10),
  username: process.env.DB_USERNAME ?? 'root',
  password: process.env.DB_PASSWORD ?? 'rootpassword',
  database: process.env.DB_DATABASE ?? 'db_save_money',
  entities: ENTITIES,
  migrations: MIGRATIONS,
  synchronize: false,
});
