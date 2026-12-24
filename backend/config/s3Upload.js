import { DEFAULT_PART_SIZE, MAX_PARTS, MIB } from "../constants/s3Configs.js"

export const getUploadConfig = (fileSize) => {
  const partSize =
    Math.ceil(Math.max(DEFAULT_PART_SIZE, fileSize / MAX_PARTS) / MIB) * MIB;

  const totalParts = Math.ceil(fileSize / partSize);

  if (totalParts > MAX_PARTS) {
    throw new Error("File exceeds maximum multipart upload size");
  }

  return {
    partSize,
    totalParts,
  };
};

