#!/bin/sh
# Installs the docsite skill into AI coding agents.
#
#   curl -fsSL https://raw.githubusercontent.com/sciasxp/docsite-skill/main/install.sh | sh
#   ./install.sh --agent claude,codex
#
# Run with --help for every option. POSIX sh; needs curl and tar only for the
# one-line form (a local checkout copies files directly).
set -eu

REPO="sciasxp/docsite-skill"
SKILL="docsite"
REF="main"
MARK=".installed-by-installer"
LINKMARK=".$SKILL.installer-link"   # beside a --link install: the target we linked to

AGENTS_ALL="claude codex pi opencode gemini hermes"
JOB="com.github.sciasxp.$SKILL.update"      # launchd label
CRONMARK="# $SKILL auto-update"              # tags our crontab line

usage() {
  cat <<EOF
Install the $SKILL skill into AI coding agents.

Usage: install.sh [options]

Options:
  -a, --agent LIST   Comma-separated agents: claude, codex, pi, opencode,
                     gemini, hermes, agents (~/.agents/skills, same as codex).
                     Default: every agent found on this machine.
      --all          Every agent in the list above except "agents".
  -d, --dir PATH     Also install into PATH/$SKILL (any agent with a skills
                     folder; repeatable).
      --link         Symlink to this checkout instead of copying (updates with
                     git pull). Needs a local checkout.
      --auto-update  With --link: pull the checkout daily at 09:00 (launchd on
                     macOS, cron elsewhere). --uninstall removes the schedule.
  -f, --force        Replace a $SKILL folder this installer did not create.
      --uninstall    Remove the skill from the selected agents.
  -n, --dry-run      Show what would happen; change nothing.
      --list         Show each agent's skills folder and whether it is found.
      --ref REF      Branch or tag to download when not run from a checkout
                     (default: $REF).
  -h, --help         This help.

Skills folders:
  claude    \${CLAUDE_CONFIG_DIR:-~/.claude}/skills
  codex     ~/.agents/skills (Codex's user folder; found by \${CODEX_HOME:-~/.codex})
  pi        ~/.pi/agent/skills
  opencode  \${XDG_CONFIG_HOME:-~/.config}/opencode/skills
  gemini    ~/.gemini/skills
  hermes    ~/.hermes/skills
  agents    ~/.agents/skills (the codex folder, for other agents that read it;
            never picked automatically)
EOF
}

say() { printf '%s\n' "$*"; }
warn() { printf 'warning: %s\n' "$*" >&2; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

# agent_dir NAME -> skills folder (empty if unknown)
agent_dir() {
  case $1 in
    claude)   printf '%s' "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills" ;;
    codex)    printf '%s' "$HOME/.agents/skills" ;;
    pi)       printf '%s' "$HOME/.pi/agent/skills" ;;
    opencode) printf '%s' "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills" ;;
    gemini)   printf '%s' "$HOME/.gemini/skills" ;;
    hermes)   printf '%s' "$HOME/.hermes/skills" ;;
    agents)   printf '%s' "$HOME/.agents/skills" ;;
    *)        printf '' ;;
  esac
}

# agent_found NAME: the agent's config folder exists, or its command is on PATH
agent_found() {
  _d=$(agent_dir "$1")
  [ "$1" = codex ] && _d=${CODEX_HOME:-$HOME/.codex}/skills
  [ -d "$(dirname "$_d")" ] && return 0
  case $1 in
    pi|claude|codex|opencode|gemini) command -v "$1" >/dev/null 2>&1 ;;
    *) return 1 ;;
  esac
}

AGENTS=""
DIRS=""
LINK=0
FORCE=0
UNINSTALL=0
DRY=0
LIST=0
AUTO=0

while [ $# -gt 0 ]; do
  case $1 in
    -a|--agent)   [ $# -ge 2 ] || die "$1 needs a value"; AGENTS="$AGENTS $(printf '%s' "$2" | tr ',' ' ')"; shift ;;
    --agent=*)    AGENTS="$AGENTS $(printf '%s' "${1#*=}" | tr ',' ' ')" ;;
    --all)        AGENTS="$AGENTS $AGENTS_ALL" ;;
    -d|--dir)     [ $# -ge 2 ] || die "$1 needs a value"; DIRS="$DIRS
$2"; shift ;;
    --dir=*)      DIRS="$DIRS
${1#*=}" ;;
    --link)       LINK=1 ;;
    --auto-update) AUTO=1 ;;
    -f|--force)   FORCE=1 ;;
    --uninstall)  UNINSTALL=1 ;;
    -n|--dry-run) DRY=1 ;;
    --list)       LIST=1 ;;
    --ref)        [ $# -ge 2 ] || die "$1 needs a value"; REF=$2; shift ;;
    --ref=*)      REF=${1#*=} ;;
    -h|--help)    usage; exit 0 ;;
    *)            usage >&2; die "unknown option: $1" ;;
  esac
  shift
done

[ -n "${HOME:-}" ] || die "HOME is not set"

