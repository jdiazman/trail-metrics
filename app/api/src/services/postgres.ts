import pool from 'pg'
import { getConfig } from '../config/config.ts'

const config = getConfig()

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
export const postgresClient = new pool.Pool({
  host: config.database.host,
  port: config.database.port,
  user: config.database.username,
  password: config.database.password,
  database: config.database.database,
})

/**
 * Executes a SQL query against the PostgreSQL database.
 *
 * @param text - The SQL query string to be executed.
 * @param params - Optional array of parameters to be used in the SQL query.
 * @returns A promise that resolves to the result of the query execution.
 *
 * @remarks
 * This function acquires a client from the PostgreSQL connection pool, executes the query,
 * and releases the client back to the pool after execution. It is recommended to use this
 * function for executing queries to ensure proper resource management.
 */
export const query = async (text: string, params?: any[]) => {
  const client = await postgresClient.connect()
  try {
    const res = await client.query(text, params)
    return res
  } finally {
    client.release()
  }
}