//! Coalesce bursts of changes, such as a window drag, into one write.

use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

/// Runs the most recently scheduled write once no newer one arrives within the delay.
///
/// The write runs on the blocking thread pool, so file and database work never holds up the main thread
/// or the async workers. A write must read the latest state itself: earlier, superseded writes never run.
#[derive(Debug, Default)]
pub struct Debouncer {
    generation: Arc<AtomicU64>,
}

impl Debouncer {
    pub fn schedule(&self, delay: Duration, write: impl FnOnce() + Send + 'static) {
        let generation = Arc::clone(&self.generation);
        let scheduled = generation.fetch_add(1, Ordering::SeqCst) + 1;
        tauri::async_runtime::spawn(async move {
            tokio::time::sleep(delay).await;
            if generation.load(Ordering::SeqCst) == scheduled {
                let _ = tauri::async_runtime::spawn_blocking(write).await;
            }
        });
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Mutex;

    use super::*;

    #[tokio::test]
    async fn only_the_last_write_of_a_burst_runs() {
        let debouncer = Debouncer::default();
        let writes = Arc::new(Mutex::new(Vec::new()));
        for value in 0..5 {
            let writes = Arc::clone(&writes);
            debouncer.schedule(Duration::from_millis(30), move || writes.lock().unwrap().push(value));
        }
        tokio::time::sleep(Duration::from_millis(200)).await;
        assert_eq!(*writes.lock().unwrap(), vec![4]);
    }

    #[tokio::test]
    async fn writes_apart_from_each_other_all_run() {
        let debouncer = Debouncer::default();
        let writes = Arc::new(Mutex::new(Vec::new()));
        for value in 0..2 {
            let writes = Arc::clone(&writes);
            debouncer.schedule(Duration::from_millis(10), move || writes.lock().unwrap().push(value));
            tokio::time::sleep(Duration::from_millis(100)).await;
        }
        assert_eq!(*writes.lock().unwrap(), vec![0, 1]);
    }
}
