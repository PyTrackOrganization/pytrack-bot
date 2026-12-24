import { Markup, type Context } from "telegraf";
import { config } from "../config.js";
import { listQuestions, getQuestion, countQuestions } from "../lib/platform.js";
import { withBack } from "../lib/ui.js";

const SENIORITY_EMOJI: Record<string, string> = {
  junior: "🟢", pleno: "🟡", senior: "🟠", especialista: "🔴",
};

function slug(q: { seniority: string | null; category: string | null }) {
  const sen = q.seniority ? `${SENIORITY_EMOJI[q.seniority] ?? "•"} ${q.seniority}` : "";
  const cat = q.category ? `· ${q.category}` : "";
  return [sen, cat].filter(Boolean).join(" ");
}

// /perguntas [busca] — lista perguntas técnicas com botões para abrir a resposta.
export async function cmdPerguntas(ctx: Context, query: string | null) {
  const list = await listQuestions(query, 8);
  if (list.length === 0) {
    return ctx.reply(
      `🤔 Nenhuma pergunta encontrada${query ? ` para "${query}"` : ""}.\nTente outro termo: /perguntas <assunto>`,
      withBack([[Markup.button.url("Ver no site", `${config.siteUrl}/perguntas-carreira-python`)]]),
    );
  }
  const total = await countQuestions();
  const buttons = list.map((q) => [
    Markup.button.callback(`#${q.num} ${q.question.slice(0, 44)}`, `q:${q.id}`),
  ]);
  await ctx.reply(
    `🧠 *Perguntas técnicas / entrevista*\n` +
      `${query ? `Busca: "${query}" · ` : ""}${total} perguntas no banco.\n\n` +
      `Toque em uma para ver a resposta completa (conceito, aplicação, erros comuns e código).`,
    { parse_mode: "Markdown", ...withBack(buttons) },
  );
}

// callback q:<id> — mostra a resposta completa da pergunta.
export async function onPickQuestion(ctx: Context, id: string) {
  await ctx.answerCbQuery().catch(() => {});
  const q = await getQuestion(id);
  if (!q) return ctx.reply("Pergunta não encontrada.");
  const parts: string[] = [
    `🧠 *Pergunta #${q.num}*${slug(q) ? ` — _${slug(q)}_` : ""}`,
    `\n*${q.question}*`,
  ];
  if (q.intro) parts.push(`\n${q.intro}`);
  if (q.concept) parts.push(`\n📘 *Conceito*\n${q.concept}`);
  if (q.application) parts.push(`\n🛠️ *Aplicação*\n${q.application}`);
  if (q.mistakes) parts.push(`\n⚠️ *Erros comuns*\n${q.mistakes}`);
  if (q.fix_fast) parts.push(`\n⚡ *Resposta rápida*\n${q.fix_fast}`);
  if (q.code) parts.push(`\n💻 *Exemplo*\n\`\`\`python\n${q.code.slice(0, 900)}\n\`\`\``);

  let text = parts.join("\n");
  if (text.length > 3900) text = text.slice(0, 3900) + "\n…";

  await ctx.reply(text, {
    parse_mode: "Markdown",
    ...withBack([
      [
        Markup.button.callback("🔀 Outra pergunta", "menu:perguntas"),
        Markup.button.url("Ver no site", `${config.siteUrl}/perguntas-carreira-python`),
      ],
    ]),
  });
}

// /dica — uma pergunta técnica aleatória do dia (dica rápida).
export async function cmdDica(ctx: Context) {
  const total = await countQuestions();
  if (total === 0) return ctx.reply("Sem dicas disponíveis no momento.");
  // determinístico por dia, mas amostra um bloco e escolhe um
  const sample = await listQuestions(null, 50);
  if (sample.length === 0) return ctx.reply("Sem dicas disponíveis.");
  const day = Math.floor(Date.now() / 86400000);
  const pick = sample[day % sample.length];
  const full = await getQuestion(pick.id);
  if (!full) return ctx.reply("Erro ao carregar a dica.");
  const tip = full.fix_fast || full.concept || full.intro || "—";
  await ctx.reply(
    `💡 *Dica do dia*\n\n*${full.question}*\n\n${tip.slice(0, 1200)}`,
    {
      parse_mode: "Markdown",
      ...withBack([[Markup.button.callback("📖 Resposta completa", `q:${full.id}`)]]),
    },
  );
}
