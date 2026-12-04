import { integer, pgTable, real, text, timestamp } from "drizzle-orm/pg-core";

export const notes = pgTable("notes", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userIdn: text("user_idn").notNull().default(""),
  isMinimized: text("is_minimized").notNull().default("false"),
  isInSideMenu: text("is_in_side_menu").notNull().default("false"),
  isShared: text("is_shared").notNull().default("false"),
  title: text("title").notNull().default(""),
  content: text("content").notNull().default(""),
  zIndex: real("z_index").notNull().default(0),
  // Slot 0-4 in the active theme's palette; the color itself depends on the theme.
  colorIndex: integer("color_index").notNull().default(0),
  positionX: real("position_x").notNull().default(0),
  positionY: real("position_y").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date()),
});

// One row per user; created on first save. Missing row = all defaults.
export const userSettings = pgTable("user_settings", {
  userIdn: text("user_idn").primaryKey(),
  themeId: text("theme_id").notNull(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date()),
});
