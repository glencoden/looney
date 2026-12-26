import type { IncomingChatMessage } from '@looney/domain/chat'
import { DatabaseSync } from 'node:sqlite'

/**
 * What has to outlive the process: the messages that still have to reach the
 * ingest endpoint, in the order they came, and the names people were seen with.
 */
export class Store {
    private readonly db: DatabaseSync

    constructor(path: string) {
        this.db = new DatabaseSync(path)
        // A message is on the disk before `add` returns.
        this.db.exec(`
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = FULL;
            CREATE TABLE IF NOT EXISTS outbox (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                message TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS rejected (
                id INTEGER PRIMARY KEY,
                message TEXT NOT NULL,
                error TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sender (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL
            );
        `)
    }

    add(message: IncomingChatMessage) {
        this.db
            .prepare('INSERT INTO outbox (message) VALUES (?)')
            .run(JSON.stringify(message))
    }

    /** The oldest ones. They stay until they are removed. */
    next(count: number): { id: number; message: IncomingChatMessage }[] {
        const rows = this.db
            .prepare('SELECT id, message FROM outbox ORDER BY id LIMIT ?')
            .all(count) as { id: number; message: string }[]

        return rows.map(({ id, message }) => ({
            id,
            message: JSON.parse(message) as IncomingChatMessage,
        }))
    }

    /** All up to this one. */
    removeThrough(id: number) {
        this.db.prepare('DELETE FROM outbox WHERE id <= ?').run(id)
    }

    /** Puts one aside that will never be taken, so that it holds up no other. */
    reject(id: number, error: string) {
        this.db
            .prepare(
                'INSERT INTO rejected SELECT id, message, ? FROM outbox WHERE id = ?'
            )
            .run(error, id)
        this.db.prepare('DELETE FROM outbox WHERE id = ?').run(id)
    }

    count(table: 'outbox' | 'rejected'): number {
        const row = this.db
            .prepare(`SELECT count(*) AS count FROM ${table}`)
            .get() as { count: number }

        return row.count
    }

    rememberName(senderId: string, name: string) {
        this.db
            .prepare(
                'INSERT INTO sender VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name'
            )
            .run(senderId, name)
    }

    nameOf(senderId: string): string | undefined {
        const row = this.db
            .prepare('SELECT name FROM sender WHERE id = ?')
            .get(senderId) as { name: string } | undefined

        return row?.name
    }

    close() {
        this.db.close()
    }
}
