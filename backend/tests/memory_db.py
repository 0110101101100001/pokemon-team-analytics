"""Banco em memória para os scrapers: o pedaço da API do supabase-py que eles usam."""

from types import SimpleNamespace


class Query:
    def __init__(self, db, name):
        self.db, self.name = db, name
        self.filters, self.action, self.payload = [], "select", None
        self.ordering, self.window, self.negate = None, None, False

    @property
    def not_(self):
        self.negate = True
        return self

    def select(self, _columns="*"):
        return self

    def eq(self, column, value):
        return self._filter(lambda row: row.get(column) == value)

    def in_(self, column, values):
        return self._filter(lambda row: row.get(column) in values)

    def is_(self, column, value):
        assert value == "null"
        return self._filter(lambda row: row.get(column) is None)

    def _filter(self, test):
        negate, self.negate = self.negate, False
        self.filters.append((lambda row: not test(row)) if negate else test)
        return self

    def order(self, column, desc=False):
        self.ordering = (column, desc)
        return self

    def limit(self, size):
        self.window = (0, size - 1)
        return self

    def range(self, start, end):
        self.window = (start, end)
        return self

    def upsert(self, rows, on_conflict, ignore_duplicates=False):
        self.action, self.payload = "upsert", rows if isinstance(rows, list) else [rows]
        self.keys, self.ignore = on_conflict.split(","), ignore_duplicates
        return self

    def insert(self, rows):
        self.action, self.payload = "insert", rows
        return self

    def update(self, values):
        self.action, self.payload = "update", values
        return self

    def delete(self):
        self.action = "delete"
        return self

    def execute(self):
        table = self.db.tables.setdefault(self.name, [])
        matches = [row for row in table if all(test(row) for test in self.filters)]
        if self.action == "select":
            if self.ordering:
                column, desc = self.ordering
                matches.sort(key=lambda row: row.get(column) or "", reverse=desc)
            if self.window:
                matches = matches[self.window[0]:self.window[1] + 1]
            return SimpleNamespace(data=[dict(row) for row in matches])
        if self.action == "insert":
            table.extend(dict(row) for row in self.payload)
        elif self.action == "upsert":
            for row in self.payload:
                existing = next((old for old in table if all(old.get(k) == row[k] for k in self.keys)), None)
                if existing is None:
                    table.append(dict(row))
                elif not self.ignore:
                    existing.update(row)
        elif self.action == "update":
            for row in matches:
                row.update(self.payload)
        elif self.action == "delete":
            self.db.tables[self.name] = [row for row in table if row not in matches]
        self.db.writes.append((self.action, self.name))
        return SimpleNamespace(data=[])


class MemoryDB:
    """Tabelas como listas de linhas; `writes` guarda (ação, tabela) de cada escrita."""

    def __init__(self, tables=None):
        self.tables, self.writes = tables or {}, []

    def table(self, name):
        return Query(self, name)
