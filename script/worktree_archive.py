"""Local Windows worktree snapshots. No cleanup or service lifecycle operations."""
import argparse
import ctypes as ct
import hashlib
import json
import os
from pathlib import Path, PureWindowsPath
import re
import stat
import subprocess as sp
import sys
import uuid
import zlib

try:
    from cryptography.exceptions import InvalidTag
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError:
    sys.exit("Install the cryptography package for Python 3.12 or newer.")

SCRIPT_ROOT = Path(__file__).resolve().parents[1]
BLOCK = 4 * 1024 * 1024
ENV = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
ENV.update(GIT_OPTIONAL_LOCKS="0", GIT_NO_LAZY_FETCH="1", GIT_TERMINAL_PROMPT="0")


class Blob(ct.Structure):
    _fields_ = [("size", ct.c_uint32), ("data", ct.c_void_p)]


def protect(data, decrypt=False):
    # DPAPI authenticates the manifest and binds it to the current Windows user.
    source = Blob(len(data), ct.cast(ct.c_char_p(data), ct.c_void_p))
    result = Blob()
    api = ct.windll.crypt32
    call = api.CryptUnprotectData if decrypt else api.CryptProtectData
    if not call(ct.byref(source), None, None, None, None, 1, ct.byref(result)):
        raise OSError("DPAPI failed. Check the Windows account and archive integrity.")
    try:
        return ct.string_at(result.data, result.size)
    finally:
        ct.windll.kernel32.LocalFree(ct.c_void_p(result.data))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def git(root, *args, data=b""):
    return sp.check_output(["git", "-c", "core.fsmonitor=false", *args],
                           cwd=root, env=ENV, input=data)


def state(root):
    admin = Path(git(root, "rev-parse", "--absolute-git-dir").decode().strip())
    require(not any((admin / f).exists() for f in (
        "MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge",
        "rebase-apply", "BISECT_LOG", "index.lock", "sequencer")), "Git operation in progress")
    index = git(root, "ls-files", "--stage", "-z")
    for row in index.split(b"\0")[:-1]:
        mode, _, stage = row.split(b"\t", 1)[0].split()
        require(stage == b"0" and mode != b"160000", "Unmerged index or submodule")
    require(all(row.startswith(b"H ") for row in git(root, "ls-files", "-v", "-z").split(b"\0")[:-1]),
            "Sparse, unmerged or assume-unchanged index")
    return dict(head=git(root, "rev-parse", "--verify", "HEAD").decode().strip(),
                branch=git(root, "branch", "--show-current").decode().strip(),
                index=index.decode(), status=git(root, "status", "--porcelain=v1", "-z",
                                                 "--no-renames", "-uno").decode())


def inventory(root, pattern):
    tracked = set(git(root, "ls-files", "-z").decode().casefold().split("\0"))
    parents = {p.as_posix() for f in tracked for p in Path(f).parents}
    files, skipped = {}, []

    def ignored(name):
        rc = sp.run(["git", "check-ignore", "-q", "--", name + "/"], cwd=root, env=ENV).returncode
        require(rc in (0, 1), "Could not check ignored directory")
        return rc == 0

    def visit(folder):
        for path in folder.iterdir():
            name = path.relative_to(root).as_posix()
            if path.name.casefold() == ".git":
                require(folder == root, "Nested repository needs a separate backup")
                continue
            info = path.lstat()
            if path.is_junction():
                target = path.resolve()
                require(target.is_relative_to(root / "node_modules") and
                        name.casefold() not in parents, "Unexpected junction: " + name)
                skipped.append(name)
                continue
            if path.is_symlink():
                link = os.readlink(path)
                require(not PureWindowsPath(link).drive and not PureWindowsPath(link).root and path.resolve().is_relative_to(root),
                        "External symlink: " + name)
                files[name] = dict(link=link, directory=bool(info.st_file_attributes & 16))
                continue
            require(not info.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT,
                    "Unsupported reparse point: " + name)
            if path.is_dir():
                if re.search(pattern, name + "/", re.I) and name.casefold() not in parents:
                    if ignored(name):
                        skipped.append(name)
                        continue
                if (path / ".git").is_file() and ignored(name):
                    common = ("rev-parse", "--path-format=absolute", "--git-common-dir")
                    require(git(root, *common) == git(path, *common), "Unrelated nested repository")
                    skipped.append(name)
                    continue
                files[name] = dict(directory=True)
                visit(path)
            else:
                require(path.is_file(), "Unsupported entry: " + name)
                files[name] = dict(size=info.st_size, modified=info.st_mtime_ns)
    visit(root)
    return files, sorted(skipped)


