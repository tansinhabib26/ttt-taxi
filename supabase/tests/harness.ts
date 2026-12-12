import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Runs the real migrations in an in-memory Postgres (PGlite) with the small
 * parts of Supabase they rely on: the auth schema, auth.uid(), the
 * `authenticated` role and the realtime publication. Queries made through
 * `as(user)` run as that signed-in user, so row level security applies.
 */
export async function createDb() {
  const db = new PGlite()
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
    create role authenticated nologin;
    create role anon nologin;
    create publication supabase_realtime;
  `)
  const dir = join(import.meta.dirname, '..', 'migrations')
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(dir, f), 'utf8'))
  }
  // The grants Supabase gives the authenticated role by default; RLS does the rest.
  await db.exec(`
    grant usage on schema public, auth to authenticated, anon;
    grant all on all tables in schema public to authenticated;
    grant execute on all functions in schema public to authenticated;
    grant execute on function auth.uid() to authenticated, anon;
  `)

  let n = 0
  const newUser = async (name: string) => {
    const id = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${name}@test.fi`, { full_name: name }])
    return id
  }

  /** Run one statement as a signed-in user, inside a transaction, like a Supabase API call. */
  const as = async <T = Record<string, unknown>>(userId: string, sql: string, params: unknown[] = []) => {
    await db.exec(`begin; select set_config('request.jwt.sub', '${userId}', true); set local role authenticated;`)
    try {
      const res = await db.query<T>(sql, params)
      await db.exec('commit')
      return res.rows
    } catch (e) {
      await db.exec('rollback')
      throw e
    }
  }

  return { db, newUser, as }
}

export const place = (name: string, lat: number, lng: number) => ({ id: name, name, pos: [lat, lng] })
export const CENTRAL = place('Central', 60.171, 24.9414)
export const AIRPORT = place('Airport', 60.3172, 24.9633)
