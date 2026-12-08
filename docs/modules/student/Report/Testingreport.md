6. Local Commands
Backend (cd server):
npm run lint
npm run type-check
npm run build
npx --yes knip@6 --no-progress
npm audit --audit-level=high
Frontend (cd client):
npm run lint
npm run type-check
npm run build
npx --yes knip@6 --no-progress
npm audit --audit-level=high
Repo-wide Duplicate Code (from root):
npx --yes jscpd@5 . --config .jscpd.json