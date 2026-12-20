/**
 * Shared profile-photo validation.
 *
 * The browser compresses profile photos to a JPEG data URL capped at
 * 90 KB of text. The server accepts a little headroom, verifies the image
 * signature instead of trusting the declared MIME type, and rejects every
 * other URL scheme. Google profile pictures are the one HTTPS exception,
 * and only when the caller explicitly allows them.
 */
export const MAX_PROFILE_PHOTO_CHARS = 100 * 1024;

function hasImageSignature(type, bytes) {
  if (type === "jpeg") {
    return bytes.length >= 4 &&
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
      bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  }
  if (type === "png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return bytes.length >= signature.length &&
      signature.every((byte, index) => bytes[index] === byte);
  }
  if (type === "webp") {
    return bytes.length >= 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP";
  }
  return false;
}

/**
 * Returns "" for no photo, the cleaned photo for a valid value, or null
 * when the supplied value must be rejected.
 */
export function cleanPhotoUrl(value, { allowGoogleHttps = false } = {}) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") return null;

  const photo = value.trim();
  if (!photo) return "";
  if (photo.length > MAX_PROFILE_PHOTO_CHARS) return null;

  const dataUrl = photo.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (dataUrl) {
    const payload = dataUrl[2];
    if (payload.length % 4 !== 0) return null;
    let bytes;
    try {
      bytes = Buffer.from(payload, "base64");
    } catch {
      return null;
    }
    // Buffer.from is permissive; re-encoding catches non-canonical padding
    // and stray characters that the regular expression alone would miss.
    if (!bytes.length || bytes.toString("base64") !== payload) return null;
    return hasImageSignature(dataUrl[1], bytes) ? photo : null;
  }

  if (allowGoogleHttps && photo.length <= 500) {
    try {
      const url = new URL(photo);
      const host = url.hostname.toLowerCase();
      if (url.protocol === "https:" && !url.username && !url.password &&
          (host === "googleusercontent.com" || host.endsWith(".googleusercontent.com"))) {
        return url.href;
      }
    } catch {
      return null;
    }
  }

  return null;
}
