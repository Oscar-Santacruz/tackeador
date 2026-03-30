import Dexie from "dexie";

export const db = new Dexie("roadbook");

db.version(1).stores({
  sessions: "++id, startTime, active",
  takeos:   "++id, sessionId, createdAt",
});
