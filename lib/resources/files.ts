/**
 * Files a member may share. The storage bucket allows the same types and size,
 * so a change here needs one there too.
 */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024

const CONTENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  mp4: "video/mp4",
  musicxml: "application/vnd.recordare.musicxml+xml",
  mxl: "application/vnd.recordare.musicxml",
  txt: "text/plain",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}

/** For a file input's `accept`. */
export const UPLOAD_ACCEPT = Object.keys(CONTENT_TYPES)
  .map((extension) => `.${extension}`)
  .join(",")

export const extensionOf = (name: string) => name.split(".").pop()!.toLowerCase()

/** The type we store a file as, from its name. Undefined when it isn't allowed. */
export const contentTypeOf = (name: string): string | undefined =>
  Object.hasOwn(CONTENT_TYPES, extensionOf(name)) ? CONTENT_TYPES[extensionOf(name)] : undefined

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"

/** True for a path we handed out for this chapter: "<chapter id>/<uuid>.<extension>". */
export const isUploadPath = (path: string, chapterId: string) =>
  new RegExp(`^${UUID}/${UUID}\\.[a-z0-9]+$`).test(path) &&
  path.startsWith(`${chapterId}/`) &&
  contentTypeOf(path) !== undefined

/**
 * True for a file of this chapter, including older "<uuid>-name.ext" paths.
 * Storage resolves "..", so any other path could reach someone else's file.
 */
export const isChapterFile = (path: string, chapterId: string) =>
  path.startsWith(`${chapterId}/`) && /^[\w-][\w.-]*$/.test(path.slice(chapterId.length + 1))

/** What a download is saved as: the resource's title in plain characters. */
export function downloadName(title: string, path: string) {
  const plain = title
    .normalize("NFKD")
    .replace(/[^\w .-]/g, "")
    .trim()
  return `${plain || "resource"}.${extensionOf(path)}`
}
