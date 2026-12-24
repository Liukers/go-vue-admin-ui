export class DownloadResponseError extends Error {}

export const saveBlobAs = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// 文件下载接口的业务错误也是 HTTP 200，axios 会将其包装成 JSON Blob。
export const assertDownloadBlob = async (blob: Blob): Promise<Blob> => {
  if (!blob.type.toLowerCase().includes("application/json")) {
    return blob;
  }

  let result: { message?: string };
  try {
    result = JSON.parse(await blob.text());
  } catch {
    throw new DownloadResponseError("下载失败，响应格式错误");
  }
  throw new DownloadResponseError(result.message || "下载失败");
};
