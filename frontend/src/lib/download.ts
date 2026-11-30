/**
 * Hands a file the API produced to the browser to save, under `name`, with a temporary object URL and an `<a download>`.
 * The content is never read or changed here.
 */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  // The click has started the download; the object URL is no longer needed once this task ends.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
