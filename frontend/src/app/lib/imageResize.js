export async function resizeAvatarImage(file, maxSize = 128, quality = 0.82) {
  if (!file || !file.type?.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode image."));
    image.src = dataUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = maxSize;
  canvas.height = maxSize;
  const ctx = canvas.getContext("2d");

  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;

  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);

  let output = canvas.toDataURL("image/webp", quality);
  if (!output.startsWith("data:image/webp")) {
    output = canvas.toDataURL("image/jpeg", quality);
  }
  return output;
}

export const resizeAvatarFile = resizeAvatarImage;
