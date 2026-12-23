# docsite

[![CI](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml)

**English** · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md)

An agent skill that explains a system, a process or a decision on one offline HTML page: SVG figures, light and dark themes, print support, and a checker that tests the result.

## Quick start

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
```

Restart your agent and ask for the skill by name. In Claude Code:

```text
/docsite how our login flow works
/docsite docs/login.html
```

Ask in any language: the page comes out in the language you ask for, else the conversation's.

## What makes it different

- **It starts from the reader's doubt.** Each section answers one question, and a figure stays only when it explains better than a sentence.
- **It traces to the source.** The page declares the files it describes and the commit it was written from.
- **It is one file.** It opens offline, without JavaScript and on paper, with nothing loaded from outside.
- **It says what it did not check.** The checker tells what ran and what did not, and the skill repeats it in the hand-off.

## Where it runs

The skill does not depend on any other skill, on a given agent or on a kind of project. Everything below is optional:

| With | You get |
|---|---|
| Node 18+ (macOS, Linux, Windows) | the static check: ids, internal references, declared sources, external resources |
| Playwright and Chromium, Chrome or Edge | the visual check, with captures: light, dark, 375 px, no JavaScript, print |
| neither | a checklist the agent walks by reading the HTML |
| git | the base commit in the header |

## Install

The quick start installs into every supported agent it finds. `./install.sh --list` shows what it sees.

<details>
<summary>Other ways to install</summary>

Into chosen agents only:

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --agent claude,codex
```

From a clone; `--link` symlinks the skill, so `git pull` updates every agent:

```sh
git clone https://github.com/sciasxp/docsite-skill.git
cd docsite-skill
./install.sh --link
```

With [skillshare](https://github.com/runkids/skillshare):

```sh
skillshare install sciasxp/docsite-skill
```

</details>

<details>
<summary>Supported agents</summary>

| Agent | `--agent` | Skills folder |
|---|---|---|
| Claude Code | `claude` | `$CLAUDE_CONFIG_DIR/skills`, else `~/.claude/skills` |
| Codex CLI | `codex` | `~/.agents/skills` |
| pi | `pi` | `~/.pi/agent/skills` |
| OpenCode | `opencode` | `$XDG_CONFIG_HOME/opencode/skills`, else `~/.config/opencode/skills` |
| Gemini CLI | `gemini` | `~/.gemini/skills` (turn on its experimental Agent Skills setting) |
| Hermes | `hermes` | `~/.hermes/skills` |
| shared | `agents` | `~/.agents/skills`, the Codex folder, for other agents that read it (never picked automatically) |
| anything else | `--dir PATH` | `PATH/docsite` |

An agent counts as found when its config folder exists (`$CODEX_HOME`, else `~/.codex`, for Codex) or its command is on `PATH`. Hermes counts by its folder only.

</details>

<details>
<summary>Options and uninstall</summary>

| Option | Effect |
|---|---|
| `-a, --agent LIST` | Comma-separated agents (see the table above). |
| `--all` | Every agent except `agents`. |
| `-d, --dir PATH` | Also install into `PATH/docsite`. Repeatable. |
| `--link` | Symlink to the checkout instead of copying. |
| `--auto-update` | With `--link`: pull the checkout daily. Removed by `--uninstall`. |
| `-f, --force` | Replace an `docsite` folder this installer did not create. |
| `--uninstall` | Remove the skill from the selected agents. |
| `-n, --dry-run` | Show what would happen. |
| `--ref REF` | Branch or tag to download (one-line form). |

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --uninstall
```

The installer only replaces what it created. It recognises a copy by a marker file and a link by the target it recorded beside it. Anything else, such as a link from a skill manager, is left alone unless you pass `--force`. Selecting `codex` also removes a copy that older versions left in `~/.codex/skills`.

It needs a POSIX `sh`. The one-line form also needs `curl` and `tar`. On Windows, run it from WSL or Git Bash.

To install without a shell, copy `skills/docsite` into your agent's skills folder.

</details>

## Update

| Installed with | To update |
|---|---|
| the one-liner (a copy) | run the one-liner again |
| `--link` (a clone) | `git pull` in the clone |
| `--link --auto-update` | nothing: the clone pulls daily at 09:00 (launchd on macOS, cron elsewhere) |

```sh
./install.sh --link --auto-update   # from the clone; --list shows it, --uninstall turns it off
```

Restart the agent afterwards: skills load at startup.

## Inside the skill

```
skills/docsite/
  SKILL.md               entry point: from the reader's question to the hand-off
  assets/template.html   the page's starting point
  scripts/verify.mjs     the checker
  references/            component catalogue, prose and appearance review, manual check
```

The skill's instructions are in English because the agent reads them.

## Development

```sh
node --test tests/static.test.mjs   # checker and independence of the skill
tests/install.sh                    # installer in a throwaway HOME
node --test tests/visual.test.mjs   # needs Playwright: run it from a folder where the package resolves
```

CI runs them on Linux and Windows (the installer on Linux only), plus `shellcheck`. On macOS, run them by hand before a push.

## License

[MIT](LICENSE)
