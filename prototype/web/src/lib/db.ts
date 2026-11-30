import { MongoClient } from "mongodb";
import type { ChatMsg, Files, LiveSession, SessionEvent, Submission } from "./types";

export type Doc = Submission & { _id: string };
type Filter = Record<string, unknown>;

/** The five operations the store needs; MongoDB in production, a Map locally. */
export type Coll = {
  findOne(f: Filter): Promise<Doc | null>;
  find(f: Filter): Promise<Doc[]>; // oldest first
  countDocuments(f: Filter): Promise<number>;
  insertOne(d: Doc): Promise<unknown>;
  /** Filter and update are applied atomically: guards live in the filter. */
  updateOne(f: Filter, u: { $set: Filter }): Promise<{ matchedCount: number }>;
};

const g = globalThis as unknown as {
  __client?: Promise<MongoClient>;
  __mongo?: Promise<Coll>;
  __mem?: Map<string, Doc>;
  __users?: Promise<Users>;
  __memUsers?: Map<string, User>;
  __sessions?: Promise<Sessions>;
  __memSessions?: Map<string, LiveSession>;
};

/** One client per server process; a failed connect is not cached, so the next request retries. */
function client(uri: string) {
  return (g.__client ??= new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect().catch((e) => {
    g.__client = undefined;
    throw e;
  }));
}
const database = (c: MongoClient) => c.db(process.env.MONGODB_DB || "skillbridge");

export function collection(seed: () => Doc[]): Promise<Coll> {
  const uri = process.env.MONGODB_URI;
  if (uri)
    // A failed connect is not cached, so the next request retries instead of failing forever.
    return (g.__mongo ??= connect(uri).catch((e) => {
      g.__mongo = undefined;
      throw e;
    }));
  return Promise.resolve(memory((g.__mem ??= new Map(seed().map((d) => [d._id, d])))));
}

async function connect(uri: string): Promise<Coll> {
  const c = database(await client(uri)).collection<Doc>("submissions");
  await Promise.all([
    c.createIndex({ resultToken: 1 }, { unique: true }),
    c.createIndex({ "certificate.token": 1 }, { unique: true, sparse: true }),
    c.createIndex({ email: 1, challengeId: 1 }),
    c.createIndex({ "review.status": 1, createdAt: 1 }),
  ]);
  return {
    findOne: (f) => c.findOne(f),
    find: (f) => c.find(f).sort({ createdAt: 1 }).toArray(),
    countDocuments: (f) => c.countDocuments(f),
    insertOne: (d) => c.insertOne(d),
    updateOne: (f, u) => c.updateOne(f, u),
  } as Coll;
}

// ---- in-memory stand-in: equality on dotted paths plus {$exists}, enough for store.ts ----
const get = (o: unknown, path: string) =>
  path.split(".").reduce<unknown>((v, k) => (v == null ? undefined : (v as Filter)[k]), o);

const matches = (d: Doc, f: Filter) =>
  Object.entries(f).every(([k, want]) => {
    const v = get(d, k);
    if (want && typeof want === "object" && "$exists" in want) return (v !== undefined) === want.$exists;
    return v === want;
  });

function memory(m: Map<string, Doc>): Coll {
  const list = (f: Filter) => [...m.values()].filter((d) => matches(d, f)).sort((a, b) => +a.createdAt - +b.createdAt);
  return {
    findOne: async (f) => list(f)[0] ?? null,
    find: async (f) => list(f),
    countDocuments: async (f) => list(f).length,
    insertOne: async (d) => m.set(d._id, d),
    updateOne: async (f, u) => {
      const d = list(f)[0];
      if (!d) return { matchedCount: 0 };
      for (const [k, v] of Object.entries(u.$set)) {
        const keys = k.split(".");
        const last = keys.pop()!;
        const parent = keys.reduce<Filter>((o, key) => (o[key] ??= {}) as Filter, d as unknown as Filter);
        parent[last] = v;
      }
      return { matchedCount: 1 };
    },
  };
}

// ---- student accounts ----
export type ProfileFields = {
  headline?: string;
  location?: string;
  github?: string;
  linkedin?: string;
  website?: string;
  /** Set once the student makes the profile public; the public URL is /u/<publicId>. */
  publicId?: string;
  isPublic?: boolean;
};
export type User = { _id: string; email: string; name: string; passwordHash: string; createdAt: Date } & ProfileFields;
export type Users = {
  findByEmail(email: string): Promise<User | null>;
  findByPublicId(publicId: string): Promise<User | null>;
  /** Throws EMAIL_TAKEN if the email already has an account (unique index in Mongo). */
  insert(u: User): Promise<void>;
  update(email: string, set: Partial<Pick<User, "name"> & ProfileFields>): Promise<void>;
};

