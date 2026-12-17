import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { seedDatabase } from "../src/lib/seed";
import { createSupabaseServerClient, isSupabaseConfigured } from "../src/lib/supabase";
import type { ScheduleSeedData } from "../src/types/schedule";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

async function main() {
  const resetProgress = process.argv.includes("--reset");

  if (!isSupabaseConfigured()) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY (atau NEXT_PUBLIC_SUPABASE_ANON_KEY) belum diisi di .env.local."
    );
    process.exit(1);
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    console.error("Error: Gagal membuat client Supabase.");
    process.exit(1);
  }

  const seedPath = resolve(process.cwd(), "data/schedule_seed.json");
  const raw = readFileSync(seedPath, "utf8");
  const seedData = JSON.parse(raw) as ScheduleSeedData;

  console.log(
    `Memulai seed ke Supabase (${resetProgress ? "mode reset progress" : "mode idempoten, mempertahankan progress"})...`
  );

  const result = await seedDatabase(supabase, seedData, { resetProgress });
  console.log("Seed selesai:", result);
}

main().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
