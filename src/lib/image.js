/** Uploaded photos are full addresses. The bundled ones are a path without width or extension. */
export const isDirectUrl = (name) => /^(https?:|data:|blob:|\/)/.test(name)
export const imageUrl = (name, width = 960) => (isDirectUrl(name) ? name : `/images/${name}-${width}.webp`)
