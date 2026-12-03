// Initialize this site's request cap once; preserve subsequent administrator changes.
import { closeDb, sql } from "@aihot/backend/db";

try {
  await sql`UPDATE budgets SET per_minute = 20, per_hour = 120, per_day = 1000,
    note = '黄同学站初始请求上限；金额额度另由模型供应商控制', updated_at = now()
    WHERE service = 'llm' AND NOT EXISTS (SELECT 1 FROM settings WHERE key = 'htx.budget.initialized')`;
  await sql`INSERT INTO settings (key, value) VALUES ('htx.budget.initialized', 'true'::jsonb)
    ON CONFLICT (key) DO NOTHING`;
} finally {
  await closeDb();
}
