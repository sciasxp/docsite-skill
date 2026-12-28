# docsite

[![CI](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml)

**English** · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md)

An agent skill that answers a question about your system, process or decision with one offline HTML page.

[![A docsite, half in the light theme and half in the dark one: “Will the installer overwrite my folder?”, answered by a flowchart](docs/example.png)](docs/example.html)

A real docsite about this installer: [download the HTML](docs/example.html) and open it.

## Quick start

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
```

Restart your agent and ask, in any language. In Claude Code:

```text
/docsite how our login flow works
/docsite docs/login.html
```

## How it works

```mermaid
flowchart LR
  Q["Your question"] --> S["Your sources<br>and their commit"] --> P["One HTML file<br>light, dark, mobile, print"] --> C["Checker<br>says what it did not check"]
```

No other skill is needed. Node 18+ adds the static check, and Playwright with a browser adds the visual one. Without them, the agent follows a [checklist](skills/docsite/references/manual-check.md).

## Install

The quick start covers every one of these it finds: Claude Code, Codex CLI, pi, OpenCode, Gemini CLI (turn on its experimental Agent Skills setting) and Hermes. For any other agent, use `--dir PATH`; `--help` lists every option.

<details>
<summary>Other ways to install</summary>

```sh
# chosen agents only
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --agent claude,codex

# from a clone: git pull updates every agent
git clone https://github.com/sciasxp/docsite-skill.git
cd docsite-skill
./install.sh --link

# with skillshare
skillshare install sciasxp/docsite-skill
```

[skillshare](https://github.com/runkids/skillshare) is a separate tool. The installer needs a POSIX `sh`, plus `curl` and `tar` for the one-line form; on Windows, use WSL or Git Bash. Without a shell, copy `skills/docsite` into your agent's skills folder.

</details>

<details>
<summary>Update and uninstall</summary>

| Installed with | Update | Uninstall |
|---|---|---|
| the one-liner | run it again | the command below |
| `--link` | `git pull` in the clone | `./install.sh --uninstall` |
| `--link --auto-update` | nothing: it pulls daily at 09:00 | `./install.sh --uninstall` |

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --uninstall
```

Restart the agent after updating.

</details>

## Development

```sh
node --test tests/static.test.mjs   # checker and independence of the skill
tests/install.sh                    # installer in a throwaway HOME
node --test tests/visual.test.mjs   # needs Playwright: run it from a folder where the package resolves
```

CI runs them on Linux and Windows (the installer on Linux only), plus `shellcheck`. On macOS, run them by hand before a push.

## License

[MIT](LICENSE)
