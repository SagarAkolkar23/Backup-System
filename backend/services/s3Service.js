import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  ListPartsCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3Client from "../config/s3.js";

function getBucket() {
  const bucket = process.env.AWS_S3_BUCKET;
  if (!bucket) {
    throw new Error("AWS_S3_BUCKET is not configured");
  }
  return bucket;
}

export const createMultipartUpload = async ({
  key,
  mimeType,
  itemId,
  ownerId,
}) => {
  const command = new CreateMultipartUploadCommand({
    Bucket: getBucket(),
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
    Bucket: getBucket(),
    Key: key,
    UploadId: uploadId,
  });

  return s3Client.send(command);
};

export const getSignedPartUrl = async ({ key, uploadId, partNumber }) => {
  const command = new UploadPartCommand({
    Bucket: getBucket(),
    Key: key,
    UploadId: uploadId,
    PartNumber: partNumber,
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: 900,
  });
};

export const listAllUploadedParts = async ({ key, uploadId }) => {
  const bucket = getBucket();
  const parts = [];
  let partNumberMarker;

  do {
    const result = await s3Client.send(
      new ListPartsCommand({
        Bucket: bucket,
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
  return s3Client.send(
    new CompleteMultipartUploadCommand({
      Bucket: getBucket(),
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: parts,
      },
    }),
  );
};

export const getObjectMetadata = async (key) => {
  return s3Client.send(
    new HeadObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
  );
};

export const getSignedDownloadUrl = async ({ key, fileName, mimeType }) => {
  const command = new GetObjectCommand({
    Bucket: getBucket(),
    Key: key,
    ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    ResponseContentType: mimeType || "application/octet-stream",
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: 300, // 5 minutes
  });
};

export const listS3ObjectsByPrefix = async (prefix) => {
  const bucket = getBucket();
  const objects = [];
  let continuationToken;

  do {
    const result = await s3Client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    );

    objects.push(...(result.Contents || []));
    continuationToken = result.IsTruncated
      ? result.NextContinuationToken
      : undefined;
  } while (continuationToken !== undefined);

  return objects;
};
