import SQLite from "react-native-sqlite-2";
import bcrypt from "bcryptjs";

// Set a random fallback for React Native environments where WebCrypto / Node Crypto is not available
bcrypt.setRandomFallback((len: number) => {
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr);
});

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

export interface Trip {
  id: number;
  location: string;
  date: string;
  time: string;
  distance: string;
  user_email?: string;
}

export interface Notification {
  id: number;
  user_email?: string;
  title: string;
  message: string;
  time: string;
  icon: string;
  color: string;
  is_read: number;
}

// ───────────────────────────────────────────────
// Initialize trips table
// ───────────────────────────────────────────────
export async function initTripsTable(): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        // Create table if not exists
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS trips (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            location TEXT NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            distance TEXT NOT NULL
          );`,
          [],
          () => {
            // Check if user_email column exists (migration for older installs)
            tx.executeSql(
              "PRAGMA table_info(trips);",
              [],
              (_, res) => {
                let columnExists = false;
                for (let i = 0; i < res.rows.length; i++) {
                  if (res.rows.item(i).name === 'user_email') {
                    columnExists = true;
                    break;
                  }
                }

                if (!columnExists) {
                  tx.executeSql(
                    "ALTER TABLE trips ADD COLUMN user_email TEXT;",
                    [],
                    () => resolve(),
                    (_, err) => { reject(err); return false; }
                  );
                } else {
                  resolve();
                }
              },
              (_, err) => { reject(err); return false; }
            );
          },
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
// Save a new trip
// ───────────────────────────────────────────────
export async function saveTrip(trip: Omit<Trip, "id">): Promise<void> {
  const { location, date, time, distance } = trip;
  const user_email = await getSessionEmail();

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO trips (user_email, location, date, time, distance) VALUES (?, ?, ?, ?, ?);`,
        [user_email || null, location, date, time, distance],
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
// Get all trips for current user
// ───────────────────────────────────────────────
export async function getTrips(): Promise<Trip[]> {
  const email = await getSessionEmail();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM trips WHERE user_email = ? OR user_email IS NULL ORDER BY id DESC;`,
        [email],
        (_, res) => {
          const trips: Trip[] = [];
          for (let i = 0; i < res.rows.length; i++) {
            trips.push(res.rows.item(i) as Trip);
          }
          resolve(trips);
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
// Get recent trips (top 3) for current user
// ───────────────────────────────────────────────
export async function getRecentTrips(): Promise<Trip[]> {
  const email = await getSessionEmail();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM trips WHERE user_email = ? OR user_email IS NULL ORDER BY id DESC LIMIT 3;`,
        [email],
        (_, res) => {
          const trips: Trip[] = [];
          for (let i = 0; i < res.rows.length; i++) {
            trips.push(res.rows.item(i) as Trip);
          }
          resolve(trips);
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
  const hashedPassword = bcrypt.hashSync(password, 10);

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO users (fullname, email, password, userType)
         VALUES (?, ?, ?, ?);`,
        [fullname, email, hashedPassword, userType],
        () => resolve(),
        (_, err) => {
          const errMsg = err?.message || '';
          if (errMsg.includes('UNIQUE constraint failed: users.email') || errMsg.includes('code 2067')) {
            reject(new Error("This email address is already registered. Please use a different email or sign in."));
          } else {
            reject(err);
          }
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
// Session management
// ───────────────────────────────────────────────
export async function initSessionTable(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS session (
          id INTEGER PRIMARY KEY DEFAULT 1,
          email TEXT NOT NULL
        );`,
        [],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

export async function setSession(email: string): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT OR REPLACE INTO session (id, email) VALUES (1, ?);`,
        [email],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

export async function getSessionEmail(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT email FROM session WHERE id = 1;`,
        [],
        (_, res) => {
          if (res.rows.length > 0) {
            resolve(res.rows.item(0).email);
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

export async function clearSession(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM session WHERE id = 1;`,
        [],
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
// Validate login
// ───────────────────────────────────────────────
export async function validateUser(
  email: string,
  password: string
): Promise<User | null> {
  try {
    const user = await findUserByEmail(email);
    if (!user) return null;

    // First try standard bcrypt comparison
    let isMatch = false;
    try {
      isMatch = bcrypt.compareSync(password, user.password);
    } catch (e) {
      // bcrypt.compareSync throws if stored password is not a valid hash
      isMatch = false;
    }

    if (isMatch) {
      await setSession(email);
      return user;
    }

    // Fallback migration: If the stored password matches plain-text, hash it now!
    if (user.password === password) {
      const newHash = bcrypt.hashSync(password, 10);
      await new Promise<void>((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `UPDATE users SET password = ? WHERE email = ?;`,
            [newHash, email],
            () => resolve(),
            (_, err) => { reject(err); return false; }
          );
        });
      });
      // Update local object to reflect the new hash
      user.password = newHash;
      await setSession(email);
      return user;
    }

    return null;
  } catch (err) {
    console.error("validateUser error:", err);
    return null;
  }
}

// ───────────────────────────────────────────────
// Reset password
// ───────────────────────────────────────────────
export function resetPassword(email: string, newPassword: string): Promise<void> {
  const hashedPassword = bcrypt.hashSync(newPassword, 10);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE users SET password = ? WHERE email = ?;`,
        [hashedPassword, email],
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

// ───────────────────────────────────────────────
// Update user info
// ───────────────────────────────────────────────
export function updateUser(
  email: string,
  updatedData: { fullname?: string; password?: string }
): Promise<void> {
  return new Promise((resolve, reject) => {
    const fields: string[] = [];
    const values: any[] = [];

    if (updatedData.fullname) {
      fields.push("fullname = ?");
      values.push(updatedData.fullname);
    }
    if (updatedData.password) {
      const hashedPassword = bcrypt.hashSync(updatedData.password, 10);
      fields.push("password = ?");
      values.push(hashedPassword);
    }

    if (fields.length === 0) {
      resolve();
      return;
    }

    values.push(email);

    db.transaction(tx => {
      tx.executeSql(
        `UPDATE users SET ${fields.join(", ")} WHERE email = ?;`,
        values,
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
// Get user stats
// ───────────────────────────────────────────────
export async function getUserStats(email: string | null): Promise<{ trips: number; distance: number }> {
  const userEmail = email || await getSessionEmail();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT COUNT(*) as count, SUM(CAST(distance as REAL)) as totalDist FROM trips WHERE user_email = ? OR user_email IS NULL;`,
        [userEmail],
        (_, res) => {
          const stats = res.rows.item(0);
          resolve({
            trips: stats.count || 0,
            distance: parseFloat((stats.totalDist || 0).toFixed(1))
          });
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
// Notifications management
// ───────────────────────────────────────────────
export async function initNotificationsTable(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS notifications (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_email TEXT,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          time TEXT NOT NULL,
          icon TEXT NOT NULL,
          color TEXT NOT NULL,
          is_read INTEGER DEFAULT 0
        );`,
        [],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

export async function saveNotification(notification: Omit<Notification, "id">): Promise<void> {
  const { user_email, title, message, time, icon, color, is_read } = notification;
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO notifications (user_email, title, message, time, icon, color, is_read) 
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [user_email || null, title, message, time, icon, color, is_read || 0],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

export async function getNotifications(email: string | null): Promise<Notification[]> {
  const userEmail = email || await getSessionEmail();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM notifications WHERE user_email = ? OR user_email IS NULL ORDER BY id DESC;`,
        [userEmail],
        (_, res) => {
          const notifications: Notification[] = [];
          for (let i = 0; i < res.rows.length; i++) {
            notifications.push(res.rows.item(i) as Notification);
          }
          resolve(notifications);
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
// Metadata / Preferences management
// ───────────────────────────────────────────────
export async function initMetadataTable(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS app_metadata (
          user_email TEXT,
          key TEXT,
          value TEXT,
          PRIMARY KEY(user_email, key)
        );`,
        [],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}

export async function getMetadata(email: string | null, key: string): Promise<string | null> {
  const userEmail = email || 'global';
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT value FROM app_metadata WHERE user_email = ? AND key = ?;`,
        [userEmail, key],
        (_, res) => {
          if (res.rows.length > 0) {
            resolve(res.rows.item(0).value);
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

export async function setMetadata(email: string | null, key: string, value: string): Promise<void> {
  const userEmail = email || 'global';
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT OR REPLACE INTO app_metadata (user_email, key, value) VALUES (?, ?, ?);`,
        [userEmail, key, value],
        () => resolve(),
        (_, err) => {
          reject(err);
          return false;
        }
      );
    });
  });
}