import { config } from "../config.js";
import { admin } from "./supabase.js";

const TIER_RANK: Record<string, number> = { free: 0, essencial: 1, completo: 2, suprema: 3, vitalicio: 4 };
export const TIER_LABEL: Record<string, string> = {
  free: "Gratuito", essencial: "Essencial", completo: "Completo", suprema: "Suprema", vitalicio: "Vitalício",
};
export const tierAtLeast = (tier: string, min: string) => (TIER_RANK[tier] ?? 0) >= (TIER_RANK[min] ?? 0);

// login via endpoint /api/extension/login (GoTrue) — reusa a infra existente
export async function login(email: string, password: string) {
  const res = await fetch(`${config.siteUrl}/api/extension/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "E-mail ou senha inválidos.");
  return data as { access_token: string; refresh_token: string; user: { id: string; email: string; name: string | null } };
}

export async function getUserTier(userId: string): Promise<string> {
  const { data: sub } = await admin
    .from("subscriptions")
    .select("status, metadata, stripe_price_id")
    .eq("user_id", userId)
    .maybeSingle();
  const isAdmin = false;
  if (!sub) return "free";
  if (!["active", "trialing", "past_due"].includes(sub.status as string)) return "free";
  const meta = (sub.metadata as { tier?: string })?.tier;
  if (meta && meta in TIER_RANK) return meta;
  return "essencial";
}

export async function getProfile(userId: string) {
  const { data } = await admin
    .from("users_profile")
    .select("name, xp, current_level, headline")
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}

export async function getSubscription(userId: string) {
  const { data } = await admin
    .from("subscriptions")
    .select("status, current_period_end, stripe_price_id")
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}

export async function listExercises(query: string | null, limit = 8) {
  let q = admin.from("practice_exercises").select("ex_id, title, category, level, objective").order("order_index").limit(limit);
  if (query) q = q.ilike("title", `%${query}%`);
  const { data } = await q;
  return data ?? [];
}

export async function getExercise(exId: string) {
  const { data } = await admin
    .from("practice_exercises")
    .select("ex_id, title, category, level, objective, requirements")
    .eq("ex_id", exId)
    .maybeSingle();
  return data;
}

export async function listProjects(limit = 8) {
  const { data } = await admin
    .from("projects")
    .select("id, title, description, level, area")
    .order("order_index")
    .limit(limit);
  return data ?? [];
}

export async function listTracks() {
  // espelha as 17 trilhas
  return [
    "🟢 Primeiros Passos (Grátis)", "Python Developer", "Backend Developer", "Data Analytics",
    "Automação & Produtividade", "Apps Desktop & Jogos", "Engenharia de Dados", "Machine Learning & IA",
    "DevOps & Cloud", "Arquitetura de Software", "IoT & Embarcados", "Cyber Security", "Blockchain",
    "Bioinformática", "Quant & Finanças", "🟣 Python Mastery — Suprema",
  ];
}

export async function ranking(limit = 10) {
  const { data } = await admin
    .from("community_profiles")
    .select("display_name, username, level, xp")
    .order("xp", { ascending: false })
    .limit(limit);
  return data ?? [];
}

// ——— Perguntas técnicas / entrevista ———
export type Question = {
  id: string; num: number; question: string; category: string | null;
  seniority: string | null; intro: string | null; concept: string | null;
  application: string | null; mistakes: string | null; fix_fast: string | null; code: string | null;
};

export async function listQuestions(query: string | null, limit = 8) {
  let q = admin
    .from("interview_questions")
    .select("id, num, question, category, seniority")
    .order("order_index")
    .limit(limit);
  if (query) q = q.or(`question.ilike.%${query}%,category.ilike.%${query}%`);
  const { data } = await q;
  return (data ?? []) as Pick<Question, "id" | "num" | "question" | "category" | "seniority">[];
}

export async function getQuestion(id: string) {
  const { data } = await admin
    .from("interview_questions")
    .select("id, num, question, category, seniority, intro, concept, application, mistakes, fix_fast, code")
    .eq("id", id)
    .maybeSingle();
  return data as Question | null;
}

export async function countQuestions() {
  const { count } = await admin.from("interview_questions").select("id", { count: "exact", head: true });
  return count ?? 0;
}

// ——— Livros recomendados ———
export async function listBooks(limit = 8) {
  const { data } = await admin
    .from("books")
    .select("title, author, category, level, url")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

// ——— Streak / atividade (espelha getStreakInfo do SaaS) ———
export async function getStreak(userId: string) {
  const { data } = await admin
    .from("daily_activity")
    .select("day")
    .eq("user_id", userId)
    .order("day", { ascending: false })
    .limit(400);
  const days = new Set((data ?? []).map((d) => d.day as string));
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  let current = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    if (days.has(fmt(d))) current++;
    else if (i > 0) break;
  }
  const sorted = [...days].sort();
  let longest = 0, run = 0; let prev: Date | null = null;
  for (const ds of sorted) {
    const d = new Date(ds);
    if (prev && d.getTime() - prev.getTime() === 86400000) run++; else run = 1;
    longest = Math.max(longest, run); prev = d;
  }
  return { current, longest, activeDays: days.size };
}

// ——— Estatísticas gerais da plataforma (para /sobre e /stats) ———
export async function platformCounts() {
  const [ex, q, pr, books, users] = await Promise.all([
    admin.from("practice_exercises").select("id", { count: "exact", head: true }),
    admin.from("interview_questions").select("id", { count: "exact", head: true }),
    admin.from("projects").select("id", { count: "exact", head: true }),
    admin.from("books").select("id", { count: "exact", head: true }),
    admin.from("users_profile").select("user_id", { count: "exact", head: true }),
  ]);
  return {
    exercises: ex.count ?? 0, questions: q.count ?? 0, projects: pr.count ?? 0,
    books: books.count ?? 0, users: users.count ?? 0,
  };
}

// correção de exercício via Edge Function (BYOK + fallback NVIDIA)
export async function correctExercise(accessToken: string, objective: string, code: string) {
  const res = await fetch(`${config.supabaseUrl}/functions/v1/correct-exercise`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, apikey: config.supabaseAnonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ objective, code, language: "python" }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Falha na correção.");
  return data as { score: number | null; feedback: string; strengths?: string[]; improvements?: string[]; bestSolution?: string };
}

export async function markExerciseDone(userId: string, exId: string, score: number | null) {
  await admin.from("exercise_completions").upsert(
    { user_id: userId, ex_id: exId, score, source: "telegram", completed_at: new Date().toISOString() },
    { onConflict: "user_id,ex_id" },
  );
  // dá XP
  try { await admin.rpc("community_add_xp", { uid: userId, amount: 15 }); } catch { /* opcional */ }
}
