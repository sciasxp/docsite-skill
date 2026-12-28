# docsite

[![CI](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml)

[English](README.md) · [Español](README.es.md) · **Português (Brasil)**

Uma skill de agente que responde a uma pergunta sobre seu sistema, processo ou decisão com uma página HTML offline.

[![Uma docsite, metade no tema claro e metade no escuro: “Will the installer overwrite my folder?”, respondida por um fluxograma](docs/example.png)](docs/example.html)

Uma docsite real sobre este instalador, em inglês: [baixe o HTML](docs/example.html) e abra.

## Início rápido

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
```

Reinicie o agente e peça, em qualquer idioma. No Claude Code:

```text
/docsite como funciona nosso fluxo de login
/docsite docs/login.html
```

## Como funciona

```mermaid
flowchart LR
  Q["Sua pergunta"] --> S["Suas fontes<br>e o commit delas"] --> P["Um arquivo HTML<br>claro, escuro, celular, impressão"] --> C["Verificador<br>diz o que não conferiu"]
```

Não precisa de nenhuma outra skill. Node 18+ acrescenta a verificação estática, e o Playwright com um navegador, a visual. Sem eles, o agente segue um [roteiro](skills/docsite/references/manual-check.md).

## Instalação

O início rápido instala em todos estes que encontrar: Claude Code, Codex CLI, pi, OpenCode, Gemini CLI (ative a configuração experimental de Agent Skills) e Hermes. Para qualquer outro agente, use `--dir PATH`; `--help` lista todas as opções.

<details>
<summary>Outras formas de instalar</summary>

```sh
# só nos agentes escolhidos
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --agent claude,codex

# a partir de um clone: git pull atualiza todos os agentes
git clone https://github.com/sciasxp/docsite-skill.git
cd docsite-skill
./install.sh --link

# com o skillshare
skillshare install sciasxp/docsite-skill
```

O [skillshare](https://github.com/runkids/skillshare) é uma ferramenta à parte. O instalador precisa de um `sh` POSIX e, na forma de uma linha, de `curl` e `tar`; no Windows, use o WSL ou o Git Bash. Sem shell, copie `skills/docsite` para a pasta de skills do seu agente.

</details>

<details>
<summary>Atualizar e desinstalar</summary>

| Instalada com | Atualizar | Desinstalar |
|---|---|---|
| o comando de uma linha | rode de novo | o comando abaixo |
| `--link` | `git pull` no clone | `./install.sh --uninstall` |
| `--link --auto-update` | nada: faz pull todo dia às 09:00 | `./install.sh --uninstall` |

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --uninstall
```

Reinicie o agente depois de atualizar.

</details>

## Desenvolvimento

```sh
node --test tests/static.test.mjs   # verificador e independência da skill
tests/install.sh                    # instalador em um HOME descartável
node --test tests/visual.test.mjs   # precisa do Playwright: rode em uma pasta onde o pacote seja encontrado
```

O CI roda tudo em Linux e Windows (o instalador só em Linux), mais o `shellcheck`. No macOS, rode à mão antes do push.

## Licença

[MIT](LICENSE)
