import SQLite from "react-native-sqlite-2";

// ───────────────────────────────────────────────
// Database configuration
// ───────────────────────────────────────────────
const DB_NAME = "eye_for_blind.db";
const DB_VERSION = "1.0";
const DB_DISPLAYNAME = "Eye For Blind Database";
const DB_SIZE = 200000;

const db = SQLite.openDatabase(DB_NAME, DB_VERSION, DB_DISPLAYNAME, DB_SIZE);

// ───────────────────────────────────────────────
// Types
// ───────────────────────────────────────────────
export interface User {
  id: number;
  fullname: string;
  email: string;
  password: string;
  userType?: string | null;
}

// ───────────────────────────────────────────────
// Initialize user table
// ───────────────────────────────────────────────
export async function initUserTable(): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            email TEXT UNIQUE,
            password TEXT NOT NULL,
            userType TEXT
          );`,
          [],
          () => resolve(),
          (_, err) => {
            reject(err);
            return false;
          }
        );
      });
    } catch (err) {
      reject(err);
    }
  });
}

// ───────────────────────────────────────────────
// Create a new user
// ───────────────────────────────────────────────
export async function createUser(user: {
  fullname: string;
  email?: string | null;
  password: string;
  userType?: string | null;
}): Promise<void> {
  const { fullname, email, password, userType } = user;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO users (fullname, email, password, userType)
         VALUES (?, ?, ?, ?);`,
        [fullname, email, password, userType],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

// ───────────────────────────────────────────────
// Find user by email
// ───────────────────────────────────────────────
export function findUserByEmail(email: string): Promise<User | null> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM users WHERE email = ? LIMIT 1;`,
        [email],
        (_, res) => {
          if (res.rows.length > 0) {
            resolve(res.rows.item(0) as User);
          } else {
            resolve(null);
          }
        },
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

// ───────────────────────────────────────────────
// Validate login
// ───────────────────────────────────────────────
export async function validateUser(
  email: string,
  password: string
): Promise<User | null> {
  try {
    const user = await findUserByEmail(email);
    if (!user) return null;
    return user.password === password ? user : null;
  } catch (err) {
    console.error("validateUser error:", err);
    return null;
  }
}

// ───────────────────────────────────────────────
// Reset password
// ───────────────────────────────────────────────
export function resetPassword(email: string, newPassword: string): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE users SET password = ? WHERE email = ?;`,
        [newPassword, email],
        (_, res) => {
          if (res.rowsAffected > 0) resolve();
          else reject(new Error("No user found with this email."));
        },
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}