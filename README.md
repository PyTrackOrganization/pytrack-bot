<div align="center">

<img src="docs/marca/logo.png" alt="Logo: PyTrack no Telegram" width="120" />

# PyTrack no Telegram: exercícios de Python corrigidos no chat

**Mande o arquivo .py no Telegram e receba nota, comentários e XP.**

Bot oficial da PyTrack, plataforma de estudo de Python. No chat dá para entrar na conta, escolher exercícios, enviar a solução, ver trilhas, projetos, ranking e o plano.

🔗 **Bot:** [t.me/PyTrack_SaaS_Bot](https://t.me/PyTrack_SaaS_Bot) · **PyTrack:** [www.pytrack.com.br](https://www.pytrack.com.br)

> 🤝 **Vai continuar o projeto (você ou outro agente/dev)?** A chave `service_role` do Supabase fica só no servidor do bot, nunca no repositório. O roteamento está em `src/index.ts` e cada grupo de comandos em `src/commands/`.

<br/>

![Telegram](https://img.shields.io/badge/Telegram-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)
![Telegraf](https://img.shields.io/badge/Telegraf-2CA5E0?style=for-the-badge&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

</div>

---

## 📑 Sumário

1. [O que é](#-o-que-é)
2. [É um SaaS ou Micro-SaaS?](#-é-um-saas-ou-micro-saas)
3. [Visão geral em números](#-visão-geral-em-números)
4. [O que ele faz](#-o-que-ele-faz)
5. [Arquitetura](#-arquitetura)
6. [Segurança](#-segurança)
7. [Rodar](#-rodar)
8. [Comandos](#-comandos)
9. [Fluxo de resolução de exercício](#-fluxo-de-resolução-de-exercício)
10. [Perguntas frequentes](#-perguntas-frequentes)
11. [Licença](#-licença)

---

## 🎯 O que é

Bot oficial da PyTrack no Telegram (@PyTrack_SaaS_Bot): login com a conta, perfil, XP e plano, exercícios de Python com correção por IA a partir de arquivos .py, trilhas, projetos e ranking, tudo pelo chat. TypeScript, Telegraf e Supabase.

---

## 🏷 É um SaaS ou Micro-SaaS?

O **PyTrack é um SaaS** de ensino de Python. Este repositório é só o bot dele.

---

## 📊 Visão geral em números

| Item | Quantidade |
|---|---|
| Arquivos no repositório | 26 |
| Linhas de código | 1.174 |
| Linguagens principais | TypeScript |
| Fluxos do GitHub Actions | 2 |

Contagem de 25/12/2026, sem dependências nem arquivos gerados pela instalação.

---

## ✨ O que ele faz

| Recurso | Descrição |
|--------|-----------|
| 🔐 **Login** | Entra com a sua conta PyTrack; o bot identifica seu plano automaticamente. |
| 👤 **Perfil & Plano** | Veja XP, nível, assinatura e gerencie o plano. |
| ✅ **Exercícios com IA** | Escolha um exercício, **envie um arquivo `.py`** com a solução → a IA avalia, dá nota/feedback e marca como concluído (+XP). |
| 📦 **Projetos & Trilhas** | Liste projetos do portfólio e as 17 trilhas. |
| 🏆 **Ranking** | Top da comunidade por XP. |
| 👑 **Admin** | Comandos exclusivos: métricas, gestão de usuários, alterar planos, broadcast. |

---

## 🧱 Arquitetura

```
pytrack-bot/
  src/
    index.ts            # bot principal (Telegraf), roteamento e fluxo de login
    setup.ts            # registra comandos/descrição no Telegram
    config.ts           # env + lista de admins
    lib/
      supabase.ts       # cliente admin (service role)
      sessions.ts       # sessões por chat (tabela telegram_sessions) + refresh de token
      platform.ts       # login, dados, correção de exercício (Edge Function)
      broadcast.ts      # avisos em massa
      state.ts          # estado de conversa (login, upload de exercício)
    commands/
      account.ts        # /perfil /plano /ranking
      learn.ts          # /trilhas /projetos /exercicios + escolha
      exercise.ts       # recebe .py → corrige por IA → marca concluído
      admin.ts          # /admin /stats /usuarios /usuario /plano_set /broadcast
```

- **Telegraf** (framework robusto de bots).
- **Supabase** (service role) para sessões, dados e comandos admin.
- **Edge Function `correct-exercise`** para a correção por IA (respeita a chave BYOK do usuário).
- Sessões persistidas em `telegram_sessions`; conclusões em `exercise_completions`.

---

## 🔐 Segurança

- A senha enviada no login é **apagada da conversa** imediatamente após o uso.
- Tokens de sessão são guardados no banco (service role) e **renovados automaticamente** (refresh).
- Comandos admin só funcionam para os e-mails em `ADMIN_EMAILS`.

---

## 💻 Rodar

```bash
cd pytrack-bot
npm install
cp .env.example .env     # preencha BOT_TOKEN, SUPABASE_*, etc.
npm run setup            # registra os comandos no Telegram (uma vez)
npm start                # inicia o bot (polling)
```

> Para produção, rode em um host 24/7 (Railway, Render, Fly.io, VPS, etc.). Em escala, prefira **webhook** a polling.

---

## 💬 Comandos

**Usuário:** `/start` · `/login` · `/logout` · `/perfil` · `/plano` · `/trilhas` · `/exercicios [busca]` · `/projetos` · `/ranking` · `/ajuda`

**Admin:** `/admin` · `/stats` · `/usuarios` · `/usuario <email>` · `/plano_set <email> <tier>` · `/broadcast <mensagem>`

---

## 🔄 Fluxo de resolução de exercício

1. `/exercicios fastapi` → o bot lista exercícios (botões).
2. Você toca em um → o bot mostra o **objetivo**.
3. Você **envia o arquivo `.py`** com a solução.
4. A IA corrige: **nota, pontos fortes, melhorias e solução de referência**.
5. Se a nota ≥ 60, o exercício é **marcado como concluído** e você ganha XP.

---

<div align="center">

Feito com 🐍 pela **PyTrack**, [www.pytrack.com.br](https://www.pytrack.com.br)

</div>

---

## ❓ Perguntas frequentes

**O bot guarda minha senha?**
Não. A mensagem com a senha é apagada da conversa logo depois do uso.

**Preciso pagar?**
Os recursos seguem o plano da sua conta no PyTrack.

**Qual nota conclui o exercício?**
60 ou mais.

---

## 📄 Licença

Veja o arquivo [LICENSE](LICENSE).

---

<div align="center">

Feito por [Estevam Souza](https://www.estevamsouza.com.br)

</div>
