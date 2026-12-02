//! One zip for a support request: the diagnostics report and the app's log files.

use std::io::{self, Cursor, Write};
use std::path::Path;

use zip::write::SimpleFileOptions;

/// The zip, built in memory: `diagnostics.json`, then every file in `logs` under `logs/`, in name order. Logs are
/// rotated at 1 MB with five kept (`application/mod.rs`), so this stays a few megabytes. A missing folder is an empty
/// one; a log file that can't be read is left out.
pub fn archive(report: &str, logs: &Path) -> io::Result<Vec<u8>> {
    let mut zip = zip::ZipWriter::new(Cursor::new(Vec::new()));
    let options = SimpleFileOptions::default();
    zip.start_file("diagnostics.json", options).map_err(io::Error::other)?;
    zip.write_all(report.as_bytes())?;
    let mut files: Vec<_> = match std::fs::read_dir(logs) {
        Ok(entries) => entries.filter_map(Result::ok).map(|entry| entry.path()).filter(|path| path.is_file()).collect(),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(error) => return Err(error),
    };
    files.sort();
    for path in files {
        let (Some(name), Ok(bytes)) = (path.file_name(), std::fs::read(&path)) else { continue };
        zip.start_file(format!("logs/{}", name.to_string_lossy()), options).map_err(io::Error::other)?;
        zip.write_all(&bytes)?;
    }
    Ok(zip.finish().map_err(io::Error::other)?.into_inner())
}

/// `My App` → `my-app-logs-2026-12-02.zip`.
pub fn file_name(product: &str, date: &str) -> String {
    let slug = product
        .split(|character: char| !character.is_ascii_alphanumeric())
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-")
        .to_ascii_lowercase();
    format!("{}-logs-{date}.zip", if slug.is_empty() { "app" } else { &slug })
}

#[cfg(test)]
mod tests {
    use std::fs;
    use std::io::Read;

    use super::*;

    fn entries(bytes: Vec<u8>) -> Vec<(String, String)> {
        let mut zip = zip::ZipArchive::new(Cursor::new(bytes)).unwrap();
        (0..zip.len())
            .map(|index| {
                let mut file = zip.by_index(index).unwrap();
                let mut text = String::new();
                file.read_to_string(&mut text).unwrap();
                (file.name().unwrap().into_owned(), text)
            })
            .collect()
    }

    #[test]
    fn holds_the_report_and_every_log_file_in_order() {
        let directory = tempfile::tempdir().unwrap();
        fs::write(directory.path().join("app.log"), "newest").unwrap();
        fs::write(directory.path().join("app.2026-12-01.log"), "older").unwrap();
        fs::create_dir(directory.path().join("nested")).unwrap();
        let files = entries(archive("{\"ok\":true}", directory.path()).unwrap());
        assert_eq!(
            files,
            [
                ("diagnostics.json".to_owned(), "{\"ok\":true}".to_owned()),
                ("logs/app.2026-12-01.log".to_owned(), "older".to_owned()),
                ("logs/app.log".to_owned(), "newest".to_owned()),
            ]
        );
    }

    #[test]
    fn a_missing_logs_folder_gives_just_the_report() {
        let directory = tempfile::tempdir().unwrap();
        let files = entries(archive("{}", &directory.path().join("logs")).unwrap());
        assert_eq!(files, [("diagnostics.json".to_owned(), "{}".to_owned())]);
    }

    #[test]
    fn names_the_file_after_the_product() {
        assert_eq!(file_name("My App", "2026-12-02"), "my-app-logs-2026-12-02.zip");
        assert_eq!(file_name("Ünïcode!", "2026-12-02"), "n-code-logs-2026-12-02.zip");
        assert_eq!(file_name("!!!", "2026-12-02"), "app-logs-2026-12-02.zip");
    }
}
