from types import SimpleNamespace

from app.scrapers.common import NotFound


class FakePages:
    """No lugar do HttpClient: páginas prontas, por URL; o resto dá 404."""

    def __init__(self, pages):
        self.pages = pages

    def get(self, url):
        if url not in self.pages:
            raise NotFound(f"{url} respondeu HTTP 404")
        return SimpleNamespace(text=self.pages[url])
