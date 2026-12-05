import fs from "fs";
import path from "path";
import type { InvitationRecord } from "./invitations";
import { DEFAULT_AD_PLAN_SETTINGS, sanitizeAdPlanSettings, type AdPlanSettings } from "./ads";

export type LocalRsvp = {
  id: string;
  invitation_id: string;
  name: string;
  guest_count: number;
  response: string;
  message: string;
  event_name?: string | null;
  checked_in?: boolean;
  created_at: string;
};

export type LocalManualGuest = {
  id: string;
  name: string;
  phone: string;
  group: string;
  guests: number;
  meal: string;
  status: "Confirmed" | "Maybe" | "Declined" | "Pending";
  checkedIn: boolean;
  event?: string;
};

export type ExtendedInvitationRecord = InvitationRecord & {
  views?: number;
  viewsByPlace?: Record<string, number>;
  visitorLog?: Array<{ guest: string; place: string; time: string }>;
  created_at?: string;
  owner_id?: string;
};

type LocalDb = {
  invitations: Record<string, ExtendedInvitationRecord>;
  rsvps: LocalRsvp[];
  manualGuests?: Record<string, LocalManualGuest[]>;
  adSettings?: AdPlanSettings;
};

const DB_FILE = path.join(process.cwd(), ".local-db.json");

function loadDb(): LocalDb {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch {}
  return { invitations: {}, rsvps: [] };
}

function saveDb(data: LocalDb) {
  try {
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tmpFile, DB_FILE);
  } catch {}
}

export const localStore = {
  updateInvitation(slug: string, updates: Partial<ExtendedInvitationRecord>) {
    const db = loadDb();
    const inv = db.invitations[slug.toLowerCase()];
    if (inv) {
      Object.assign(inv, updates);
      saveDb(db);
      return inv;
    }
    return null;
  },

  saveInvitation(record: ExtendedInvitationRecord) {
    const db = loadDb();
    db.invitations[record.slug.toLowerCase()] = record;
    saveDb(db);
    return record;
  },

  getInvitationBySlug(slug: string): ExtendedInvitationRecord | null {
    const db = loadDb();
    return db.invitations[slug.toLowerCase()] || null;
  },

  getLatestInvitation(): ExtendedInvitationRecord | null {
    const db = loadDb();
    const list = Object.values(db.invitations);
    return list.length > 0 ? list[list.length - 1] : null;
  },

  incrementViews(slug: string, guestName?: string | null, place?: string | null) {
    const db = loadDb();
    const inv = db.invitations[slug.toLowerCase()];
    if (inv) {
      const current = Number(inv.views) || 0;
      inv.views = current + 1;

      const loc = place || "India";
      if (!inv.viewsByPlace) inv.viewsByPlace = {};
      inv.viewsByPlace[loc] = (inv.viewsByPlace[loc] || 0) + 1;

      if (guestName) {
        if (!inv.visitorLog) inv.visitorLog = [];
        inv.visitorLog.unshift({
          guest: guestName,
          place: loc,
          time: new Date().toISOString(),
        });
        if (inv.visitorLog.length > 50) inv.visitorLog.pop();
      }
      saveDb(db);
      return inv.views;
    }
    return 0;
  },

  saveRsvp(rsvp: LocalRsvp) {
    const db = loadDb();
    db.rsvps.push(rsvp);
    saveDb(db);
    return rsvp;
  },

  getRsvps(): LocalRsvp[] {
    const db = loadDb();
    return db.rsvps;
  },

  getManualGuests(slug: string): LocalManualGuest[] {
    const db = loadDb();
    return db.manualGuests?.[slug.toLowerCase()] || [];
  },

  replaceManualGuests(slug: string, guests: LocalManualGuest[]): LocalManualGuest[] {
    const db = loadDb();
    db.manualGuests ??= {};
    db.manualGuests[slug.toLowerCase()] = guests;
    saveDb(db);
    return guests;
  },

  updateRsvpCheckIn(id: string, checkedIn: boolean): boolean {
    const db = loadDb();
    const target = db.rsvps.find((r) => r.id === id);
    if (!target) return false;
    target.checked_in = checkedIn;
    saveDb(db);
    return true;
  },

  deleteRsvp(id: string): boolean {
    const db = loadDb();
    const before = db.rsvps.length;
    db.rsvps = db.rsvps.filter((r) => r.id !== id);
    if (db.rsvps.length !== before) {
      saveDb(db);
      return true;
    }
    return false;
  },

  getAllInvitations(): ExtendedInvitationRecord[] {
    const db = loadDb();
    return Object.values(db.invitations);
  },

  deleteInvitation(slug: string): boolean {
    const db = loadDb();
    const key = slug.toLowerCase();
    const inv = db.invitations[key];
    if (inv) {
      const invId = inv.id;
      delete db.invitations[key];
      if (db.manualGuests) delete db.manualGuests[key];
      // remove associated rsvps matching either slug key or invitation ID
      db.rsvps = db.rsvps.filter((r) => r.invitation_id !== key && r.invitation_id !== invId);
      saveDb(db);
      return true;
    }
    return false;
  },

  extendValidity(slug: string, extraDays = 7): string | null {
    const db = loadDb();
    const inv = db.invitations[slug.toLowerCase()];
    if (!inv) return null;
    const currentExpiry = inv.expires_at ? new Date(inv.expires_at).getTime() : Date.now();
    const newExpiry = new Date(Math.max(Date.now(), currentExpiry) + extraDays * 86400000).toISOString();
    inv.expires_at = newExpiry;
    saveDb(db);
    return newExpiry;
  },

  getAdSettings(): AdPlanSettings {
    const db = loadDb();
    return db.adSettings ? sanitizeAdPlanSettings(db.adSettings) : { ...DEFAULT_AD_PLAN_SETTINGS };
  },

  saveAdSettings(settings: AdPlanSettings): AdPlanSettings {
    const db = loadDb();
    const sanitized = sanitizeAdPlanSettings(settings);
    db.adSettings = sanitized;
    saveDb(db);
    return sanitized;
  },
};
