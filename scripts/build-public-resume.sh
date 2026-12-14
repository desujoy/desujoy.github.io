#!/usr/bin/env bash
# Builds public/SujoyDe_Resume.pdf from the resume source with the phone number removed.
# Usage: scripts/build-public-resume.sh [path/to/SujoyDe_Resume.tex]
set -euo pipefail
SRC="${1:-$HOME/code/resume/SujoyDe_Resume.tex}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/SujoyDe_Resume.pdf"
TMP="$(mktemp -d)"
sed -E 's/\+91 [0-9]{10} \\textbar\\ //' "$SRC" > "$TMP/SujoyDe_Resume.tex"
grep -qE '\+91 ?[0-9]{10}' "$TMP/SujoyDe_Resume.tex" && { echo "phone number still present" >&2; exit 1; }
(cd "$TMP" && pdflatex -interaction=nonstopmode -halt-on-error SujoyDe_Resume.tex >/dev/null)
cp "$TMP/SujoyDe_Resume.pdf" "$OUT"
rm -rf "$TMP"
echo "wrote $OUT"
