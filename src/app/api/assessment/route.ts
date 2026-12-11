import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { questions } from "@/lib/questions";

export const runtime = "nodejs";

const allowedAnswers = new Set(["A", "B", "C", "D"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const age = Number(body.age);
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const answers = body.answers;

    if (!firstName || firstName.length > 80) {
      return NextResponse.json({ error: "Please provide a valid first name." }, { status: 400 });
    }
    if (!Number.isInteger(age) || age < 10 || age > 100) {
      return NextResponse.json({ error: "Please provide a valid age." }, { status: 400 });
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (phone.length > 20 || phoneDigits.length < 10 || phoneDigits.length > 15) {
      return NextResponse.json({ error: "Please provide a valid phone number." }, { status: 400 });
    }
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      return NextResponse.json({ error: "Please answer all 15 questions." }, { status: 400 });
    }

    const answerKeys = Object.keys(answers);
    const validIds = new Set(questions.map((q) => String(q.id)));
    const complete = questions.every((q) => allowedAnswers.has(answers[String(q.id)]));
    const onlyKnownQuestions = answerKeys.every((key) => validIds.has(key));
    if (!complete || !onlyKnownQuestions || answerKeys.length !== questions.length) {
      return NextResponse.json({ error: "Please answer all 15 questions before submitting." }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Supabase environment variables are missing.");
      return NextResponse.json({ error: "The form is not configured yet. Please contact the event team." }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error } = await supabase.from("edfest_assessments").insert({
      first_name: firstName,
      age,
      phone,
      answers,
    });

    if (error) {
      console.error("Supabase insert failed:", error.message);
      return NextResponse.json({ error: "We couldn't save your response. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request. Please refresh and try again." }, { status: 400 });
  }
}
