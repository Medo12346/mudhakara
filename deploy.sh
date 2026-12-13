#!/usr/bin/env bash
# One-step deploy to GitHub Pages. Needs a GitHub token (repo + workflow scope).
#   GITHUB_TOKEN=... ./deploy.sh
set -euo pipefail
TOKEN="${GITHUB_TOKEN:?set GITHUB_TOKEN}"
OWNER="${GITHUB_OWNER:-Medo12346}"
REPO="${GITHUB_REPO:-mudhakara}"
API="https://api.github.com"
hdr=(-H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2022-11-28")

echo "== whoami"
curl -sS "${hdr[@]}" "$API/user" -o /tmp/gh-user.json -w 'user http %{http_code}\n'
python3 - <<'PY'
import json
try:
    d=json.load(open('/tmp/gh-user.json'))
    print('login:', d.get('login'), '| message:', d.get('message',''))
except Exception as e:
    print('user read failed', e)
PY

echo "== create repo (ignored if it exists)"
curl -sS "${hdr[@]}" -X POST "$API/user/repos" \
  -d "{\"name\":\"$REPO\",\"description\":\"أذكار الصباح والمساء\",\"private\":false,\"has_issues\":false,\"has_wiki\":false}" \
  -o /tmp/gh-repo.json -w 'repo http %{http_code}\n'

echo "== push"
git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:$TOKEN@github.com/$OWNER/$REPO.git"
git push -u origin main
git remote set-url origin "https://github.com/$OWNER/$REPO.git"

echo "== enable Pages (GitHub Actions source)"
curl -sS "${hdr[@]}" -X POST "$API/repos/$OWNER/$REPO/pages" -d '{"build_type":"workflow"}' -o /tmp/gh-pages.json -w 'pages http %{http_code}\n'

echo "== trigger the workflow"
curl -sS "${hdr[@]}" -X POST "$API/repos/$OWNER/$REPO/actions/workflows/pages.yml/dispatches" -d '{"ref":"main"}' -w 'dispatch http %{http_code}\n'

echo "site: https://$(echo "$OWNER" | tr '[:upper:]' '[:lower:]').github.io/$REPO/"
