import {
  AbortMultipartUploadCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3Client from "../config/s3";

const BUCKET = process.env.AWS_S3_BUCKET;

export const createMultipartUpload = async ({
  key,
  mimeType,
  itemId,
  ownerId,
}) => {
  const command = new CreateMultipartUploadCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: mimeType || "application/octet-stream",
    Metadata: {
      "item-id": itemId,
      "owner-id": ownerId,
    },
  });

  const result = await s3Client.send(command);

  return result.UploadId;
};

export const abortMultipartUpload = async ({ key, uploadId }) => {
  const command = new AbortMultipartUploadCommand({
    Bucket: BUCKET,
    Key: key,
    UploadId: uploadId,
  });

  return s3Client.send(command);
};

export const getSignedPartUrl = async ({ key, uploadId, partNumber }) => {
  const command = new UploadPartCommand({
    Bucket: BUCKET,
    Key: key,
    UploadId: uploadId,
    PartNumber: partNumber,
  });

  return getSignedUrl(s3, command, {
    expiresIn: 900,
  });
};

import {
  ListPartsCommand,
  CompleteMultipartUploadCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

export const listAllUploadedParts = async ({ key, uploadId }) => {
  const parts = [];
  let partNumberMarker;

  do {
    const result = await s3.send(
      new ListPartsCommand({
        Bucket: BUCKET,
        Key: key,
        UploadId: uploadId,
        PartNumberMarker: partNumberMarker,
      }),
    );

    parts.push(...(result.Parts || []));

    partNumberMarker = result.IsTruncated
      ? result.NextPartNumberMarker
      : undefined;
  } while (partNumberMarker !== undefined);

  return parts;
};

export const completeMultipartUpload = async ({ key, uploadId, parts }) => {
  return s3.send(
    new CompleteMultipartUploadCommand({
      Bucket: BUCKET,
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: parts,
      },
    }),
  );
};

export const getObjectMetadata = async (key) => {
  return s3.send(
    new HeadObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
};

export const getSignedDownloadUrl = async ({ key, fileName, mimeType }) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    ResponseContentType: mimeType || "application/octet-stream",
  });

  return getSignedUrl(s3, command, {
    expiresIn: 300, // 5 minutes
  });
};