"""Check a template rollback and optionally stage it in a clean Git checkout."""
import argparse
import json
import re
from pathlib import Path
import subprocess


def restore(folder, apply=False):
    root = folder.parent.parent

    def git(*args):
        return subprocess.check_output(["git", "--literal-pathspecs", *args], cwd=root).decode().strip()

    if git("rev-parse", "--show-toplevel") != str(root) or git("status", "--porcelain"):
        raise SystemExit("Use a clean checkout at the repository root.")
    records = json.loads((folder / "manifest.json").read_text())["files"]
    if not records:
        raise SystemExit("Empty rollback manifest")
    for name, entry in records.items():
        if (set(entry) != {"before", "after"} or not any(entry.values())
                or any(v is not None and not re.fullmatch("[0-9a-f]{40}", v) for v in entry.values())):
            raise SystemExit(f"Invalid record for {name}")
        path = root / name
        original = folder / "files" / name
        if (not name.startswith(("src/", "scripts/")) or ".." in Path(name).parts
                or path.resolve() != path or original.resolve() != original):
            raise SystemExit(f"Unexpected path {name}")
        if entry["before"] and git("hash-object", "--no-filters", "--", str(original)) != entry["before"]:
            raise SystemExit(f"Damaged backup {name}")
        expected = entry["after"]
        if expected:
            listing = git("ls-tree", "HEAD", "--", name)
            if (not path.is_file() or path.stat().st_nlink != 1 or path.stat().st_mode & 0o111
                    or not listing.startswith("100644 blob " + expected + "\t")
                    or not git("ls-files", "-v", "--", name).startswith("H ")
                    or git("hash-object", "--", name) != expected):
                raise SystemExit(f"Changed or linked target {name}. No changes made.")
        elif path.exists() or git("ls-tree", "HEAD", "--", name):
            raise SystemExit(f"Template drift at {name}. No changes made.")
    print(f"Validated {len(records)} paths")
    if not apply:
        return
    for name, entry in records.items():
        path = root / name
        if entry["before"]:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes((folder / "files" / name).read_bytes())
        else:
            git("rm", "--", name)
    restored = [name for name, entry in records.items() if entry["before"]]
    if restored:
        git("add", "--", *restored)
    print("Rollback staged. Review the diff and run the site checks.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    restore(Path(__file__).resolve().parent, parser.parse_args().apply)
