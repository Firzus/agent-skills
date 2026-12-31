"""Exercise the public PowerShell commands on a disposable linked checkout."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess as sp
import tempfile
import unittest


class ArchiveTest(unittest.TestCase):
    def test_round_trip(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            main, work = base / "main", base / "linked checkout"

            def git(folder, *args):
                return sp.check_output(["git", "-c", "user.name=Fixture", "-c",
                                        "user.email=fixture@example.invalid", "-c",
                                        "commit.gpgsign=false", *args], cwd=folder)

            def archive(*args, fail=False):
                result = sp.run(["pwsh", "-NoProfile", "-File", str(work / "script/archive.ps1"),
                                 *args], cwd=base, capture_output=True)
                if fail:
                    self.assertNotEqual(result.returncode, 0)
                    return
                self.assertEqual(result.returncode, 0, result.stderr)
                return json.loads(result.stdout)

            main.mkdir()
            git(main, "init", "-q", "--template=", "-b", "main")
            (main / ".gitignore").write_bytes(b"node_modules/\n.env.local\n")
            (main / "deleted").write_bytes(b"old")
            git(main, "add", ".")
            git(main, "commit", "-qm", "base")
            git(main, "worktree", "add", "-q", "-b", "test/archive", str(work))
            (work / "script").mkdir()
            for filename in ("archive.ps1", "worktree_archive.py"):
                shutil.copyfile(Path(__file__).with_name(filename), work / "script" / filename)
            (work / "binary").write_bytes(b"base")
            git(work, "add", ".")
            git(work, "commit", "-qm", "local only")
            (work / "binary").write_bytes(b"\0" + os.urandom(4200000))
            git(work, "add", "binary")
            (work / "binary").write_bytes(b"\0working copy")
            (work / "deleted").unlink()
            (work / "empty").mkdir()
            (work / "node_modules").mkdir()
            (work / "node_modules/cache").write_bytes(b"regenerate")
            (work / "non suivi été").write_bytes(b"untracked")
            secret = os.urandom(48)
            (work / ".env.local").write_bytes(secret)
            index = Path(git(work, "rev-parse", "--absolute-git-dir").decode().strip()) / "index"
            initial = index.read_bytes()
            archive(fail=True)
            result = archive("-Backup", "-ArchiveRoot", str(base / "archives"))
            self.assertEqual(initial, index.read_bytes())
            folder = Path(result["path"])
            data = folder / "data.bin"
            payload = data.read_bytes()
            self.assertEqual(hashlib.sha256(payload).hexdigest(), result["sha256"])
            self.assertNotIn(secret, payload)
            self.assertTrue(archive("-Verify", str(folder))["backupVerified"])
            restored = base / "restore"
            archive("-Restore", str(folder), "-Destination", str(restored))
            for args in (("rev-parse", "HEAD"), ("ls-files", "-s", "-z"),
                         ("status", "--porcelain", "-z")):
                self.assertEqual(git(work, *args), git(restored, *args))
            for name in ("binary", "non suivi été", ".env.local"):
                self.assertEqual((work / name).read_bytes(), (restored / name).read_bytes())
            self.assertFalse((restored / "node_modules").exists())
            self.assertTrue((restored / "empty").is_dir())
            archive("-Restore", str(folder), "-Destination", str(restored), fail=True)
            data.write_bytes(payload[:-1] + bytes([payload[-1] ^ 1]))
            archive("-Verify", str(folder), fail=True)
            archive("-Restore", str(folder), "-Destination", str(base / "corrupt"), fail=True)
            self.assertFalse((base / "corrupt").exists())
            data.write_bytes(payload)
            manifest = folder / "manifest.dpapi"
            manifest.write_bytes(manifest.read_bytes()[:-16])
            archive("-Verify", str(folder), fail=True)
            git(work, "switch", "-q", "--detach")
            detached = archive("-Backup", "-ArchiveRoot", str(base / "archives"))
            archive("-Restore", detached["path"], "-Destination", str(base / "detached"))
            self.assertEqual(git(base / "detached", "branch", "--show-current"), b"")


if __name__ == "__main__":
    unittest.main()
