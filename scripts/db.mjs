import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
const db = new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_duels.sql', 'utf8'))
export const adapter = {
  prepare(sql) {
    let st = db.prepare(sql)
    return {
      bind(...args) {
        return { run: () => st.run(...args), first: () => st.get(...args) }
      },
    }
  },
}
