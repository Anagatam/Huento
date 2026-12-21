#!/usr/bin/env bash
# Symlink Colopha into common coding-agent skill directories.
#
#   ./install.sh                  # link into Claude Code + Codex + Agents
#   ./install.sh --claude         # link into ~/.claude/skills/colopha
#   ./install.sh --codex          # link into ~/.codex/skills/colopha
#   ./install.sh --agents         # link into ~/.agents/skills/colopha
#   ./install.sh --cursor         # link into ~/.cursor/skills/colopha
#   ./install.sh --gemini         # link into ~/.gemini/skills/colopha
#   ./install.sh --all            # link into all of the above
#   ./install.sh --uninstall      # remove links pointing at this repo
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NAME="colopha"
mode="install"
targets=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --claude)    targets+=("$HOME/.claude/skills") ;;
    --codex)     targets+=("$HOME/.codex/skills") ;;
    --agents)    targets+=("$HOME/.agents/skills") ;;
    --cursor)    targets+=("$HOME/.cursor/skills") ;;
    --gemini)    targets+=("$HOME/.gemini/skills") ;;
    --all)       targets+=("$HOME/.claude/skills" "$HOME/.codex/skills" "$HOME/.agents/skills" "$HOME/.cursor/skills" "$HOME/.gemini/skills") ;;
    --uninstall) mode="uninstall" ;;
    -h|--help)   sed -n '2,12p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)           echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

if [[ ${#targets[@]} -eq 0 ]]; then
  targets=("$HOME/.claude/skills" "$HOME/.agents/skills" "$HOME/.codex/skills")
fi

for dir in "${targets[@]}"; do
  link="$dir/$NAME"
  if [[ "$mode" == "uninstall" ]]; then
    if [[ -L "$link" ]]; then
      resolved="$(readlink "$link")"
      if [[ "$resolved" == "$REPO" || "$resolved" == "$REPO/" ]]; then
        unlink "$link"
        echo "Removed $link"
      else
        echo "Skipped $link (points elsewhere: $resolved)"
      fi
    fi
  else
    mkdir -p "$dir"
    if [[ -L "$link" ]]; then
      resolved="$(readlink "$link")"
      if [[ "$resolved" == "$REPO" || "$resolved" == "$REPO/" ]]; then
        echo "Already linked: $link"
        continue
      fi
      echo "Skipped $link (existing symlink points to $resolved)" >&2
      continue
    fi
    if [[ -e "$link" ]]; then
      echo "Skipped $link (existing directory/file left untouched)" >&2
      continue
    fi
    ln -s "$REPO" "$link"
    echo "Linked $link -> $REPO"
  fi
done
