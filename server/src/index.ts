import { createUserRepository } from './repositories/user-repository.js'
import { createApp } from './app.js'
import { jwtKey, serverSettings } from './config.js'
import { openDatabase } from './db/database.js'
import { todayIn } from './domain/calendar-date.js'
import { createOrderRepository } from './repositories/order-repository.js'

let settings
try {
  settings = { ...serverSettings(), key: jwtKey() }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}

const { port, databasePath, timeZone } = settings
const db = openDatabase(databasePath)
const app = createApp(createOrderRepository(db), () => todayIn(timeZone), createUserRepository(db), settings.key)

app.listen(port, error => {
  if (error) {
    console.error(`Could not listen on port ${port}:`, error)
    db.close()
    process.exitCode = 1
    return
  }
  console.log(`API listening at http://localhost:${port}`)
})
