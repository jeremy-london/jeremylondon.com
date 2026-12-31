"""Exercise the production asset limits with small synthetic builds."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from budgets import audit


class BudgetTests(unittest.TestCase):
    def test_missing_build(self):
        with TemporaryDirectory() as tmp:
            self.assertTrue(audit(Path(tmp)))

    def test_gzip_for_text_and_disk_bytes_for_models(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "index.html").write_text("A" * 80000)
            self.assertFalse(audit(root))
            with (root / "test.onnx").open("wb") as f:
                f.truncate(17 * 1024 * 1024)
            self.assertIn("test.onnx", audit(root)[0])

    def test_many_small_modules(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "index.html").write_text("ok")
            for name in ["a.wasm", "b.wasm", "c.wasm"]:
                with (root / name).open("wb") as f:
                    f.truncate(27 * 1024 * 1024)
            self.assertIn("total", audit(root)[0])


if __name__ == "__main__":
    unittest.main()