export function users(): Promise<Users> {
  const uri = process.env.MONGODB_URI;
  if (uri)
    return (g.__users ??= (async () => {
      const c = database(await client(uri)).collection<User>("users");
      await Promise.all([
        c.createIndex({ email: 1 }, { unique: true }),
        c.createIndex({ publicId: 1 }, { unique: true, sparse: true }),
      ]);
      return {
        findByEmail: (email: string) => c.findOne({ email }),
        findByPublicId: (publicId: string) => c.findOne({ publicId }),
        update: async (email: string, set: Partial<User>) => {
          await c.updateOne({ email }, { $set: set });
        },
        insert: async (u: User) => {
          try {
            await c.insertOne(u);
          } catch (e) {
            if ((e as { code?: number }).code === 11000) throw new Error("EMAIL_TAKEN");
            throw e;
          }
        },
      };
    })().catch((e) => {
      g.__users = undefined;
      throw e;
    }));
  const m = (g.__memUsers ??= new Map());
  return Promise.resolve({
    findByEmail: async (email) => m.get(email) ?? null,
    findByPublicId: async (publicId) => [...m.values()].find((u) => u.publicId === publicId) ?? null,
    update: async (email, set) => {
      const u = m.get(email);
      if (u) m.set(email, { ...u, ...set });
    },
    insert: async (u) => {
      if (m.has(u.email)) throw new Error("EMAIL_TAKEN");
      m.set(u.email, u);
    },
  });
}

// ---- live coding sessions ----
export type SessionSave = { files: Files; events: SessionEvent[]; typedChars: number; snapshot: boolean };
export type Sessions = {
  get(id: string): Promise<LiveSession | null>;
  /** Newest session for this student and challenge, any status. */
  latest(email: string, challengeId: string): Promise<LiveSession | null>;
  count(email: string, challengeId: string): Promise<number>;
  insert(s: LiveSession): Promise<void>;
  /** Only while active; returns false if the session is no longer active. */
  save(id: string, d: SessionSave): Promise<boolean>;
  pushChat(id: string, msgs: ChatMsg[]): Promise<boolean>;
  /** Atomic active -> submitted; false if it was already submitted (no double submit). */
  markSubmitted(id: string, resultToken: string): Promise<boolean>;
};

const MAX_EVENTS = 3000;
const MAX_SNAPSHOTS = 200;

export function sessions(): Promise<Sessions> {
  const uri = process.env.MONGODB_URI;
  if (uri)
    return (g.__sessions ??= (async () => {
      type D = LiveSession & { _id: string };
      const c = database(await client(uri)).collection<D>("sessions");
      await c.createIndex({ email: 1, challengeId: 1, startedAt: -1 });
      const strip = (d: D | null) => (d ? (({ _id, ...rest }) => rest)(d) : null);
      return {
        get: async (id) => strip(await c.findOne({ _id: id })),
        latest: async (email, challengeId) => strip(await c.findOne({ email, challengeId }, { sort: { startedAt: -1 } })),
        count: (email, challengeId) => c.countDocuments({ email, challengeId }),
        insert: async (s) => void (await c.insertOne({ ...s, _id: s.id })),
        save: async (id, d) => {
          const r = await c.updateOne(
            { _id: id, status: "active" },
            {
              $set: { files: d.files },
              $inc: { typedChars: d.typedChars },
              $push: {
                events: { $each: d.events, $slice: MAX_EVENTS },
                ...(d.snapshot ? { snapshots: { $each: [{ t: Date.now(), files: d.files }], $slice: MAX_SNAPSHOTS } } : {}),
              },
            },
          );
          return r.matchedCount === 1;
        },
        pushChat: async (id, msgs) => (await c.updateOne({ _id: id, status: "active" }, { $push: { chat: { $each: msgs } } })).matchedCount === 1,
        markSubmitted: async (id, resultToken) =>
          (await c.updateOne({ _id: id, status: "active" }, { $set: { status: "submitted", submittedAt: new Date(), resultToken } })).matchedCount === 1,
      } satisfies Sessions;
    })().catch((e) => {
      g.__sessions = undefined;
      throw e;
    }));
  const m = (g.__memSessions ??= new Map());
  const active = (id: string) => {
    const s = m.get(id);
    return s && s.status === "active" ? s : null;
  };
  const mine = (email: string, challengeId: string) =>
    [...m.values()].filter((s) => s.email === email && s.challengeId === challengeId).sort((a, b) => +b.startedAt - +a.startedAt);
  return Promise.resolve({
    get: async (id) => m.get(id) ?? null,
    latest: async (email, challengeId) => mine(email, challengeId)[0] ?? null,
    count: async (email, challengeId) => mine(email, challengeId).length,
    insert: async (s) => void m.set(s.id, s),
    save: async (id, d) => {
      const s = active(id);
      if (!s) return false;
      s.files = d.files;
      s.typedChars += d.typedChars;
      s.events = [...s.events, ...d.events].slice(0, MAX_EVENTS);
      if (d.snapshot && s.snapshots.length < MAX_SNAPSHOTS) s.snapshots.push({ t: Date.now(), files: d.files });
      return true;
    },
    pushChat: async (id, msgs) => {
      const s = active(id);
      if (!s) return false;
      s.chat.push(...msgs);
      return true;
    },
    markSubmitted: async (id, resultToken) => {
      const s = active(id);
      if (!s) return false;
      Object.assign(s, { status: "submitted", submittedAt: new Date(), resultToken });
      return true;
    },
  });
}
