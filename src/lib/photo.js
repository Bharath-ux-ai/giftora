const MAX_SIDE = 1200

/** Shrinks a chosen photo in the browser, so a 10 MB phone picture does not slow the shop down. */
export async function preparePhoto(file, maxSide = MAX_SIDE) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error(`${file.name} is not a JPG, PNG or WebP photo`)
  if (file.size > 25 * 1024 * 1024) throw new Error(`${file.name} is larger than 25 MB`)
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(`${file.name} could not be opened as a photo`)
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) })
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.78))
  if (!blob) throw new Error(`${file.name} could not be prepared`)
  return blob
}
