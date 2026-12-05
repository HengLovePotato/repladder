# Publishing this repository to GitHub

This repository was created locally with a complete history (Conventional Commits and an annotated
`v0.1.0` tag) but has **not been pushed anywhere yet**. Its commits use the placeholder identity
`Your Name <you@example.com>`, and the docs use `YOUR-USERNAME` in links and badges.

Follow these steps once to publish it under your own account.

## 1. Set your real identity for this repository

```bash
cd repladder
git config user.name  "Your Real Name"
git config user.email "you@your-domain.com"   # see the note on the contribution graph below
```

## 2. Rewrite the existing commits with that identity

This keeps every commit, message and date order, and only replaces the author and committer:

```bash
git rebase --root --exec "git commit --amend --reset-author --no-edit"
```

`--reset-author` also sets each commit's author date to the moment you run it; the order of the
history is unchanged.

## 3. Re-create the tag on the rewritten history

Rewriting changes the commit IDs, so move the tag to the new last commit:

```bash
git tag -d v0.1.0
git tag -a v0.1.0 -m "RepLadder 0.1.0"
```

## 4. Replace the username placeholder

```bash
# macOS: use sed -i '' instead of sed -i
grep -rl "YOUR-USERNAME" --exclude-dir=node_modules --exclude-dir=.git . | xargs sed -i "s/YOUR-USERNAME/your-github-login/g"
git commit -am "docs: point links and badges at the published repository"
git tag -f -a v0.1.0 -m "RepLadder 0.1.0"
```

## 5. Create the GitHub repository and push

Create an **empty** repository named `repladder` on GitHub (no README, licence or .gitignore), then:

```bash
git remote add origin https://github.com/your-github-login/repladder.git
git push -u origin main --follow-tags
```

Or with the GitHub CLI: `gh repo create your-github-login/repladder --public --source . --push`,
followed by `git push --follow-tags`.

The CI workflow runs on the first push. Add topics such as `fitness`, `strength-training`,
`nestjs`, `react`, `postgresql` and `typescript` in the repository settings.

## Contribution graph: which email to use

GitHub only counts a commit on your profile's contribution graph when the commit's **author email
is linked to your GitHub account** (and the commit is on the default branch of a non-fork
repository). Either:

- use an email you have added and verified under **Settings → Emails**, or
- use your private noreply address, shown on that page, which looks like
  `12345678+your-github-login@users.noreply.github.com`.

If the email does not match, the commits still push fine but will not appear on your graph and
will not be linked to your avatar. In that case, repeat steps 1–3 with the right email and push
again with `git push --force-with-lease origin main` and `git push --force origin v0.1.0` (only
safe while nobody else has cloned the repository).

## Automatic publishing

If you connect GitHub at https://claude.ai/customize/connectors, future daily app runs will create
and push their repositories for you automatically.
