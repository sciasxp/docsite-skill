# docsite

[![CI](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml)

[English](README.md) · **Español** · [Português (Brasil)](README.pt-BR.md)

Una skill de agente que explica un sistema, un proceso o una decisión en una página HTML sin conexión: figuras en SVG, temas claro y oscuro, impresión y un verificador que prueba el resultado.

## Inicio rápido

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
```

Reinicia el agente y pide la skill por su nombre. En Claude Code:

```text
/docsite cómo funciona nuestro flujo de login
/docsite docs/login.html
```

Pide en cualquier idioma: la página sale en el idioma que pidas o, si no lo dices, en el de la conversación.

## Qué la hace diferente

- **Empieza por la duda del lector.** Cada sección responde a una pregunta, y una figura solo se queda cuando explica mejor que una frase.
- **Remite a la fuente.** La página declara los archivos que describe y el commit en que se basó.
- **Es un solo archivo.** Se abre sin conexión, sin JavaScript y en papel, sin cargar nada de fuera.
- **Dice lo que no comprobó.** El verificador informa qué se ejecutó y qué no, y la skill lo repite en la entrega.

## Dónde funciona

La skill no depende de otra skill, de un agente concreto ni de un tipo de proyecto. Todo lo siguiente es opcional:

| Con | Obtienes |
|---|---|
| Node 18+ (macOS, Linux, Windows) | la verificación estática: ids, referencias internas, fuentes declaradas, recursos externos |
| Playwright y Chromium, Chrome o Edge | la verificación visual, con capturas: claro, oscuro, 375 px, sin JavaScript, impresión |
| ninguno de los dos | una lista que el agente sigue leyendo el HTML |
| git | el commit base en el encabezado |

## Instalación

El inicio rápido instala en todos los agentes compatibles que encuentre. `./install.sh --list` muestra lo que ve.

<details>
<summary>Otras formas de instalar</summary>

Solo en los agentes elegidos:

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --agent claude,codex
```

Desde un clon; `--link` crea un symlink a la skill, así que un `git pull` actualiza todos los agentes:

```sh
git clone https://github.com/sciasxp/docsite-skill.git
cd docsite-skill
./install.sh --link
```

Con [skillshare](https://github.com/runkids/skillshare):

```sh
skillshare install sciasxp/docsite-skill
```

</details>

<details>
<summary>Agentes compatibles</summary>

| Agente | `--agent` | Carpeta de skills |
|---|---|---|
| Claude Code | `claude` | `$CLAUDE_CONFIG_DIR/skills`, si no `~/.claude/skills` |
| Codex CLI | `codex` | `~/.agents/skills` |
| pi | `pi` | `~/.pi/agent/skills` |
| OpenCode | `opencode` | `$XDG_CONFIG_HOME/opencode/skills`, si no `~/.config/opencode/skills` |
| Gemini CLI | `gemini` | `~/.gemini/skills` (activa su ajuste experimental de Agent Skills) |
| Hermes | `hermes` | `~/.hermes/skills` |
| compartida | `agents` | `~/.agents/skills`, la carpeta de Codex, para otros agentes que la leen (nunca se elige automáticamente) |
| cualquier otro | `--dir PATH` | `PATH/docsite` |

Un agente cuenta como encontrado cuando existe su carpeta de configuración (`$CODEX_HOME`, si no `~/.codex`, para Codex) o su comando está en el `PATH`. Hermes cuenta solo por su carpeta.

</details>

<details>
<summary>Opciones y desinstalación</summary>

| Opción | Efecto |
|---|---|
| `-a, --agent LIST` | Agentes separados por comas (mira la tabla de arriba). |
| `--all` | Todos los agentes excepto `agents`. |
| `-d, --dir PATH` | Instala también en `PATH/docsite`. Se puede repetir. |
| `--link` | Crea un symlink al checkout en lugar de copiar. |
| `--auto-update` | Con `--link`: hace pull del checkout cada día. Lo quita `--uninstall`. |
| `-f, --force` | Reemplaza una carpeta `docsite` que este instalador no creó. |
| `--uninstall` | Quita la skill de los agentes seleccionados. |
| `-n, --dry-run` | Muestra lo que haría. |
| `--ref REF` | Rama o tag a descargar (forma de una línea). |

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --uninstall
```

El instalador solo reemplaza lo que él mismo creó. Reconoce una copia por un archivo marcador y un enlace por el destino que registró a su lado. Cualquier otra cosa, como un enlace de un gestor de skills, queda intacta a menos que pases `--force`. Elegir `codex` también quita una copia que versiones antiguas dejaron en `~/.codex/skills`.

Necesita un `sh` POSIX. La forma de una línea también necesita `curl` y `tar`. En Windows, ejecútalo desde WSL o Git Bash.

Para instalar sin shell, copia `skills/docsite` a la carpeta de skills de tu agente.

</details>

## Actualización

| Instalada con | Para actualizar |
|---|---|
| el comando de una línea (una copia) | vuelve a ejecutarlo |
| `--link` (un clon) | `git pull` en el clon |
| `--link --auto-update` | nada: el clon hace pull cada día a las 09:00 (launchd en macOS, cron en los demás) |

```sh
./install.sh --link --auto-update   # desde el clon; --list muestra el estado, --uninstall lo apaga
```

Después, reinicia el agente: las skills se cargan al iniciar.

## Por dentro de la skill

```
skills/docsite/
  SKILL.md               punto de entrada: de la pregunta del lector a la entrega
  assets/template.html   el punto de partida de la página
  scripts/verify.mjs     el verificador
  references/            catálogo de componentes, revisión de prosa y apariencia, comprobación manual
```

Las instrucciones de la skill están en inglés porque quien las lee es el agente.

## Desarrollo

```sh
node --test tests/static.test.mjs   # verificador e independencia de la skill
tests/install.sh                    # instalador en un HOME desechable
node --test tests/visual.test.mjs   # necesita Playwright: ejecútalo en una carpeta donde se encuentre el paquete
```

El CI ejecuta todo en Linux y Windows (el instalador solo en Linux), además de `shellcheck`. En macOS, ejecútalo a mano antes del push.

## Licencia

[MIT](LICENSE)
