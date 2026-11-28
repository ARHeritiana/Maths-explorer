"""tests/run_browser.py and tests/CLAUDE.md must agree about which browser scripts run."""
import re
import unittest
from pathlib import Path

TESTS = Path(__file__).resolve().parent


class BrowserRunnerTests(unittest.TestCase):
    def setUp(self):
        self.listed = set(re.findall(r"'(\w+_browser\.py)'", (TESTS / 'run_browser.py').read_text()))
        self.doc = (TESTS / 'CLAUDE.md').read_text()

    def test_every_listed_script_exists(self):
        for name in self.listed:
            self.assertTrue((TESTS / name).exists(), name)

    def test_index_claims_match_the_runner(self):
        claimed = set()
        for line in self.doc.splitlines():
            if 'run by `run_browser.py`' in line:
                claimed |= set(re.findall(r'`(\w+_browser\.py)`', line.split('|')[1] if line.startswith('|') else line))
        self.assertEqual(claimed - self.listed, set(), 'documented as run but not in run_browser.py')
        self.assertEqual({n for n in self.listed if '`' + n + '`' not in self.doc}, set(), 'run but not in the index')


if __name__ == '__main__':
    unittest.main()
