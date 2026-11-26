import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl =
  process.env.SUPABASE_URL ||
  "https://xdekabhonhcnqoiozzxh.supabase.co"; // Default fallback project URL from database pooler
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_ANON_KEY;

let supabase = null;

if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
} else {
  console.warn(
    "[Supabase Storage] PERINGATAN: SUPABASE_URL atau SUPABASE_KEY belum diset di .env. Fitur upload file ke bucket belum dapat digunakan sebelum env dikonfigurasi."
  );
}

export const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET_NAME || "products";

export default supabase;
