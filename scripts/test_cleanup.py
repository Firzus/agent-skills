"""Verify the Orca release guards using an isolated Git repository."""
from pathlib import Path
import shutil
import subprocess as sp
import tempfile
import unittest


class CleanupTest(unittest.TestCase):
    def test_release_guards(self):
        with tempfile.TemporaryDirectory() as tmp:
            main = Path(tmp) / "main"
            work = Path(tmp) / "linked checkout"
            script = main / "scripts" / "archive.ps1"
            script.parent.mkdir(parents=True)
            shutil.copyfile(Path(__file__).with_name(script.name), script)

            def git(folder, *args):
                sp.run(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
                        "-c", "commit.gpgsign=false", *args], cwd=folder, check=True)

            def hook(folder, mode, success=False):
                result = sp.run(["pwsh", "-NoProfile", "-File", str(script), mode],
                                cwd=folder, capture_output=True)
                self.assertEqual(result.returncode == 0, success, result.stderr)
                if success:
                    self.assertIn(b'"simulation"', result.stdout)

            git(main, "init", "-q", "--template=", "-b", "main")
            git(main, "add", ".")
            git(main, "commit", "-qm", "base")
            git(main, "update-ref", "refs/remotes/origin/main", "HEAD")
            git(main, "worktree", "add", "-q", "-b", "test/release", str(work))
            hook(main, "-Orca")
            hook(work, "-DryRun", success=True)
            git(main, "worktree", "lock", str(work))
            hook(work, "-DryRun")
            git(main, "worktree", "unlock", str(work))
            draft = work / "untracked.txt"
            draft.write_text("local edits")
            hook(work, "-DryRun")
            git(work, "add", ".")
            hook(work, "-DryRun")
            git(work, "commit", "-qm", "unpublished")
            hook(work, "-DryRun")
            git(main, "update-ref", "refs/remotes/origin/test/release", "test/release")
            hook(work, "-DryRun", success=True)
            self.assertEqual(draft.read_text(), "local edits")


if __name__ == "__main__":
    unittest.main()
