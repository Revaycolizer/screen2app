// Android: add a file to the public Downloads folder through MediaStore (Android 10 and later). An app needs no storage
// permission to add its own file there, and the file shows in Files and in the Downloads list at once. Writing to
// /storage/emulated/0/Download by path does not work on a phone: Android can accept it and keep nothing.
import { activity } from "one/android-runtime";
import { ContentValues } from "one/android/android.content";
import { FileUtils } from "one/android/android.os";
import { MediaStore_Downloads } from "one/android/android.provider";
import { FileInputStream } from "one/android/java.io";

/** copy the file at `path` into Downloads as `name`; returns the size Android reports for the stored file */
export function saveToDownloads(path: string, name: string, mime: string): number {
  const resolver = activity().getContentResolver();
  const v = new ContentValues();
  v.put("_display_name", name);
  v.put("mime_type", mime);
  v.put("relative_path", "Download/");
  v.put("is_pending", 1); // hidden from other apps until it is complete
  const uri = resolver.insert(MediaStore_Downloads.EXTERNAL_CONTENT_URI, v);
  if (!uri) throw new Error("Android would not create the file in Downloads");
  const from = new FileInputStream(path);
  const to = resolver.openOutputStream(uri);
  if (!to) throw new Error("Android would not open the new file for writing");
  try { FileUtils.copy(from, to); } finally { from.close(); to.close(); }
  const done = new ContentValues();
  done.put("is_pending", 0);
  const none = null as unknown as string; // One types the nullable `where` and `args` as non-null; the call takes null
  resolver.update(uri, done, none, none as unknown as string[]);
  const fd = resolver.openFileDescriptor(uri, "r");
  if (!fd) throw new Error("Android lost the file it just saved");
  const size = fd.getStatSize();
  fd.close();
  return size;
}
