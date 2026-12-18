"""Summarize saved Android hierarchies locally, preserving duplicate IDs."""

import argparse
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def clipped(bounds, parent):
    if not bounds:
        return parent
    match = re.fullmatch(r"\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]", bounds)
    if not match:
        raise ValueError("Invalid bounds")
    left, top, right, bottom = map(int, match.groups())
    if parent:
        left, top = max(left, parent[0]), max(top, parent[1])
        right, bottom = min(right, parent[2]), min(bottom, parent[3])
    return left, top, right, bottom


def summarize(source, bounds=False):
    rows = []

    def visit(node, parent=None):
        xml = isinstance(node, ET.Element)
        attrs = node.attrib if xml else node
        rect = clipped(attrs.get("bounds"), parent) if bounds else None
        key = attrs.get("resource-id")
        if key:
            sensitive = str(attrs.get("password")).lower() == "true"
            labels = ["", ""] if sensitive else [attrs.get(k) or "" for k in ("text", "content-desc")]
            row = [key, *labels]
            if bounds:
                # A CLI list item can extend past its scrollable parent.
                # Never substitute the parent's rectangle for an unknown target.
                visible = attrs.get("bounds") and rect[0] < rect[2] and rect[1] < rect[3]
                row.append("[%d,%d][%d,%d]" % rect if visible else None)
            rows.append(row)
        for child in node if xml else node.get("children", []):
            visit(child, rect)

    if source.lstrip().startswith("<"):
        if "<!DOCTYPE" in source:
            raise ValueError("Unexpected document type")
        visit(ET.fromstring(source))
    else:
        for window in json.loads(source):
            for node in window["content"]:
                visit(node)
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--bounds", action="store_true", help="Include bounds clipped to known ancestors")
    args = parser.parse_args()
    try:
        rows = summarize(args.source.read_text(encoding="utf-8-sig"), args.bounds)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, ET.ParseError):
        parser.error("Expected a readable Appium XML or Android CLI layout JSON file")
    sys.stdout.buffer.write(json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode() + b"\n")