# Auto-update: a daily `git pull --ff-only` of the checkout a --link install points at.
use_launchd() { [ "$(uname -s)" = Darwin ] && command -v launchctl >/dev/null 2>&1; }
plist() { printf '%s' "$HOME/Library/LaunchAgents/$JOB.plist"; }
schedule_status() {
  if use_launchd; then [ -f "$(plist)" ] && { echo "on (launchd: $(plist))"; return; }
  elif command -v crontab >/dev/null 2>&1; then crontab -l 2>/dev/null | grep -qF "$CRONMARK" && { echo "on (crontab)"; return; }
  fi
  echo off
}
schedule_on() {
  git=$(command -v git) || die "git is required for --auto-update"
  if [ "$DRY" = 1 ]; then say "auto-update: would pull $1 daily at 09:00"; return; fi
  if use_launchd; then
    p=$(plist); mkdir -p "$(dirname "$p")"
    cat > "$p" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$JOB</string>
  <key>ProgramArguments</key>
  <array><string>$git</string><string>-C</string><string>$1</string><string>pull</string><string>-q</string><string>--ff-only</string></array>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>
</dict>
</plist>
PLIST
    launchctl bootout "gui/$(id -u)" "$p" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$p" || warn "auto-update: launchctl could not load $p"
  else
    command -v crontab >/dev/null 2>&1 || die "crontab not found; schedule 'git -C \"$1\" pull --ff-only' yourself"
    { crontab -l 2>/dev/null | grep -vF "$CRONMARK" || true; printf '0 9 * * * "%s" -C "%s" pull -q --ff-only %s\n' "$git" "$1" "$CRONMARK"; } | crontab -
  fi
  say "auto-update: $1 pulls daily at 09:00 ($(schedule_status))"
}
schedule_off() {
  [ "$(schedule_status)" = off ] && return 0
  if [ "$DRY" = 1 ]; then say "auto-update: would remove the schedule"; return; fi
  if use_launchd; then
    launchctl bootout "gui/$(id -u)" "$(plist)" 2>/dev/null || true
    rm -f "$(plist)"
  else
    crontab -l 2>/dev/null | grep -vF "$CRONMARK" | crontab -
  fi
  say "auto-update: schedule removed (re-run with --link --auto-update for agents still linked)"
}

if [ "$LIST" = 1 ]; then
  for a in $AGENTS_ALL agents; do
    if agent_found "$a"; then s="found    "; else s="not found"; fi
    [ "$a" = agents ] && s="(=codex) "
    printf '%-9s %s  %s\n' "$a" "$s" "$(agent_dir "$a")"
  done
  printf '%-9s %s\n' "update" "$(schedule_status)"
  exit 0
fi

# Validate and de-duplicate the agent list.
SEL=""
for a in $AGENTS; do
  [ -n "$(agent_dir "$a")" ] || die "unknown agent: $a (known: $AGENTS_ALL agents)"
  case " $SEL " in *" $a "*) ;; *) SEL="$SEL $a" ;; esac
done

# No agent named: take every one found on this machine.
if [ -z "$SEL" ] && [ -z "$DIRS" ]; then
  for a in $AGENTS_ALL; do
    agent_found "$a" && SEL="$SEL $a"
  done
  [ -n "$SEL" ] || die "no agent found; name one with --agent (see --list) or a folder with --dir"
fi

# Targets: "label<TAB>skills-folder", one per line; one per folder (codex and
# agents share theirs).
TARGETS=""
SEEN="
"
for a in $SEL; do
  d=$(agent_dir "$a")
  case $SEEN in *"
$d
"*) continue ;; esac
  SEEN="$SEEN$d
"
  TARGETS="$TARGETS$a	$d
"
done
OLDIFS=$IFS
IFS='
'
for d in $DIRS; do
  [ -n "$d" ] && TARGETS="$TARGETS$d	$d
"
done
IFS=$OLDIFS

