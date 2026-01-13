// SQLite import removed for UI-only mockup
// import SQLite from "react-native-sqlite-2";

// ───────────────────────────────────────────────
// Mock Database state
// ───────────────────────────────────────────────
let mockUsers: User[] = [
  { id: 1, fullname: "Demo User", email: "demo@example.com", password: "password", userType: "Blind" }
];
let mockTrips: Trip[] = [
  { id: 1, location: "Pharmacy", date: "2024-01-10", time: "10:30 AM", distance: "0.5 km", user_email: "demo@example.com" },
  { id: 2, location: "Grocery Store", date: "2024-01-11", time: "02:15 PM", distance: "1.2 km", user_email: "demo@example.com" },
  { id: 3, location: "Park", date: "2024-01-12", time: "05:00 PM", distance: "0.8 km", user_email: "demo@example.com" }
];
let mockNotifications: Notification[] = [
  { id: 1, user_email: "demo@example.com", title: "Welcome", message: "Welcome to See Beyond Sight!", time: "Recently", icon: "notifications", color: "#4A90E2", is_read: 0 }
];
let mockSessionEmail: string | null = "demo@example.com";
let mockMetadata: Record<string, string> = {};

// No database actually opened
// const db = SQLite.openDatabase(DB_NAME, DB_VERSION, DB_DISPLAYNAME, DB_SIZE);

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
  return Promise.resolve();
}

// ───────────────────────────────────────────────
// Save a new trip
// ───────────────────────────────────────────────
export async function saveTrip(trip: Omit<Trip, "id">): Promise<void> {
  const newTrip: Trip = {
    ...trip,
    id: mockTrips.length + 1,
    user_email: mockSessionEmail || undefined
  };
  mockTrips.unshift(newTrip);
  return Promise.resolve();
}

// ───────────────────────────────────────────────
// Get all trips for current user
// ───────────────────────────────────────────────
export async function getTrips(): Promise<Trip[]> {
  const trips = mockTrips.filter(t => t.user_email === mockSessionEmail || !t.user_email);
  return Promise.resolve(trips);
}

// ───────────────────────────────────────────────
// Get recent trips (top 3) for current user
// ───────────────────────────────────────────────
export async function getRecentTrips(): Promise<Trip[]> {
  const trips = mockTrips.filter(t => t.user_email === mockSessionEmail || !t.user_email).slice(0, 3);
  return Promise.resolve(trips);
}

// ───────────────────────────────────────────────
// Initialize user table
// ───────────────────────────────────────────────
export async function initUserTable(): Promise<void> {
  return Promise.resolve();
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
  const newUser: User = {
    id: mockUsers.length + 1,
    fullname: user.fullname,
    email: user.email || `user${mockUsers.length + 1}@example.com`,
    password: user.password,
    userType: user.userType
  };
  mockUsers.push(newUser);
  return Promise.resolve();
}

// ───────────────────────────────────────────────
// Find user by email
// ───────────────────────────────────────────────
export function findUserByEmail(email: string): Promise<User | null> {
  const user = mockUsers.find(u => u.email === email) || null;
  return Promise.resolve(user);
}

// ───────────────────────────────────────────────
// Session management
// ───────────────────────────────────────────────
export async function initSessionTable(): Promise<void> {
  return Promise.resolve();
}

export async function setSession(email: string): Promise<void> {
  mockSessionEmail = email;
  return Promise.resolve();
}

export async function getSessionEmail(): Promise<string | null> {
  return Promise.resolve(mockSessionEmail);
}

export async function clearSession(): Promise<void> {
  mockSessionEmail = null;
  return Promise.resolve();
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
    if (user.password === password) {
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
  const user = mockUsers.find(u => u.email === email);
  if (user) {
    user.password = newPassword;
    return Promise.resolve();
  }
  return Promise.reject(new Error("No user found with this email."));
}

// ───────────────────────────────────────────────
// Update user info
// ───────────────────────────────────────────────
export function updateUser(
  email: string,
  updatedData: { fullname?: string; password?: string }
): Promise<void> {
  const userIndex = mockUsers.findIndex(u => u.email === email);
  if (userIndex !== -1) {
    if (updatedData.fullname) mockUsers[userIndex].fullname = updatedData.fullname;
    if (updatedData.password) mockUsers[userIndex].password = updatedData.password;
    return Promise.resolve();
  }
  return Promise.resolve();
}

// ───────────────────────────────────────────────
// Get user stats
// ───────────────────────────────────────────────
export async function getUserStats(email: string | null): Promise<{ trips: number; distance: number }> {
  const userEmail = email || mockSessionEmail;
  const userTrips = mockTrips.filter(t => t.user_email === userEmail || !t.user_email);
  const totalDist = userTrips.reduce((acc, t) => acc + parseFloat(t.distance), 0);
  return Promise.resolve({
    trips: userTrips.length,
    distance: parseFloat(totalDist.toFixed(1))
  });
}

// ───────────────────────────────────────────────
// Notifications management
// ───────────────────────────────────────────────
export async function initNotificationsTable(): Promise<void> {
  return Promise.resolve();
}

export async function saveNotification(notification: Omit<Notification, "id">): Promise<void> {
  const newNotif: Notification = {
    ...notification,
    id: mockNotifications.length + 1
  };
  mockNotifications.unshift(newNotif);
  return Promise.resolve();
}

export async function getNotifications(email: string | null): Promise<Notification[]> {
  const userEmail = email || mockSessionEmail;
  const notifications = mockNotifications.filter(n => n.user_email === userEmail || !n.user_email);
  return Promise.resolve(notifications);
}

// ───────────────────────────────────────────────
// Metadata / Preferences management
// ───────────────────────────────────────────────
export async function initMetadataTable(): Promise<void> {
  return Promise.resolve();
}

export async function getMetadata(email: string | null, key: string): Promise<string | null> {
  const userEmail = email || 'global';
  const metaKey = `${userEmail}:${key}`;
  return Promise.resolve(mockMetadata[metaKey] || null);
}

export async function setMetadata(email: string | null, key: string, value: string): Promise<void> {
  const userEmail = email || 'global';
  const metaKey = `${userEmail}:${key}`;
  mockMetadata[metaKey] = value;
  return Promise.resolve();
}