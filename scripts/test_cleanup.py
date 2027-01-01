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

            # The pre-confirmation hook must never enter destructive cleanup.
            (script.parent / "cleanup.ps1").write_text(
                "function Get-WorkspaceServers {}\n"
                "function Stop-WorkspaceServers { throw 'Unexpected shutdown' }"
            )

            def git(folder, *args):
                sp.run(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
                        "-c", "commit.gpgsign=false", *args], cwd=folder, check=True)

            def hook(folder, mode, success=False):
                result = sp.run(["pwsh", "-NoProfile", "-File", str(script), mode],
                                cwd=folder, capture_output=True)
                self.assertEqual(result.returncode == 0, success, result.stderr)
                if success and mode == "-DryRun":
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
            hook(work, "-Orca")
            git(main, "worktree", "unlock", str(work))
            draft = work / "untracked.txt"
            draft.write_text("local edits")
            hook(work, "-DryRun")
            hook(work, "-Orca", success=True)
            self.assertEqual(draft.read_text(), "local edits")
            git(work, "add", ".")
            hook(work, "-DryRun")
            hook(work, "-Orca", success=True)
            admin = Path(sp.check_output(["git", "rev-parse", "--absolute-git-dir"],
                                         cwd=work, text=True).strip())
            pending = admin / "MERGE_HEAD"
            pending.write_text(sp.check_output(["git", "rev-parse", "HEAD"], cwd=work, text=True))
            hook(work, "-Orca")
            pending.unlink()
            git(work, "commit", "-qm", "unpublished")
            hook(work, "-DryRun")
            hook(work, "-Orca")
            git(main, "update-ref", "refs/remotes/origin/test/release", "test/release")
            hook(work, "-DryRun", success=True)
            self.assertEqual(draft.read_text(), "local edits")


if __name__ == "__main__":
    unittest.main()
