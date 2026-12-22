"""Browser scripts import this first: a page counts as open once the app has drawn it.

Each page of the app downloads its own code, and `#app[aria-busy]` is set meanwhile (app.js `render`), so `goto` waits
for it to clear. Pages without `#app` (slide player, standalone lessons) are not affected.
"""
from playwright.sync_api import Page

DRAWN = "() => !document.querySelector('#app[aria-busy]')"
_goto = Page.goto


def goto(self, url, **options):
    response = _goto(self, url, **options)
    self.wait_for_function(DRAWN)
    return response


Page.goto = goto
