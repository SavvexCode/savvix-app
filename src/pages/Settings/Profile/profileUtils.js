

// src/pages/Profile/profileUtils.js
export function calculateAge(dobString) {
  if (!dobString) return "";
  const dob = new Date(dobString);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

/**
 * compressImage(file, maxWidth = 1200, quality = 0.8)
 * returns a Blob suitable for upload
 */
export async function compressImage(file, maxWidth = 1200, quality = 0.8) {
  if (!file) return null;
  // If it's already small, just return original
  if (file.size < 300 * 1024) return file;

  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = URL.createObjectURL(file);
  });

  const scale = Math.min(1, maxWidth / img.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);

  const ctx = canvas.getContext("2d");
  // draw
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // get blob
  const blob = await new Promise((res) =>
    canvas.toBlob((b) => res(b), "image/jpeg", quality)
  );

  // If still too large, try lowering quality
  if (blob.size > 700 * 1024) {
    const blobLower = await new Promise((res) =>
      canvas.toBlob((b) => res(b), "image/jpeg", 0.7)
    );
    return blobLower || blob;
  }

  return blob || file;
}