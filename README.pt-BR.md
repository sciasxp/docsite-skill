# docsite

[![CI](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml)

[English](README.md) · [Español](README.es.md) · **Português (Brasil)**

Uma skill de agente que explica um sistema, um processo ou uma decisão em uma página HTML offline: figuras em SVG, temas claro e escuro, impressão e um verificador que testa o resultado.

## Início rápido

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
```

Reinicie o agente e peça a skill pelo nome. No Claude Code:

```text
/docsite como funciona nosso fluxo de login
/docsite docs/login.html
```

Peça em qualquer idioma: a página sai no idioma que você pedir ou, se não disser, no da conversa.

## O que a torna diferente

- **Começa pela dúvida do leitor.** Cada seção responde a uma pergunta, e uma figura só fica quando explica melhor que uma frase.
- **Aponta para a fonte.** A página declara os arquivos que descreve e o commit em que se baseou.
- **É um arquivo só.** Abre offline, sem JavaScript e no papel, sem carregar nada de fora.
- **Diz o que não conferiu.** O verificador informa o que rodou e o que não rodou, e a skill repete isso na entrega.

## Onde roda

A skill não depende de outra skill, de um agente específico nem de um tipo de projeto. Tudo abaixo é opcional:

| Com | Você tem |
|---|---|
| Node 18+ (macOS, Linux, Windows) | a verificação estática: ids, referências internas, fontes declaradas, recursos externos |
| Playwright e Chromium, Chrome ou Edge | a verificação visual, com capturas: claro, escuro, 375 px, sem JavaScript, impressão |
| nenhum dos dois | um roteiro que o agente segue lendo o HTML |
| git | o commit de base no cabeçalho |

## Instalação

O início rápido instala em todos os agentes suportados que encontrar. `./install.sh --list` mostra o que ele vê.

<details>
<summary>Outras formas de instalar</summary>

Só nos agentes escolhidos:

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --agent claude,codex
```

A partir de um clone; `--link` cria um symlink para a skill, então um `git pull` atualiza todos os agentes:

```sh
git clone https://github.com/sciasxp/docsite-skill.git
cd docsite-skill
./install.sh --link
```

Com o [skillshare](https://github.com/runkids/skillshare):

```sh
skillshare install sciasxp/docsite-skill
```

</details>

<details>
<summary>Agentes suportados</summary>

| Agente | `--agent` | Pasta de skills |
|---|---|---|
| Claude Code | `claude` | `$CLAUDE_CONFIG_DIR/skills`, senão `~/.claude/skills` |
| Codex CLI | `codex` | `~/.agents/skills` |
| pi | `pi` | `~/.pi/agent/skills` |
| OpenCode | `opencode` | `$XDG_CONFIG_HOME/opencode/skills`, senão `~/.config/opencode/skills` |
| Gemini CLI | `gemini` | `~/.gemini/skills` (ative a configuração experimental de Agent Skills) |
| Hermes | `hermes` | `~/.hermes/skills` |
| compartilhada | `agents` | `~/.agents/skills`, a pasta do Codex, para outros agentes que a leem (nunca escolhida automaticamente) |
| qualquer outro | `--dir PATH` | `PATH/docsite` |

Um agente conta como encontrado quando a pasta de configuração dele existe (`$CODEX_HOME`, senão `~/.codex`, para o Codex) ou o comando dele está no `PATH`. O Hermes conta só pela pasta.

</details>

<details>
<summary>Opções e desinstalação</summary>

| Opção | Efeito |
|---|---|
| `-a, --agent LIST` | Agentes separados por vírgula (veja a tabela acima). |
| `--all` | Todos os agentes, exceto `agents`. |
| `-d, --dir PATH` | Instala também em `PATH/docsite`. Pode repetir. |
| `--link` | Cria um symlink para o checkout em vez de copiar. |
| `--auto-update` | Com `--link`: faz pull do checkout todo dia. Removido pelo `--uninstall`. |
| `-f, --force` | Substitui uma pasta `docsite` que este instalador não criou. |
| `--uninstall` | Remove a skill dos agentes selecionados. |
| `-n, --dry-run` | Mostra o que faria. |
| `--ref REF` | Branch ou tag a baixar (forma de uma linha). |

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --uninstall
```

O instalador só substitui o que ele mesmo criou. Ele reconhece uma cópia por um arquivo marcador e um link pelo alvo que registrou ao lado. Qualquer outra coisa, como um link de um gerenciador de skills, fica intocada, a menos que você passe `--force`. Selecionar `codex` também remove uma cópia que versões antigas deixaram em `~/.codex/skills`.

Ele precisa de um `sh` POSIX. A forma de uma linha também precisa de `curl` e `tar`. No Windows, rode pelo WSL ou pelo Git Bash.

Para instalar sem shell, copie `skills/docsite` para a pasta de skills do seu agente.

</details>

## Atualização

| Instalada com | Para atualizar |
|---|---|
| o comando de uma linha (uma cópia) | rode o comando de novo |
| `--link` (um clone) | `git pull` no clone |
| `--link --auto-update` | nada: o clone faz pull todo dia às 09:00 (launchd no macOS, cron nos outros) |

```sh
./install.sh --link --auto-update   # a partir do clone; --list mostra o estado, --uninstall desliga
```

Depois, reinicie o agente: as skills são carregadas na inicialização.

## Por dentro da skill

```
skills/docsite/
  SKILL.md               ponto de entrada: da pergunta do leitor à entrega
  assets/template.html   o ponto de partida da página
  scripts/verify.mjs     o verificador
  references/            catálogo de componentes, revisão de prosa e aparência, conferência manual
```

As instruções da skill estão em inglês porque quem as lê é o agente.

## Desenvolvimento

```sh
node --test tests/static.test.mjs   # verificador e independência da skill
tests/install.sh                    # instalador em um HOME descartável
node --test tests/visual.test.mjs   # precisa do Playwright: rode em uma pasta onde o pacote seja encontrado
```

O CI roda tudo em Linux e Windows (o instalador só em Linux), mais o `shellcheck`. No macOS, rode à mão antes do push.

## Licença

[MIT](LICENSE)