# Source: a local checkout when run from a file, else a downloaded tarball.
SRC=""
TMP=""
STAGE=""
cleanup() {
  [ -z "$STAGE" ] || rm -rf "$STAGE"
  [ -z "$TMP" ] || rm -rf "$TMP"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [ -f "$0" ]; then
  here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
  [ -f "$here/skills/$SKILL/SKILL.md" ] && SRC="$here/skills/$SKILL"
fi

if [ "$AUTO" = 1 ] && [ "$UNINSTALL" != 1 ]; then
  [ "$LINK" = 1 ] || die "--auto-update needs --link (it pulls the linked checkout)"
  [ -n "$SRC" ] && [ -e "$here/.git" ] || die "--auto-update needs a git checkout (clone the repo and run ./install.sh)"
fi

if [ "$UNINSTALL" != 1 ] && [ -z "$SRC" ]; then
  [ "$LINK" = 0 ] || die "--link needs a local checkout (clone the repo and run ./install.sh)"
  command -v curl >/dev/null 2>&1 || die "curl is required to download the skill"
  command -v tar >/dev/null 2>&1 || die "tar is required to unpack the skill"
  TMP=$(mktemp -d "${TMPDIR:-/tmp}/$SKILL.XXXXXX")
  say "Downloading $REPO@$REF"
  curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$REF" -o "$TMP/src.tgz" \
    || die "download failed (check the ref and your connection)"
  mkdir "$TMP/src"
  tar -xzf "$TMP/src.tgz" -C "$TMP/src" || die "could not unpack the download"
  for c in "$TMP"/src/*/skills/"$SKILL"; do
    [ -f "$c/SKILL.md" ] && SRC=$c
  done
  [ -n "$SRC" ] || die "skills/$SKILL/SKILL.md not found in $REPO@$REF"
fi

# is_ours DEST DIR: this installer created DEST (marker file; or a link to our
# checkout, or to the target recorded in DIR/$LINKMARK when it linked it)
is_ours() {
  if [ -L "$1" ]; then
    _t=$(readlink "$1")
    { [ -n "$SRC" ] && [ "$_t" = "$SRC" ]; } && return 0
    [ -f "$2/$LINKMARK" ] && [ "$(cat "$2/$LINKMARK")" = "$_t" ]
  else
    [ -f "$1/$MARK" ]
  fi
}

FAILED=0
DONE=0

do_one() {
  label=$1; dir=$2; dest=$dir/$SKILL

  # Never replace or remove the skill's own source (e.g. --dir <checkout>/skills).
  if [ -n "$SRC" ] && [ -d "$dir" ] && [ "$(CDPATH='' cd -- "$dir" && pwd -P)/$SKILL" = "$(CDPATH='' cd -- "$SRC" && pwd -P)" ]; then
    warn "$label: $dest is the skill's source; skipped"
    FAILED=$((FAILED + 1))
    return
  fi

  if [ -e "$dest" ] || [ -L "$dest" ]; then
    if ! is_ours "$dest" "$dir" && [ "$FORCE" != 1 ]; then
      if [ -L "$dest" ]; then
        warn "$label: $dest links to $(readlink "$dest"), not a link this installer recorded; skipped (use --force to replace it)"
      else
        warn "$label: $dest exists and was not created by this installer; skipped (use --force to replace it)"
      fi
      FAILED=$((FAILED + 1))
      return
    fi
  elif [ "$UNINSTALL" = 1 ]; then
    say "$label: not installed ($dest)"
    return
  fi

  if [ "$UNINSTALL" = 1 ]; then
    if [ "$DRY" = 1 ]; then say "$label: would remove $dest"; return; fi
    rm -rf "$dest"
    rm -f "$dir/$LINKMARK"
    say "$label: removed $dest"
    DONE=$((DONE + 1))
    return
  fi

  if [ "$LINK" = 1 ]; then how="link -> $SRC"; else how="copy"; fi
  if [ "$DRY" = 1 ]; then say "$label: would install $dest ($how)"; return; fi

  mkdir -p "$dir"
  STAGE=$dir/.$SKILL.new.$$
  rm -rf "$STAGE"
  if [ "$LINK" = 1 ]; then
    ln -s "$SRC" "$STAGE"
  else
    cp -R "$SRC" "$STAGE"
    find "$STAGE" -name .DS_Store -exec rm -f {} + 2>/dev/null || true
    printf 'installed from https://github.com/%s\n' "$REPO" > "$STAGE/$MARK"
  fi
  rm -rf "$dest"
  mv "$STAGE" "$dest"
  STAGE=""
  if [ "$LINK" = 1 ]; then
    printf '%s\n' "$SRC" > "$dir/$LINKMARK"
  else
    rm -f "$dir/$LINKMARK"
  fi
  say "$label: installed $dest ($how)"
  DONE=$((DONE + 1))
}

OLDIFS=$IFS
IFS='
'
for t in $TARGETS; do
  [ -n "$t" ] || continue
  IFS=$OLDIFS
  label=${t%%	*}
  dir=${t#*	}
  do_one "$label" "$dir"
  IFS='
'
done
IFS=$OLDIFS

# Codex used to read ~/.codex/skills: remove a copy or link this installer left there.
case " $SEL " in *" codex "*)
  legacy=${CODEX_HOME:-$HOME/.codex}/skills
  if { [ -e "$legacy/$SKILL" ] || [ -L "$legacy/$SKILL" ]; } && is_ours "$legacy/$SKILL" "$legacy"; then
    if [ "$DRY" = 1 ]; then
      say "codex: would remove old $legacy/$SKILL"
    else
      rm -rf "${legacy:?}/$SKILL"
      rm -f "$legacy/$LINKMARK"
      say "codex: removed old $legacy/$SKILL (Codex now reads ~/.agents/skills)"
    fi
  fi
  ;;
esac

[ "$UNINSTALL" = 1 ] && schedule_off

if [ "$FAILED" -gt 0 ]; then
  die "$FAILED target(s) skipped; nothing was overwritten there"
fi
[ "$AUTO" = 1 ] && [ "$UNINSTALL" != 1 ] && schedule_on "$here"
if [ "$DRY" != 1 ] && [ "$UNINSTALL" != 1 ] && [ "$DONE" -gt 0 ]; then
  say "Restart the agent, then ask for the skill by name: $SKILL"
fi
