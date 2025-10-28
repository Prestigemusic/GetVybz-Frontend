// src/firebaseConfig.ts
// Minimal stub to indicate Firebase has been removed from the mobile app.
// This prevents runtime import errors from files that still import from this path.
// NOTE: after migrating all files you can safely delete this file.

console.warn(
  "[GetVybz] firebaseConfig.ts loaded — Firebase has been removed from mobile app auth/data flows."
);

export const FIREBASE_REMOVED = true;
export default null;
