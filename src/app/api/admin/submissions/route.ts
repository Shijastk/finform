import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Supabase environment variables are missing.");
      return NextResponse.json(
        { error: "The form is not configured yet." },
        { status: 500 },
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await supabase
      .from("edfest_assessments")
      .select("*")
      .order("submitted_at", { ascending: false });

    if (error) {
      console.error("Supabase fetch failed:", error.message);
      return NextResponse.json(
        { error: "We couldn't load submissions. Please try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({ submissions: data || [] }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request. Please refresh and try again." },
      { status: 400 },
    );
  }
}
