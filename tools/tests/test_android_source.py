import json
import runpy
import unittest
from pathlib import Path

script = Path(__file__).resolve().parents[1] / "appium/troubleshooting/scripts/summarize-android-source.py"
summarize = runpy.run_path(str(script))["summarize"]


class AndroidSourceTest(unittest.TestCase):
    def test_duplicates_and_sensitive_labels(self):
        xml = """<hierarchy><v resource-id="entry" text="日本語"/>
                 <v resource-id="entry" password="true" text="private" content-desc="secret"/>
                 <v text="untagged"/></hierarchy>"""
        self.assertEqual(summarize(xml), [["entry", "日本語", ""], ["entry", "", ""]])

    def test_partial_row_and_flat_layout(self):
        row = {"resource-id": "row6", "bounds": "[42,1502][1038,1670]"}
        parent = {"bounds": "[42,500][1038,1649]", "children": [row]}
        for node, expected in [(parent, "[42,1502][1038,1649]"), (row, row["bounds"])]:
            source = json.dumps([{"content": [node]}])
            self.assertEqual(summarize(source, bounds=True), [["row6", "", "", expected]])

    def test_missing_or_invisible_bounds(self):
        xml = """<v bounds="[0,0][10,10]"><v resource-id="a"/>
                 <v resource-id="b" bounds="[20,0][30,10]"/></v>"""
        self.assertEqual(summarize(xml, bounds=True), [["a", "", "", None], ["b", "", "", None]])


if __name__ == "__main__":
    unittest.main()
