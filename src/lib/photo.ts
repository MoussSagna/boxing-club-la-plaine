/** Plus grand côté d'une photo du site, en pixels. */
const MAX_SIDE = 1600

/**
 * Réduit une photo et la convertit en JPEG avant l'envoi : une photo de téléphone dépasse souvent la
 * limite du serveur. Ses informations cachées (lieu, date, appareil) disparaissent au passage.
 */
export async function toJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('Cette photo ne peut pas être lue. Choisissez une image JPEG, PNG ou WebP.')
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')!
  // Le JPEG n'a pas de transparence : sans fond, elle deviendrait noire.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Cette photo ne peut pas être préparée. Réessayez.'))),
      'image/jpeg',
      0.82,
    )
  })
}
