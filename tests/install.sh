#!/usr/bin/env bash
# Smoke-tests install.sh in a throwaway HOME. Exit 1 on any failure.
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
fail=0

ok()  { printf 'ok   %s\n' "$1"; }
bad() { printf 'FAIL %s\n' "$1"; fail=1; }
has()   { if grep -qE "$3" <<<"$2"; then ok "$1"; else bad "$1: output lacks /$3/"; fi; }
lacks() { if grep -qE "$3" <<<"$2"; then bad "$1: output has /$3/"; else ok "$1"; fi; }

echo "== install.sh"
H="$W/home"; mkdir -p "$H/.claude"
inst() { HOME="$H" CLAUDE_CONFIG_DIR='' XDG_CONFIG_HOME='' CODEX_HOME='' sh "$ROOT/install.sh" "$@" 2>&1; }
D="$H/.claude/skills/docsite"

inst --agent claude --dry-run >/dev/null
if [ ! -e "$D" ]; then ok "dry run changes nothing"; else bad "dry run created $D"; fi
inst --agent claude >/dev/null
if [ -f "$D/SKILL.md" ]; then ok "copy install"; else bad "copy install: no $D/SKILL.md"; fi
has "list shows claude found" "$(inst --list)" '^claude +found'
inst --agent claude --uninstall >/dev/null
if [ ! -e "$D" ]; then ok "uninstall copy"; else bad "uninstall left $D"; fi
inst --agent claude --link >/dev/null
if [ -L "$D" ] && [ -f "$D/SKILL.md" ]; then ok "link install"; else bad "link install: $D is not a working link"; fi
inst --agent claude --uninstall >/dev/null
if [ ! -e "$D" ] && [ ! -L "$D" ]; then ok "uninstall link"; else bad "uninstall left the link $D"; fi
mkdir -p "$D"; echo mine > "$D/SKILL.md"
inst --agent claude >/dev/null
if grep -q mine "$D/SKILL.md"; then ok "foreign folder kept without --force"; else bad "foreign folder overwritten"; fi
C="$W/clone"; mkdir -p "$C"; cp -R "$ROOT/install.sh" "$ROOT/skills" "$C/"   # a copy: the guard must not be tested on the real source
HOME="$H" sh "$C/install.sh" --dir "$C/skills" --link --force >/dev/null 2>&1
if [ ! -L "$C/skills/docsite" ] && [ -f "$C/skills/docsite/SKILL.md" ]; then ok "never replaces its own source"; else bad "--dir <checkout>/skills --link --force replaced the source"; fi
HOME="$H" sh "$C/install.sh" --dir "$C/skills" --uninstall --force >/dev/null 2>&1
if [ -f "$C/skills/docsite/SKILL.md" ]; then ok "never uninstalls its own source"; else bad "--uninstall --force removed the source"; fi

echo "== install.sh --auto-update (stubbed uname, launchctl and crontab)"
B="$W/bin"; mkdir -p "$B"
# shellcheck disable=SC2016  # the stubs expand their own variables when they run (also below)
printf '#!/bin/sh\necho "$FAKE_OS"\n' > "$B/uname"
printf '#!/bin/sh\necho "$*" >> "%s/launchctl.log"\n' "$W" > "$B/launchctl"
# shellcheck disable=SC2016
printf '#!/bin/sh\nif [ "$1" = -l ]; then [ -f "%s/crontab" ] || exit 1; exec /bin/cat "%s/crontab"; fi\n/bin/cat > "%s/crontab.new" && mv "%s/crontab.new" "%s/crontab"\n' "$W" "$W" "$W" "$W" "$W" > "$B/crontab"
chmod +x "$B"/*
auto() { FAKE_OS=$1; shift; FAKE_OS=$FAKE_OS PATH="$B:$PATH" inst "$@"; }
rm -rf "$D"
P="$H/Library/LaunchAgents/com.github.sciasxp.docsite.update.plist"

has "needs --link" "$(auto Darwin --agent claude --auto-update)" 'needs --link'
auto Darwin --agent claude --link --auto-update >/dev/null
if grep -qF "<string>$ROOT</string>" "$P" 2>/dev/null; then ok "launchd: plist pulls the checkout"; else bad "launchd: no plist for $ROOT at $P"; fi
has "launchd: job loaded"        "$(command cat "$W/launchctl.log")" '^bootstrap gui/[0-9]+ '
has "launchd: --list shows it"   "$(auto Darwin --list)" '^update +on \(launchd'
auto Darwin --agent claude --uninstall >/dev/null
if [ ! -e "$P" ]; then ok "launchd: uninstall removes the plist"; else bad "launchd: plist left at $P"; fi
has "launchd: job unloaded"      "$(tail -1 "$W/launchctl.log")" '^bootout gui/[0-9]+ '

rm -f "$W/crontab"   # no crontab yet: the common first install
auto Linux --agent claude --link --auto-update >/dev/null
tab=$(command cat "$W/crontab" 2>/dev/null)
has   "cron: first schedule written"   "$tab" "^0 9 \\* \\* \\* \".*git\" -C \"$ROOT\" pull -q --ff-only # docsite auto-update$"
auto Linux --agent claude --link --auto-update >/dev/null   # our line is the only one
tab=$(command cat "$W/crontab" 2>/dev/null)
if [ "$(grep -c 'auto-update' <<<"$tab")" = 1 ]; then ok "cron: re-install keeps exactly one line"; else bad "cron: $(grep -c 'auto-update' <<<"$tab") lines after re-install"; fi
echo '0 1 * * * echo mine' >> "$W/crontab"
has   "cron: --list shows it"       "$(auto Linux --list)" '^update +on \(crontab\)'
auto Linux --agent claude --uninstall >/dev/null
tab=$(command cat "$W/crontab")
lacks "cron: uninstall removes the line" "$tab" 'auto-update'
has   "cron: other lines kept"           "$tab" 'echo mine'

[ "$fail" = 0 ] && echo "all passed"
exit "$fail"
