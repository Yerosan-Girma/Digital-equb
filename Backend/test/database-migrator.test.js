const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { DatabaseMigrator } = require('../src/database/migrator');
const { pool } = require('../src/config/db');

after(async () => {
  await pool.end();
});

test('migration v6 is skipped unless explicitly enabled', () => {
  const previousValue = process.env.RUN_MIGRATION_V6;

  try {
    delete process.env.RUN_MIGRATION_V6;
    assert.equal(
      DatabaseMigrator.getMigrationFiles().includes('migration_v6.sql'),
      false
    );

    process.env.RUN_MIGRATION_V6 = 'true';
    assert.equal(
      DatabaseMigrator.getMigrationFiles().includes('migration_v6.sql'),
      true
    );
  } finally {
    if (previousValue === undefined) {
      delete process.env.RUN_MIGRATION_V6;
    } else {
      process.env.RUN_MIGRATION_V6 = previousValue;
    }
  }
});
