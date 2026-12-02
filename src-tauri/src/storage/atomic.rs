use std::fs::{self, File, OpenOptions};
use std::io::{self, Write};
use std::path::Path;

use uuid::Uuid;

/// Write a file the app owns so readers see either the old or the new content, never a partial file.
///
/// The temporary file is created exclusively with owner-only permissions, flushed to disk,
/// renamed over the target, and the directory entry is synced. The temporary file is always removed.
pub fn write(path: &Path, content: &[u8]) -> io::Result<()> {
    replace(path, content, |_| Ok(()))
}

/// Write a file the user chose, such as an export, as atomically as [`write`]. A symlink is written through to its
/// target instead of being replaced by a plain file, an existing file keeps its permissions, and a new file gets the
/// usual `rw-r--r--` instead of owner-only.
pub fn write_user_file(path: &Path, content: &[u8]) -> io::Result<()> {
    let target = fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
    let permissions = fs::metadata(&target).ok().map(|metadata| metadata.permissions());
    replace(&target, content, |file| match permissions {
        Some(permissions) => file.set_permissions(permissions),
        None => default_permissions(file),
    })
}

fn replace(path: &Path, content: &[u8], permissions: impl FnOnce(&File) -> io::Result<()>) -> io::Result<()> {
    let directory = path.parent().ok_or_else(|| io::Error::new(io::ErrorKind::InvalidInput, "no parent directory"))?;
    let temporary = directory.join(format!(".write-{}.tmp", Uuid::new_v4()));
    let result = write_temporary(&temporary, content, permissions).and_then(|()| fs::rename(&temporary, path));
    if result.is_err() {
        let _ = fs::remove_file(&temporary);
    }
    result?;
    sync_directory(directory);
    Ok(())
}

fn write_temporary(path: &Path, content: &[u8], permissions: impl FnOnce(&File) -> io::Result<()>) -> io::Result<()> {
    let mut options = OpenOptions::new();
    options.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    let mut file = options.open(path)?;
    file.write_all(content)?;
    permissions(&file)?;
    file.sync_all()
}

#[cfg(unix)]
fn default_permissions(file: &File) -> io::Result<()> {
    use std::os::unix::fs::PermissionsExt;
    file.set_permissions(fs::Permissions::from_mode(0o644))
}

#[cfg(not(unix))]
fn default_permissions(_file: &File) -> io::Result<()> {
    Ok(())
}

/// Persist the rename. Windows cannot open directories this way, and the rename is already durable there.
fn sync_directory(directory: &Path) {
    #[cfg(unix)]
    if let Ok(handle) = File::open(directory) {
        let _ = handle.sync_all();
    }
    #[cfg(not(unix))]
    let _ = directory;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_content_and_leaves_no_temporary_files() {
        let directory = tempfile::tempdir().unwrap();
        let target = directory.path().join("notes.txt");
        fs::write(&target, "old").unwrap();
        write(&target, b"new").unwrap();
        assert_eq!(fs::read_to_string(&target).unwrap(), "new");
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 1);
    }

    #[test]
    fn failed_write_keeps_the_original() {
        let directory = tempfile::tempdir().unwrap();
        let target = directory.path().join("occupied");
        // A non-empty directory cannot be replaced by a file rename.
        fs::create_dir(&target).unwrap();
        fs::write(target.join("keep"), "original").unwrap();
        assert!(write(&target, b"new").is_err());
        assert_eq!(fs::read_to_string(target.join("keep")).unwrap(), "original");
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 1);
    }

    #[cfg(unix)]
    #[test]
    fn creates_owner_only_files() {
        use std::os::unix::fs::PermissionsExt;
        let directory = tempfile::tempdir().unwrap();
        let target = directory.path().join("private.json");
        write(&target, b"{}").unwrap();
        assert_eq!(fs::metadata(&target).unwrap().permissions().mode() & 0o777, 0o600);
    }

    #[cfg(unix)]
    fn mode(path: &Path) -> u32 {
        use std::os::unix::fs::PermissionsExt;
        fs::metadata(path).map_or(0, |metadata| metadata.permissions().mode() & 0o777)
    }

    #[cfg(unix)]
    #[test]
    fn user_files_keep_their_permissions() {
        use std::os::unix::fs::PermissionsExt;
        let directory = tempfile::tempdir().unwrap();
        let target = directory.path().join("export.md");
        fs::write(&target, "old").unwrap();
        fs::set_permissions(&target, fs::Permissions::from_mode(0o664)).unwrap();
        write_user_file(&target, b"new").unwrap();
        assert_eq!(fs::read_to_string(&target).unwrap(), "new");
        assert_eq!(mode(&target), 0o664);
    }

    #[cfg(unix)]
    #[test]
    fn user_files_write_through_symlinks() {
        let directory = tempfile::tempdir().unwrap();
        let real = directory.path().join("real.md");
        let link = directory.path().join("link.md");
        fs::write(&real, "old").unwrap();
        std::os::unix::fs::symlink(&real, &link).unwrap();
        write_user_file(&link, b"new").unwrap();
        assert!(fs::symlink_metadata(&link).unwrap().file_type().is_symlink(), "the link stays a link");
        assert_eq!(fs::read_to_string(&real).unwrap(), "new");
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 2);
    }

    #[cfg(unix)]
    #[test]
    fn new_user_files_are_readable_by_others() {
        let directory = tempfile::tempdir().unwrap();
        let target = directory.path().join("new.txt");
        write_user_file(&target, b"x").unwrap();
        assert_eq!(mode(&target), 0o644);
    }
}
