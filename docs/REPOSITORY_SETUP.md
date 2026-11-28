# Repository identity and publication review

Inspection on 2026-11-07:

- Workspace: `C:\ai-mother-tongue`.
- Git CLI is available, but this directory is **not inside a Git repository**.
- No local repository root, branch, origin URL, commits, staging area, or history could be inspected.
- No Git initialization, remote change, staging, commit, push, or history rewrite was performed.
- The exact intended GitHub URL and whether it is empty or already contains work must be confirmed by the owner before Git operations.

The source tree can be prepared independently. The existing verification workflow needs no application secrets and contains no publication/deployment step. A hosted CI result is unavailable until the repository is confirmed and changes are pushed and executed there.

## Proposed commands — review only

These commands have **not** been executed. First establish the intended repository and inspect any existing remote history. If it already contains work, clone/inspect that repository separately and integrate the prepared files deliberately; do not initialize an unrelated history here and force it onto the remote.

For a confirmed **new empty** repository only, from this workspace:

```powershell
git init -b main
$RepositoryUrl = Read-Host 'Exact owner-confirmed GitHub repository URL'
git remote add origin $RepositoryUrl
git remote get-url origin
git status --short --untracked-files=normal
```

Verify ignore rules and run a secret scanner before staging. Inspect example configuration as public templates; never add private environment files, dependencies, virtual environments, database files or generated output. If a secret was ever committed, rotate it and discuss remediation before publishing; rewriting history requires explicit permission.

Suggested explicit staging scope, followed by human review:

```powershell
git add .gitignore .dockerignore .github README.md docs backend frontend deploy
git add AI_FEATURES.md CONVERSATIONS.md CURRICULUM.md FRONTEND_PREVIEW.md
git add PHASE_STATUS.md PRODUCTION_READINESS.md PROJECT_CONTEXT.md TEST_REPORT.md VOICE_FEATURES.md
git diff --cached --stat
git diff --cached --check
git diff --cached
git status --short
```

Check the complete staged diff for personal data and credentials locally; do not paste sensitive findings into logs or chats. Run an appropriate staged/history secret scanner as well. Do not treat a clean filename list as a content audit.

Only after reviewing the exact staged result and confirming the destination:

```powershell
git commit -m "Prepare portfolio-ready language learning platform"
git log -1 --oneline
git remote get-url origin
# Final owner review/authorization before publication:
git push -u origin main
```

No force-push is proposed. For an existing repository, retain its branch/history and adapt the integration plan after inspection. These instructions do not authorize an automatic push.