class Store:
    def __init__(self, stream, root):
        self.root = root
        self.stream = stream
        self.key = AESGCM.generate_key(bit_length=256)
        self.cipher = AESGCM(self.key)
        self.counter = 0
        self.digest = hashlib.sha256()
        self.buffer = bytearray()

    def flush(self):
        if self.buffer:
            # A fresh key per archive makes monotonic nonces unique for this key.
            block = self.cipher.encrypt(self.counter.to_bytes(12, "big"), bytes(self.buffer), None)
            self.counter += 1
            header = len(block).to_bytes(4, "little")
            for part in (header, block):
                self.stream.write(part)
                self.digest.update(part)
            self.buffer.clear()

    def add(self, source):
        digest, size = hashlib.sha256(), 0
        while chunk := source.read(BLOCK - len(self.buffer)):
            digest.update(chunk)
            size += len(chunk)
            self.buffer.extend(chunk)
            if len(self.buffer) == BLOCK:
                self.flush()
        return dict(size=size, sha256=digest.hexdigest())

    def command(self, *args):
        with sp.Popen(args, cwd=self.root, env=ENV, stdout=sp.PIPE, stdin=sp.DEVNULL) as process:
            with process.stdout:
                record = self.add(process.stdout)
            require(process.wait() == 0, f"{args[0]} export failed")
            return record


def database_exports(project, store, root):
    if project == "huzounet":
        container, user = "huzounet-app-postgres-1", "huzounet"
        admin = git(root, "rev-parse", "--absolute-git-dir").strip()
        common = git(root, "rev-parse", "--path-format=absolute", "--git-common-dir").strip()
        if admin == common:
            names = ["huzounet", "huzounet_website"]
        else:
            suffix = hashlib.sha256(str(root).lower().encode()).hexdigest()[:20]
            names = ["huzounet_wt_" + suffix, "huzounet_website_wt_" + suffix]
    elif project == "forge":
        marker = Path(git(root, "rev-parse", "--absolute-git-dir").decode().strip()) / "forge-instance"
        if not marker.exists():
            require((root / ".git").is_dir(), "Forge instance marker missing")
            return {"forge": store.command("docker", "exec", "back-office-postgres-1",
                                           "pg_dump", "-Fc", "--no-password", "-U", "forge", "-d", "forge")}
        key = marker.read_text().strip()
        require(re.fullmatch("[a-f0-9]{32}", key), "Invalid Forge instance")
        container, user, names = "forge-wt-" + key, "forge", ["forge_" + key]
        label = sp.check_output(["docker", "inspect", "--format",
                                 '{{index .Config.Labels "forge.worktree"}}', container])
        require(label.decode().strip() == key, "Wrong Forge database owner")
    else:
        raise ValueError("No PostgreSQL profile for this project")
    available = sp.check_output(["docker", "exec", container, "psql", "-XAtw", "-U", user,
                                 "-d", "postgres", "-c", "select datname from pg_database"]).decode().splitlines()
    require(names[0] in available, "Worktree database unavailable")
    names = [name for name in names if name in available]
    return {name: store.command("docker", "exec", container, "pg_dump", "-Fc",
                                "--no-password", "-U", user, "-d", name) for name in names}

