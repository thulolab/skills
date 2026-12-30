import shutil
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parent))
import parts


class ResearchParts(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "claims.jsonl"

    def test_preserves_utf8_records_and_removes_old_parts(self):
        text = ('"' + 'é' * 5000 + '"\n') * 3
        files = parts.write_lines(self.path, text)
        self.assertEqual(len(files), 3)
        self.assertEqual(parts.read(self.path), text)
        parts.write_lines(self.path, "")
        self.assertEqual(list(self.path.parent.iterdir()), [self.path])

    def test_rejects_a_missing_part_or_mixed_sources(self):
        files = parts.write(self.path, [b"a\n", b"b\n"])
        self.path.touch()
        with self.assertRaises(ValueError):
            parts.read(self.path)
        self.path.unlink()
        files[-1].unlink()
        with self.assertRaises(ValueError):
            parts.read(self.path)

    def test_csv_parts_rebuild_from_the_tracked_ledgers(self):
        root = Path(__file__).resolve().parent.parent
        copy = self.path.parent
        shutil.copytree(root / "ledger", copy / "ledger")
        shutil.copytree(root / "tools", copy / "tools")
        subprocess.run([sys.executable, "-IB", str(copy / "tools/merge_ledgers.py")], check=True)

        def exports(folder):
            return {p.name: p.read_bytes() for p in (folder / "exports").iterdir() if p.suffix in {".csv", ".md"}}

        original = exports(root)
        rebuilt = exports(copy)
        self.assertEqual(original.keys(), rebuilt.keys())
        for name in original:
            self.assertEqual(original[name], rebuilt[name], name)

    def test_header_counts_toward_the_limit(self):
        self.assertEqual(list(parts.chunks([b"a\n", b"b\n"], b"h\n", 5)), [b"h\na\n", b"h\nb\n"])
        with self.assertRaises(ValueError):
            parts.write(self.path, parts.chunks([b"x" * 19999], b"h"))
        self.assertFalse(self.path.exists())


if __name__ == "__main__":
    unittest.main()
