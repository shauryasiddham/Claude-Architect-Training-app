# Keystone — a CCA-F exam trainer for macOS

Keystone is a desktop app for preparing for the **Claude Certified Architect – Foundations (CCA-F)** exam. You learn the syllabus, practise with instant right/wrong feedback, sit timed mock exams, and ask an AI tutor about anything you don't understand. The tutor runs on your existing **Claude Pro/Max subscription** through Claude Code, so you don't need a paid API key.

> Unofficial. This project is not affiliated with or endorsed by Anthropic. The exam facts come from Anthropic's public *CCA-F Exam Guide* (v0.2). Treat the official guide as the source of truth.

## What's inside

| Area | What it does |
|---|---|
| **Today** | Readiness gauge against the 720 pass mark, due reviews, weakest tasks, streak. |
| **Learn** | 36 lesson sections: a beginner primer plus one section for each of the 30 task statements, with "Exam trap" callouts. |
| **Practice** | Quiz sessions with feedback after every answer. Each wrong option has its own explanation. You can filter by domain, task, scenario, the official samples, unseen, mistakes or flagged, or use the smart mix. |
| **Review** | Spaced repetition (Leitner boxes: 10 min → 1 d → 3 d → 7 d → 16 d → 35 d), adjusted by how confident you were. |
| **Mock Exam** | 60 questions, 4 random scenarios, 120 minutes, and an estimated scaled score with a per-domain breakdown. |
| **Progress** | Mastery per domain and per task, plus activity history. |
| **Glossary** | 72 terms. |
| **Question Forge** | Generates new practice questions with Claude. They are checked for structure, but their facts are **unverified**. |
| **Tutor (⌘J)** | A side-panel chat. "Ask tutor about this question" attaches the question to the chat. If you haven't answered yet, the tutor gives hints and doesn't reveal the answer. |

There are 147 questions in the bank: Anthropic's 12 official sample questions plus 135 original ones. Every task statement and every scenario is covered.

## Install (Mac with Apple silicon)

1. Download **[Keystone-mac-arm64.zip](https://github.com/shauryasiddham/claude-architect-training-app/releases/latest/download/Keystone-mac-arm64.zip)**. Safari unzips it for you.
2. Drag **Keystone.app** into your **Applications** folder. This matters: updates can only install there.
3. Open it. The first time, macOS says it can't verify the developer, because the app isn't signed with a paid Apple certificate. Click **Done**, then go to **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to Keystone. You only need to do this once.

### Updates

Keystone updates itself. Every few hours it checks the latest GitHub release. When there's a new version, it downloads it in the background and refuses it unless:
- its SHA-256 checksum matches the published one, and
- the version number inside matches, and
- `codesign --verify` passes.

You'll then see **Update ready** in the sidebar. Click it to restart into the new version, or just keep working and it installs the next time you quit. Your progress lives in `~/Library/Application Support/Keystone/`, outside the app, so updates never touch it. **Settings → Updates** has "Check now", the release notes, and a switch to turn automatic downloads off.

Apple's standard update system (Squirrel / electron-updater) only works with a paid Developer ID certificate, so Keystone uses its own small updater instead: `electron/updater.cjs`.

### Publishing a new version

GitHub builds the app on a Mac for free, because this repo is public.

1. Bump `"version"` in `package.json`, for example `1.0.1`, and add a `## 1.0.1` section to `CHANGELOG.md`. That section becomes the "What's new" text in the app.
2. Commit and push to the default branch.
3. `.github/workflows/release.yml` sees a version that hasn't been released yet. It builds, ad-hoc signs and zips the app on a Mac, writes `latest.json`, and publishes release `v1.0.1`. Every installed copy picks it up within a few hours.

## Running from source

Requirements: Node.js 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

To build the zip yourself (macOS only):

```bash
npm run dist
```

### Connecting the tutor to your Claude subscription

1. Install Claude Code:
   ```bash
   curl -fsSL https://claude.ai/install.sh | bash
   ```
2. Run `claude`, type `/login`, and sign in with your Claude Pro account.
3. Open Keystone. The tutor's status dot turns green.

Notes:
- Tutor and Forge requests count toward your plan's **usage limits**. Opus uses them up much faster than Sonnet, and Haiku is the cheapest option. You can change the model in Settings.
- If `ANTHROPIC_API_KEY` is set in your shell, Keystone removes it from the tutor's environment, so you are never billed through the API by accident.
- The tutor runs with no file or shell tools. It can only search the web, and you can turn that off in Settings.

## Development

```bash
npm run validate
```
Checks the content: unique ids, 4 options per question, an explanation for every option, coverage, and answer-length bias.

```bash
npm run typecheck
```

Your progress is saved to `~/Library/Application Support/Keystone/keystone-progress.json`. You can export or import it from Settings.

## Honest caveats

- The **scaled score is an estimate.** Anthropic doesn't publish how raw scores convert to the scaled score, so Keystone uses a linear mapping. Aim well above 720.
- I wrote the original questions from the official guide. They are not leaked exam items. Forge questions are AI-generated and can be wrong.
- In multiple-choice question banks, the correct answer is often the longest option, which lets you guess well without knowing the material. The validator stops that: the correct option can be the longest or the shortest in no more than 35% of questions.
