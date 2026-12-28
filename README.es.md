# docsite

[![CI](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/sciasxp/docsite-skill/actions/workflows/ci.yml)

[English](README.md) · **Español** · [Português (Brasil)](README.pt-BR.md)

Una skill de agente que responde a una pregunta sobre tu sistema, proceso o decisión con una página HTML sin conexión.

[![Una docsite, mitad en tema claro y mitad en oscuro: “Will the installer overwrite my folder?”, respondida con un diagrama de flujo](docs/example.png)](docs/example.html)

Una docsite real sobre este instalador, en inglés: [descarga el HTML](docs/example.html) y ábrelo.

## Inicio rápido

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
```

Reinicia el agente y pide, en cualquier idioma. En Claude Code:

```text
/docsite cómo funciona nuestro flujo de login
/docsite docs/login.html
```

## Cómo funciona

```mermaid
flowchart LR
  Q["Tu pregunta"] --> S["Tus fuentes<br>y su commit"] --> P["Un archivo HTML<br>claro, oscuro, móvil, impresión"] --> C["Verificador<br>dice lo que no comprobó"]
```

No necesita ninguna otra skill. Node 18+ añade la verificación estática, y Playwright con un navegador, la visual. Sin ellos, el agente sigue una [lista](skills/docsite/references/manual-check.md).

## Instalación

El inicio rápido instala en todos estos que encuentre: Claude Code, Codex CLI, pi, OpenCode, Gemini CLI (activa su ajuste experimental de Agent Skills) y Hermes. Para cualquier otro agente, usa `--dir PATH`; `--help` muestra todas las opciones.

<details>
<summary>Otras formas de instalar</summary>

```sh
# solo en los agentes elegidos
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --agent claude,codex

# desde un clon: git pull actualiza todos los agentes
git clone https://github.com/sciasxp/docsite-skill.git
cd docsite-skill
./install.sh --link

# con skillshare
skillshare install sciasxp/docsite-skill
```

[skillshare](https://github.com/runkids/skillshare) es una herramienta aparte. El instalador necesita un `sh` POSIX y, en la forma de una línea, `curl` y `tar`; en Windows, usa WSL o Git Bash. Sin shell, copia `skills/docsite` a la carpeta de skills de tu agente.

</details>

<details>
<summary>Actualizar y desinstalar</summary>

| Instalada con | Actualizar | Desinstalar |
|---|---|---|
| el comando de una línea | vuelve a ejecutarlo | el comando de abajo |
| `--link` | `git pull` en el clon | `./install.sh --uninstall` |
| `--link --auto-update` | nada: hace pull cada día a las 09:00 | `./install.sh --uninstall` |

```sh
curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh -s -- --uninstall
```

Reinicia el agente después de actualizar.

</details>

## Desarrollo

```sh
node --test tests/static.test.mjs   # verificador e independencia de la skill
tests/install.sh                    # instalador en un HOME desechable
node --test tests/visual.test.mjs   # necesita Playwright: ejecútalo en una carpeta donde se encuentre el paquete
```

El CI ejecuta todo en Linux y Windows (el instalador solo en Linux), además de `shellcheck`. En macOS, ejecútalo a mano antes del push.

## Licencia

[MIT](LICENSE)
