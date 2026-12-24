import { Markup, type Context } from "telegraf";
import { config } from "../config.js";
import { getSession } from "../lib/sessions.js";
import { listExercises, listProjects, listTracks, getExercise, listBooks } from "../lib/platform.js";
import { setFlow } from "../lib/state.js";
import { withBack } from "../lib/ui.js";

export async function cmdTrilhas(ctx: Context) {
  const tracks = await listTracks();
  await ctx.reply(
    `🛤️ *As 17 trilhas da PyTrack*\n\n${tracks.map((t) => `• ${t}`).join("\n")}\n\nAcesse o conteúdo completo no site ou nos apps.`,
    { parse_mode: "Markdown", ...withBack([[Markup.button.url("Ver trilhas", `${config.siteUrl}/trilhas`)]]) },
  );
}

export async function cmdProjetos(ctx: Context, query: string | null = null) {
  const projects = await listProjects(query ? 30 : 10);
  const filtered = query
    ? projects.filter((p) =>
        `${p.title} ${p.area ?? ""} ${p.level ?? ""}`.toLowerCase().includes(query.toLowerCase()))
    : projects;
  if (filtered.length === 0) {
    return ctx.reply(
      `Nenhum projeto encontrado${query ? ` para "${query}"` : ""}.`,
      withBack([[Markup.button.url("Ver projetos", `${config.siteUrl}/meus-projetos`)]]),
    );
  }
  const lines = filtered.slice(0, 12).map((p) => `• *${p.title}* — _${p.level} · ${p.area}_`);
  await ctx.reply(
    `📦 *Projetos para o portfólio*${query ? ` · busca "${query}"` : ""}\n\n${lines.join("\n")}\n\n` +
      `Veja todos e envie suas soluções no site.`,
    { parse_mode: "Markdown", ...withBack([[Markup.button.url("Ver projetos", `${config.siteUrl}/meus-projetos`)]]) },
  );
}

// /livros — livros recomendados
export async function cmdLivros(ctx: Context) {
  const books = await listBooks(10);
  if (books.length === 0) {
    return ctx.reply("Nenhum livro disponível.", withBack([[Markup.button.url("Ver no site", `${config.siteUrl}/livros`)]]));
  }
  const lines = books.map((b) => `• *${b.title}*${b.author ? ` — _${b.author}_` : ""}${b.level ? ` · ${b.level}` : ""}`);
  await ctx.reply(
    `📚 *Livros recomendados*\n\n${lines.join("\n")}`,
    { parse_mode: "Markdown", ...withBack([[Markup.button.url("Ver biblioteca", `${config.siteUrl}/livros`)]]) },
  );
}

// /exercicios [busca] — lista com botões para escolher e resolver
export async function cmdExercicios(ctx: Context, query: string | null) {
  const s = await getSession(ctx.chat!.id);
  if (!s) return ctx.reply("Faça login para resolver exercícios: /login", withBack([[Markup.button.callback("🔐 Fazer login", "menu:login")]]));
  const list = await listExercises(query, 8);
  if (list.length === 0) {
    return ctx.reply(
      `Nenhum exercício encontrado${query ? ` para "${query}"` : ""}. Tente outra busca: /exercicios <termo>`,
      withBack([[Markup.button.url("Ver no site", `${config.siteUrl}/exercicios`)]]),
    );
  }
  const buttons = list.map((e) => [Markup.button.callback(`${e.title.slice(0, 48)} (${e.level})`, `ex:${e.ex_id}`)]);
  await ctx.reply(
    `✅ *Escolha um exercício para resolver*\n${query ? `Busca: "${query}"\n` : ""}\nAo escolher, eu mostro o objetivo e você me envia o arquivo .py com a solução — a IA corrige e marca como concluído.`,
    { parse_mode: "Markdown", ...withBack(buttons) },
  );
}

// callback ao escolher um exercício: mostra objetivo e ativa o modo de upload
export async function onPickExercise(ctx: Context, exId: string) {
  const s = await getSession(ctx.chat!.id);
  if (!s) return ctx.answerCbQuery("Faça login primeiro.");
  const ex = await getExercise(exId);
  if (!ex) return ctx.answerCbQuery("Exercício não encontrado.");
  setFlow(ctx.chat!.id, { kind: "exercise_upload", exId, objective: ex.objective as string });
  await ctx.answerCbQuery();
  await ctx.reply(
    `📝 *${ex.title}*\n_${ex.level} · ${ex.category}_\n\n*Objetivo:*\n${ex.objective}\n\n` +
      `📎 Agora *envie um arquivo .py* com a sua solução. A IA vai avaliar e, se estiver boa, marco como concluído (+15 XP).`,
    {
      parse_mode: "Markdown",
      ...withBack([[Markup.button.callback("🔀 Outro exercício", "menu:exercicios")]]),
    },
  );
}
