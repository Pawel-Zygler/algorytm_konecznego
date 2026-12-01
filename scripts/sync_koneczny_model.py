#!/usr/bin/env python3
"""Kopiuje shared/koneczny_model.json do bloku danych w extension/services/konecznyModel.js.

Jedno źródło reguł: plik JSON. Wtyczka nie może czytać JSON synchronicznie w content script,
więc dane są osadzone w module JS między znacznikami. Test jednostkowy pilnuje zgodności.
Użycie: python3 scripts/sync_koneczny_model.py [--check]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "shared" / "koneczny_model.json"
DST = ROOT / "extension" / "services" / "konecznyModel.js"
BEGIN = "/* MODEL-DATA:BEGIN */"
END = "/* MODEL-DATA:END */"


def render() -> str:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    return json.dumps(data, ensure_ascii=False, indent=2)


def main() -> int:
    js = DST.read_text(encoding="utf-8")
    start = js.index(BEGIN) + len(BEGIN)
    stop = js.index(END)
    new_js = js[:start] + "\n  const MODEL = " + render().replace("\n", "\n  ") + ";\n  " + js[stop:]
    if "--check" in sys.argv:
        if new_js != js:
            print("konecznyModel.js nie jest zsynchronizowany z shared/koneczny_model.json", file=sys.stderr)
            return 1
        return 0
    DST.write_text(new_js, encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
