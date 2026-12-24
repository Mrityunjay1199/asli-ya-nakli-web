#!/usr/bin/env python3
"""PreToolUse guard: block agent writes to files that must not be edited by hand.
Called by .kiro/hooks/path-guard.json on the file-writing tools only. Reads the hook
payload on stdin; allowed calls print nothing. A blocked call exits 3 (the hook maps it
to 2) with the reason on stderr. Rules live in .kiro/scripts/protected-paths.json.
Only path-like parameters are inspected, never file content. Any internal error allows
the call: this is a seatbelt against drift, not a security boundary.
"""
import json, os, re, sys

PATH_KEYS = {"path", "paths", "filepath", "file_path", "targetfile", "target_file",
             "sourcepath", "source_path", "destination", "destinationpath",
             "destination_path", "oldpath", "newpath", "old_path", "new_path"}
INPUT_KEYS = {"tool_input", "toolinput", "arguments", "parameters", "input", "args"}

def paths_in(obj, under_key=False):
    if isinstance(obj, str):
        if under_key:
            return [obj]
        try:
            return paths_in(json.loads(obj)) if obj.lstrip()[:1] in "{[" else []
        except ValueError:
            return []
    if isinstance(obj, list):
        return [p for v in obj for p in paths_in(v, under_key)]
    if isinstance(obj, dict):
        out = []
        for k, v in obj.items():
            key = k.lower() if isinstance(k, str) else ""
            out += paths_in(v, key in PATH_KEYS or (under_key and key not in INPUT_KEYS))
        return out
    return []

def main():
    here = os.path.dirname(os.path.abspath(__file__))
    rules = json.load(open(os.path.join(here, "protected-paths.json")))["block"]
    payload = json.load(sys.stdin)
    for raw in paths_in(payload):
        path = raw.replace("\\", "/")
        for rule in rules:
            if re.search(rule["pattern"], path):
                sys.stderr.write("Blocked: %s is protected. %s\n" % (raw, rule["why"]))
                return 3
    return 0

if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        sys.exit(0)
