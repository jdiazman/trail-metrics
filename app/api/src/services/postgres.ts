import pg from 'pg'

/**
 * PostgreSQL singleton client instance for database operations.
 * This client is configured to connect to the PostgreSQL database using the connection string
 * specified in the environment variable `DATABASE_URL`.
 *
 * @remarks
 * Ensure that the `DATABASE_URL` environment variable is set before using this client.
 * The connection string should follow the format:
 * `postgres://username:password@host:port/database`
 */
const client = new pg.Client(process.env.DATABASE_URL)