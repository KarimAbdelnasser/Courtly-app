/*
 * Test environment. Integration tests run against embedded Postgres
 * (PGlite) and never touch DATABASE_URL. The real-Postgres race suite
 * runs only when TEST_DATABASE_URL is set, and only against that
 * database — pointing a shell at production can't wipe it.
 */
process.env.COURTLY_QUIET = '1';
process.env.JWT_SECRET = 'courtly-test-secret';
process.env.RATE_LIMIT = 'off'; // the rate-limit test toggles this itself

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else {
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  delete process.env.DATABASE_URL_UNPOOLED;
}
