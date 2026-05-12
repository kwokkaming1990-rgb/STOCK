import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── 資產表 ──────────────────────────────────────────────────
export const assets = mysqlTable("assets", {
  id: int("id").autoincrement().primaryKey(),
  /** 資產名稱，例如「全球股市 VT」 */
  name: varchar("name", { length: 255 }).notNull(),
  /** 類別：美股 / 美股ETF / 台股ETF / 加密貨幣 / 香港基金 / 中國基金 / 現金 / 保險 */
  category: varchar("category", { length: 64 }).notNull(),
  /** 持有數量 */
  quantity: decimal("quantity", { precision: 20, scale: 8 }).notNull().default("0"),
  /** 單價（原幣） */
  price: decimal("price", { precision: 20, scale: 8 }).notNull().default("0"),
  /** 幣種：HKD / USD / TWD / CNY */
  currency: mysqlEnum("currency", ["HKD", "USD", "TWD", "CNY"]).notNull().default("HKD"),
  /** Yahoo Finance / CoinGecko ticker，用於自動抓取現價 */
  ticker: varchar("ticker", { length: 32 }),
  /** 是否自動抓取現價 */
  autoFetch: boolean("autoFetch").notNull().default(false),
  /** 排序順序 */
  sortOrder: int("sortOrder").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DbAsset = typeof assets.$inferSelect;
export type InsertAsset = typeof assets.$inferInsert;