def digest_file(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def backup(args):
    root = args.checkout.resolve() if args.checkout else SCRIPT_ROOT
    if root != SCRIPT_ROOT:
        common = ("rev-parse", "--path-format=absolute", "--git-common-dir")
        require((root / ".git").is_file() and git(root, *common) == git(SCRIPT_ROOT, *common),
                "Expected a linked checkout of this repository")
    folder = args.archive.resolve() / args.project / uuid.uuid4().hex
    require(not folder.is_relative_to(root) and not folder.is_relative_to(SCRIPT_ROOT), "Archive must be outside the checkout")
    before = state(root)
    files, skipped = inventory(root, args.exclude)
    folder.mkdir(parents=True)
    data = folder / "data.bin"
    with data.open("xb") as stream:
        store = Store(stream, root)
        bundle = store.command("git", "bundle", "create", "-q", "-", "HEAD")
        # A staged blob need not be reachable from any commit in the bundle.
        staged = {}
        changes = git(root, "diff", "--cached", "--raw", "--no-abbrev", "--no-renames", "-z")
        for change in changes.split(b"\0")[:-1:2]:
            oid = change.split()[3].decode()
            if oid.strip("0") and oid not in staged:
                staged[oid] = store.command("git", "cat-file", "blob", oid)
        databases = database_exports(args.project, store, root) if args.postgres else {}
        for name, entry in files.items():
            if "size" in entry:
                with (root / name).open("rb") as source:
                    record = store.add(source)
                require(record["size"] == entry["size"], "File changed during backup")
                entry.update(record)
        store.flush()
        stream.flush()
        os.fsync(stream.fileno())
    after, excluded = inventory(root, args.exclude)
    for name, entry in after.items():
        if "size" in entry:
            entry["sha256"] = digest_file(root / name)
    require(before == state(root) and files == after and skipped == excluded,
            "Checkout changed during backup. Retry with writers paused.")
    manifest = dict(version=2, key=store.key.hex(), project=args.project, git=before, files=files, skipped=skipped,
                    bundle=bundle, staged=staged, databases=databases, sha256=store.digest.hexdigest())
    # Publish the authenticated manifest last. An interrupted write cannot pass verification.
    meta = folder / "pending"
    meta.write_bytes(protect(zlib.compress(json.dumps(manifest).encode())))
    verify(folder, args.project, meta)
    meta.rename(folder / "manifest.dpapi")
    return folder, manifest


def blocks(stream, meta, digest):
    cipher = AESGCM(bytes.fromhex(meta["key"])) if meta["version"] == 2 else None
    counter = 0
    while size := stream.read(4):
        count = int.from_bytes(size, "little")
        require(len(size) == 4 and 0 < count <= BLOCK + 65536, "Invalid block length")
        chunk = stream.read(count)
        digest.update(size)
        digest.update(chunk)
        require(len(chunk) == count, "Truncated block")
        # The first local snapshots used DPAPI directly on each data block.
        if cipher is None:
            yield protect(chunk, decrypt=True)
        else:
            yield cipher.decrypt(counter.to_bytes(12, "big"), chunk, None)
        counter += 1


def records(meta):
    yield "bundle", "HEAD.bundle", meta["bundle"]
    for oid, entry in meta["staged"].items():
        yield "blob", oid, entry
    for name, entry in meta["databases"].items():
        yield "database", name, entry
    for name, entry in meta["files"].items():
        if "size" in entry:
            yield "file", name, entry


def safe_path(root, name):
    parts = name.split("/")
    require(all(p not in ("", ".", "..") and p.lower() != ".git" and
                not p.endswith((" ", ".")) and not re.search(r'[\\:\x00]', p)
                and not PureWindowsPath(p).is_reserved() for p in parts), "Invalid archive path")
    path = root.joinpath(*parts)
    require(path.resolve().is_relative_to(root), "Path escaped destination")
    return path


def verify(folder, project, manifest=None, destination=None):
    raw = (manifest or folder / "manifest.dpapi").read_bytes()
    meta = json.loads(zlib.decompress(protect(raw, decrypt=True)))
    require(meta["version"] in (1, 2) and meta["project"] == project, "Wrong project or format")
    data = folder / "data.bin"
    checksum = hashlib.sha256()
    with data.open("rb") as stream:
        chunks = blocks(stream, meta, checksum)
        pending = memoryview(b"")
        for kind, name, entry in records(meta):
            remaining = entry["size"]
            digest = hashlib.sha256()
            target = None
            if destination:
                if kind == "file":
                    target = safe_path(destination, name)
                elif kind == "database":
                    require(re.fullmatch("[a-z0-9_]+", name), "Invalid database name")
                    target = destination / ".git" / "database-backups" / (name + ".dump")
                else:
                    target = destination / ".git" / name
                target.parent.mkdir(parents=True, exist_ok=True)
            with (target.open("xb") if target else open(os.devnull, "wb")) as out:
                while remaining:
                    if not pending:
                        pending = memoryview(next(chunks, b""))
                        require(pending, "Missing data")
                    part = pending[:remaining]
                    out.write(part)
                    digest.update(part)
                    remaining -= len(part)
                    pending = pending[len(part):]
            require(digest.hexdigest() == entry["sha256"], "Record SHA-256 mismatch")
            if target:
                require(digest_file(target) == entry["sha256"], "Restored SHA-256 mismatch")
                if kind == "blob":
                    oid = git(destination, "hash-object", "-w", "--no-filters", str(target))
                    require(oid.decode().strip() == name, "Wrong staged blob")
                    target.unlink()
        require(not pending and next(chunks, None) is None, "Trailing data")
    require(checksum.hexdigest() == meta["sha256"], "Archive SHA-256 mismatch")
    return meta


def restore(args):
    folder = args.archive.resolve()
    root = args.destination.absolute()
    require(not root.is_symlink() and not root.is_junction() and not root.exists(),
            "Choose a new, empty destination path")
    root = root.resolve()
    require(not root.is_relative_to(SCRIPT_ROOT) and not root.is_relative_to(folder),
            "Restore outside the source checkout and archive")
    verify(folder, args.project)
    root.mkdir(parents=True)
    git(root, "init", "-q", "--template=")
    meta = verify(folder, args.project, destination=root)
    expected = meta["git"]
    bundle = root / ".git" / "HEAD.bundle"
    git(root, "bundle", "verify", "-q", str(bundle))
    git(root, "bundle", "unbundle", str(bundle))
    bundle.unlink()
    if expected["branch"]:
        git(root, "symbolic-ref", "HEAD", "refs/heads/" + expected["branch"])
    git(root, "update-ref", "--no-deref" if not expected["branch"] else "--create-reflog",
        "HEAD", expected["head"])
    git(root, "read-tree", "--empty")
    git(root, "update-index", "-z", "--index-info", data=expected["index"].encode())
    git(root, "fsck", "--full", "--no-dangling")
    for name, entry in meta["files"].items():
        if "link" not in entry and entry.get("directory"):
            safe_path(root, name).mkdir(parents=True, exist_ok=True)
    # Links come last so extraction never writes through an archived symlink.
    for name, entry in meta["files"].items():
        if "link" in entry:
            path = safe_path(root, name)
            require((path.parent / entry["link"]).resolve().is_relative_to(root), "External link")
            os.symlink(entry["link"], path, target_is_directory=entry["directory"])
            require(os.readlink(path) == entry["link"], "Link verification failed")
    require(state(root) == expected, "Restored Git state differs")
    return root, meta


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["backup", "verify", "restore"])
    parser.add_argument("project")
    parser.add_argument("archive", type=Path)
    parser.add_argument("--checkout", type=Path)
    parser.add_argument("--destination", type=Path)
    parser.add_argument("--exclude", default=r"(^|/)node_modules/$")
    parser.add_argument("--postgres", action="store_true")
    args = parser.parse_args()
    if args.action == "backup":
        path, meta = backup(args)
    elif args.action == "verify":
        path, meta = args.archive, verify(args.archive, args.project)
    else:
        path, meta = restore(args)
    print(json.dumps(dict(mode=args.action, path=str(path), backupVerified=True,
                          safeToRemove=False, sha256=meta["sha256"], head=meta["git"]["head"],
                          files=sum("size" in f for f in meta["files"].values()),
                          excluded=meta["skipped"], postgresDumps=list(meta["databases"]))))


if __name__ == "__main__":
    try:
        main()
    except InvalidTag:
        sys.exit("Archive authentication failed. Damaged or mismatched data.")
    except (OSError, ValueError, sp.CalledProcessError, zlib.error) as error:
        sys.exit(f"Archive operation failed: {error}")
