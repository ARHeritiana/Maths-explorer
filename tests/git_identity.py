"""Fail when a new commit exposes a personal e-mail address.

The site is public, and so is its Git history. Author, committer and Co-Authored-By addresses must be GitHub
noreply addresses (`<id>+<login>` at users.noreply.github.com, `noreply` at github.com) or `noreply` at anthropic.com.

Only commits after BASELINE are checked: the history before it is not rewritten (owner approval needed), so older
commits are reported by `--history` for information and never fail the check. A pull request branch is checked on its own
commits, and a commit dated before the baseline commit was made before this check existed: it is not judged either (a
branch started earlier keeps passing; every commit made after the baseline is strict). No address is printed in full, so a
CI log does not repeat what the check protects: only the commit, the role and the domain are shown.

Usage:  python tests/git_identity.py            check BASELINE..HEAD (CI, pull requests: strict)
        python tests/git_identity.py --warn     same, but report only and exit 0 (CI on main: see below)
        python tests/git_identity.py --history  count the older exposed commits (informational, exit 0)
"""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Last commit of main before this check existed (54172bb, 28 November 2026).
BASELINE = '54172bb1925d734b8a6c72a662d304366026dd4a'
ALLOWED = re.compile(r'^(?:\d+\+[A-Za-z0-9-]+@users\.noreply\.github\.com|noreply@github\.com|noreply@anthropic\.com)$', re.I)
EMAIL = re.compile(r'[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+')
SEP = '\x1e'


def git(*args, cwd=ROOT):
    return subprocess.run(['git', *args], cwd=cwd, capture_output=True, text=True)


def exposed(log_text, since=None):
    """Return (sha, role, domain) for every address in `log_text` that is not an allowed noreply address.

    `log_text` is the output of: git log --format=%H%x1f%ae%x1f%ce%x1f%ct%x1f%B%x1e
    `since`: a Unix time; commits made at or before it are not judged.
    """
    found = []
    for record in log_text.split(SEP):
        if not record.strip():
            continue
        sha, author, committer, when, body = (record.strip('\n').split('\x1f', 4) + [''])[:5]
        if since is not None and when.isdigit() and int(when) <= since:
            continue
        roles = [('author', author), ('committer', committer)]
        for line in body.splitlines():
            if re.match(r'\s*(co-authored-by|signed-off-by)\s*:', line, re.I):
                roles += [('trailer', e) for e in EMAIL.findall(line)]
        for role, email in roles:
            if email and not ALLOWED.match(email):
                found.append((sha[:10], role, email.rsplit('@', 1)[-1]))
    return found


def history(rev_range, cwd=ROOT, since=None):
    out = git('log', '--format=%H%x1f%ae%x1f%ce%x1f%ct%x1f%B%x1e', rev_range, cwd=cwd)
    if out.returncode:
        raise RuntimeError(out.stderr.strip())
    return exposed(out.stdout, since)


def main(argv):
    if '--history' in argv:
        old = history(BASELINE)
        shas = {sha for sha, _, _ in old}
        print(f'{len(shas)} commit(s) up to the baseline expose an address outside the noreply forms (informational).')
        return 0
    if git('cat-file', '-e', BASELINE + '^{commit}').returncode:
        print('FAIL baseline commit not found: fetch the full history (actions/checkout with fetch-depth: 0).')
        return 2
    rng = f'{BASELINE}..HEAD'
    # A pull request is checked out as a merge of main and the branch: look at the branch's own commits only,
    # not at what reached main meanwhile (that is judged when main is checked).
    parents = git('rev-list', '--parents', '-n', '1', 'HEAD').stdout.split()
    if len(parents) == 3 and os.environ.get('GITHUB_EVENT_NAME') == 'pull_request':
        rng = f'{parents[1]}..{parents[2]}'
    stamp = git('show', '-s', '--format=%ct', BASELINE).stdout.strip()
    bad = history(rng, since=int(stamp) if stamp.isdigit() else None)
    for sha, role, domain in bad:
        print(f'FAIL commit {sha}: {role} address at {domain} is not a GitHub noreply address')
    if bad:
        if '--warn' in argv:
            print('WARNING only: on main the squash commit takes the address of the account that merged the pull '
                  'request. Make that account private (GitHub Settings > Emails), then drop --warn in .github/workflows/checks.yml.')
            return 0
        print('Use the GitHub noreply address (Settings > Emails > Keep my email addresses private) and amend or '
              'recreate the commit; a squash merge takes the author address from the account that opened the pull request.')
        return 1
    print('ok   no new commit exposes a personal address')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
