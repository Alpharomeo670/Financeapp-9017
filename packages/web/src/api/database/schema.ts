import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const cachedReports = sqliteTable("cached_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  type: text("type").notNull(), // 'news' | 'calendar' | 'summary' | 'report' | 'analysis'
  asset: text("asset"),
  data: text("data").notNull(), // JSON string
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});
