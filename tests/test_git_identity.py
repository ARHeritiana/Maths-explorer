"""Regression tests for tests/git_identity.py, on a throw-away repository."""
import subprocess
import tempfile
import unittest
from pathlib import Path

import git_identity
from git_identity import git

AT = '@'                                  # addresses are assembled so that no address literal is in the source
PRIVATE = 'someone' + AT + 'example.org'  # fixture only: not a real address
NOREPLY = '12345+someone' + AT + 'users.noreply.github.com'
GITHUB = 'noreply' + AT + 'github.com'
ANTHROPIC = 'noreply' + AT + 'anthropic.com'


def commit(repo, name, author, committer, message='m', date=None):
    (Path(repo) / name).write_text(name)
    env = ({'GIT_AUTHOR_DATE': date, 'GIT_COMMITTER_DATE': date} if date else {}) | {'GIT_AUTHOR_NAME': 'A', 'GIT_AUTHOR_EMAIL': author, 'GIT_COMMITTER_NAME': 'C',
           'GIT_COMMITTER_EMAIL': committer, 'PATH': '/usr/bin:/bin:/usr/local/bin', 'HOME': repo}
    subprocess.run(['git', 'add', name], cwd=repo, check=True, env=env)
    subprocess.run(['git', 'commit', '-q', '-m', message], cwd=repo, check=True, env=env)
    return subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=repo, capture_output=True, text=True, check=True).stdout.strip()


class GitIdentityTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = self.tmp.name
        subprocess.run(['git', 'init', '-q'], cwd=self.repo, check=True)
        self.base = commit(self.repo, 'a', PRIVATE, PRIVATE)       # old history: tolerated

    def tearDown(self):
        self.tmp.cleanup()

    def test_noreply_forms_pass(self):
        commit(self.repo, 'b', NOREPLY, GITHUB)
        commit(self.repo, 'c', ANTHROPIC, ANTHROPIC)
        self.assertEqual(git_identity.history(f'{self.base}..HEAD', cwd=self.repo), [])

    def test_author_committer_and_trailer_are_caught_without_the_local_part(self):
        commit(self.repo, 'b', PRIVATE, GITHUB)
        commit(self.repo, 'c', NOREPLY, PRIVATE)
        commit(self.repo, 'd', NOREPLY, NOREPLY, 'x\n\nCo-Authored-By: Friend <' + PRIVATE + '>')
        roles = sorted(r for _, r, _ in git_identity.history(f'{self.base}..HEAD', cwd=self.repo))
        self.assertEqual(roles, ['author', 'committer', 'trailer'])
        self.assertTrue(all(d == 'example.org' for _, _, d in git_identity.history(f'{self.base}..HEAD', cwd=self.repo)))

    def test_lookalike_noreply_is_refused(self):
        commit(self.repo, 'b', 'x' + AT + 'users.noreply.github.com.evil.org', NOREPLY)
        commit(self.repo, 'c', GITHUB + '.evil.org', NOREPLY)
        self.assertEqual(len(git_identity.history(f'{self.base}..HEAD', cwd=self.repo)), 2)

    def test_commits_dated_before_the_baseline_are_not_judged_later_ones_are(self):
        old = commit(self.repo, 'b', PRIVATE, PRIVATE, date='2020-01-01T00:00:00')
        commit(self.repo, 'c', PRIVATE, GITHUB, date='2026-12-01T00:00:00')
        base_time = int(subprocess.run(['git', 'show', '-s', '--format=%ct', old], cwd=self.repo, capture_output=True, text=True).stdout)
        found = git_identity.history(f'{self.base}..HEAD', cwd=self.repo, since=base_time)
        self.assertEqual([r for _, r, _ in found], ['author'], 'only the commit made after the cutoff is judged')
        self.assertEqual(len(git_identity.history(f'{self.base}..HEAD', cwd=self.repo)), 3)

    def test_history_before_the_baseline_is_not_part_of_the_range(self):
        self.assertEqual(git_identity.history(f'{self.base}..HEAD', cwd=self.repo), [])
        self.assertEqual(len(git_identity.history(self.base, cwd=self.repo)), 2)


if __name__ == '__main__':
    unittest.main()
