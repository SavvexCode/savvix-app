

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
  if (!file) throw new Error("Choose an image first.");
  if (!file.type?.startsWith("image/")) throw new Error("That file is not an image.");
  if (file.size < 300 * 1024 && file.type === "image/jpeg") return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("This image could not be opened."));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / img.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image processing is not available in this browser.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const toBlob = (compressionQuality) => new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The image could not be compressed."));
      }, "image/jpeg", compressionQuality);
    });

    let blob = await toBlob(quality);
    if (blob.size > 700 * 1024) blob = await toBlob(0.68);
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
