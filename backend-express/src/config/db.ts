import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, '../../../backend/core-api/recruitment_dev.db');
const db = new Database(dbPath, { verbose: console.log });
db.pragma('journal_mode = WAL');

export default db;
