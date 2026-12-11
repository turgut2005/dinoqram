const MAX_FILE_MB = 1024; // 1 GB
const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024 * 1024) {
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function validateFileSize(file) {
  if (!file) return { ok: false, error: "Fayl seçilməyib." };
  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      error: `Fayl həcmi (${formatFileSize(file.size)}) 1 GB limitini keçir.`
    };
  }
  return { ok: true };
}
