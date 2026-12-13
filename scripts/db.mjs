import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'

// Tests use a fresh database. The preview can open a private local file
// and run exactly the numbered D1 migrations it hasn't seen yet.
export function database(file = ':memory:') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
  try {
    const { user_version } = db.prepare('PRAGMA user_version').get()
    const migrations = fs
      .readdirSync('drizzle')
      .filter((f) => /^\d+_.*\.sql$/.test(f))
      .sort()
    for (const filename of migrations.slice(user_version))
      db.exec(fs.readFileSync(path.join('drizzle', filename), 'utf8'))
    db.exec('PRAGMA user_version=' + migrations.length + '; COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    db.close()
    throw e
  }
  return {
    close: () => db.close(),
    // D1 executes a batch in one transaction, including constraint checks.
    batch(statements) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const results = statements.map((st) => st.all())
        db.exec('COMMIT')
        return results
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    prepare(sql) {
      const st = db.prepare(sql)
      return {
        bind(...args) {
          return {
            run: () => st.run(...args),
            first: () => st.get(...args),
            all: () => ({ results: st.all(...args) }),
          }
        },
      }
    },
  }
}
export const adapter = database()
