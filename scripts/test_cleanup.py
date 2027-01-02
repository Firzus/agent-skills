"""Verify the Orca and T3 release guards using an isolated Git repository."""
from pathlib import Path
import shutil
import os
import json
import subprocess as sp
import tempfile
import unittest


class CleanupTest(unittest.TestCase):
    def test_development_commands(self):
        cases = {
            'vite/bin/vite.js --port 49185': True,
            'vite/bin/vite.js build': False,
            'vite/bin/vite.js --mode test': True,
            'vite/bin/vite.js --mode=test': True,
            'vite/bin/vite.js preview --outDir build': True,
            '.bin/vp dev --mode test': True,
            'expo/bin/cli run:ios --no-bundler': False,
            'expo/bin/cli run:android --no-bundler': False,
            'vite/bin/vite.js --mode production build --watch': False,
            'vite-plus/dist/bin.js preview': True,
            'vite-plus/dist/bin.js check': False,
            '.bin/vp dev': True,
            '.bin/expo': True,
            '.bin/expo --offline': True,
            '.bin/expo export': False,
            '.bin/expo install': False,
            'expo/bin/cli run:ios': True,
            'expo/bin/cli run:android': True,
            'expo/bin/cli start --port 26828': True,
            'expo/bin/cli lint': False,
            'tsx/dist/cli.mjs scripts/import.ts': False,
            'esbuild.exe --service=0.25': False,
            'language-server/node_modules/vite/bin/vite.js': False,
        }
        script = """
        $ErrorActionPreference = 'Stop'
        . ./cleanup.ps1
        $root = [IO.Path]::GetFullPath('next').Replace('\\','/')
        $other = $root.Substring(0, $root.Length - 4) + 'Next'
        if (Test-WorkspaceServer "node $other/node_modules/vite/bin/vite.js" $root) {
            throw 'Case-distinct checkout selected'
        }
        $cases = [Console]::In.ReadToEnd() | ConvertFrom-Json -AsHashtable
        foreach ($case in $cases.Keys) {
            $cmd = "node $root/node_modules/$case"
            if ((Test-WorkspaceServer $cmd $root) -ne $cases[$case]) { throw $case }
        }
        """
        sp.run(["pwsh", "-NoProfile", "-Command", script], cwd=Path(__file__).parent,
               input=json.dumps(cases), text=True, check=True)

    def test_stop_only_owned_server(self):
        cleanup = Path(__file__).resolve().with_name("cleanup.ps1")
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            work = root / "t3code-feat-mcp-linked checkout"
            work.mkdir()
            sp.run(["git", "init", "--template=", "-q"], cwd=work, check=True)
            for folder in (work, root):
                (folder / "server.js").write_text("setInterval(() => {}, 1000)")
            # Launch Node directly so stopping a version manager shim cannot orphan its child.
            node = sp.check_output(["node", "-p", "process.execPath"], text=True).strip()
            servers = []
            try:
                for folder in (work, root):
                    servers.append(sp.Popen([node, str(folder / "server.js"),
                                             str(work / "server.js")], cwd=folder))
                neighbor = root / "neighbor/node_modules/vite/bin"
                neighbor.mkdir(parents=True)
                (neighbor / "vite.js").write_text("setInterval(() => {}, 1000)")
                outside = work / "../neighbor/node_modules/vite/bin/vite.js"
                servers.append(sp.Popen([node, str(outside)], cwd=work))
                for nested in (work / ".worktrees/B", work / "node_modules/B"):
                    nested.mkdir(parents=True)
                    sp.run(["git", "init", "--template=", "-q"], cwd=nested, check=True)
                    entry = nested / "node_modules/vite/bin/vite.js"
                    entry.parent.mkdir(parents=True)
                    shutil.copyfile(neighbor / "vite.js", entry)
                    servers.append(sp.Popen([node, str(entry)], cwd=nested))
                helper = work / "language-server.js"
                helper.write_text("setInterval(() => {}, 1000)")
                servers.append(sp.Popen([node, str(helper)], cwd=work))
                sp.run(["pwsh", "-NoProfile", "-Command",
                        "$ErrorActionPreference='Stop'; $checkout=$PWD.Path; "
                        ". '" + str(cleanup).replace("'", "''") + "'; Stop-WorkspaceServers"],
                       cwd=work, check=True, timeout=30)
                servers[0].wait(timeout=5)
                for other in servers[1:]:
                    self.assertIsNone(other.poll())
            finally:
                for server in servers:
                    if server.poll() is None:
                        server.kill()
                    server.wait()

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
                                cwd=folder, capture_output=True,
                                env={**os.environ, "T3CODE_PROJECT_ROOT": ""})
                self.assertEqual(result.returncode == 0, success, result.stderr)
                if success and mode == "-DryRun":
                    self.assertIn(b'"simulation"', result.stdout)

            git(main, "init", "-q", "--template=", "-b", "main")
            git(main, "add", ".")
            git(main, "commit", "-qm", "base")
            git(main, "update-ref", "refs/remotes/origin/main", "HEAD")
            git(main, "worktree", "add", "-q", "-b", "test/release", str(work))
            hook(main, "-Orca")
            hook(main, "-T3")
            result = sp.run(["pwsh", "-NoProfile", "-File", str(script), "-T3"], cwd=main,
                            env={**os.environ, "T3CODE_PROJECT_ROOT": str(main)}, capture_output=True)
            self.assertEqual(result.returncode, 0)
            self.assertIn(b"Settle incomplete", result.stdout)
            self.assertFalse((main / "stopped.txt").exists())
            hook(work, "-DryRun", success=True)
            git(main, "worktree", "lock", str(work))
            hook(work, "-DryRun")
            hook(work, "-Orca")
            hook(work, "-T3")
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
            (script.parent / "cleanup.ps1").write_text(
                "function Stop-WorkspaceServers { Set-Content stopped.txt yes }\n"
            )
            hook(work, "-T3", success=True)
            self.assertTrue((work / "stopped.txt").exists())
            git(work, "switch", "--detach", "-q")
            hook(work, "-DryRun")
            hook(work, "-Orca")
            hook(work, "-T3", success=True)
            self.assertEqual(draft.read_text(), "local edits")


if __name__ == "__main__":
    unittest.main()
