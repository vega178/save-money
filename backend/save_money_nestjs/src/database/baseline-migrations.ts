/**
 * One-off step for a database whose tables were created by TypeORM `synchronize` (any
 * database used before migrations existed). It records the migrations whose tables are
 * already there as applied, so `migration:run` only adds what is missing.
 *
 *   npm run migration:baseline          (from source)
 *   npm run migration:baseline:prod     (inside the production image)
 *
 * Safe to run more than once. It never creates or changes application tables.
 */
import dataSource from './data-source';

/** Each migration and a table that only exists once that migration has been applied. */
const BASELINE: { name: string; timestamp: number; table: string }[] = [
  { name: 'InitialSchema1796706422814', timestamp: 1796706422814, table: 'users' },
  { name: 'AddGoals1796706422815', timestamp: 1796706422815, table: 'goals' },
];

async function main() {
  await dataSource.initialize();
  try {
    // Creates the `migrations` table if it is missing.
    await dataSource.showMigrations();
    const runner = dataSource.createQueryRunner();
    try {
      for (const m of BASELINE) {
        const [{ n }] = await runner.query('SELECT COUNT(*) AS n FROM `migrations` WHERE `name` = ?', [m.name]);
        if (Number(n) > 0) {
          console.log(`${m.name}: already recorded`);
        } else if (await runner.hasTable(m.table)) {
          await runner.query('INSERT INTO `migrations` (`timestamp`, `name`) VALUES (?, ?)', [m.timestamp, m.name]);
          console.log(`${m.name}: tables exist, marked as applied`);
        } else {
          console.log(`${m.name}: tables missing, left for migration:run`);
        }
      }
    } finally {
      await runner.release();
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
