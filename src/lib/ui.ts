import { Markup } from "telegraf";
import { config } from "../config.js";

// Botão padrão "voltar ao menu" usado em todas as telas de conteúdo.
export const backButton = () => Markup.button.callback("⬅️ Voltar ao menu", "menu:home");

// Teclado só com o botão de voltar.
export const backKeyboard = () => Markup.inlineKeyboard([[backButton()]]);

// Teclado: linha(s) de ações + botão de voltar no fim.
export function withBack(rows: ReturnType<typeof Markup.button.callback | typeof Markup.button.url>[][]) {
  return Markup.inlineKeyboard([...rows, [backButton()]]);
}

// Atalho: botão de URL para o site + voltar.
export function linkAndBack(label: string, path: string) {
  return withBack([[Markup.button.url(label, `${config.siteUrl}${path}`)]]);
}
