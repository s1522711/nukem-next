// Shared between the admin upload form (instant feedback) and the server action (enforcement).
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

export function validateImageFile(file: { size: number; type: string }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Image must be JPEG, PNG, WebP, GIF or AVIF'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be 4 MB or smaller'
  }
  return null
}
