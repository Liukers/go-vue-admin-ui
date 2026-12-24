import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assertDownloadBlob,
  DownloadResponseError,
  saveBlobAs
} from "@/utils/download";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("备份下载响应", () => {
  it("SQL Blob 原样返回", async () => {
    const blob = new Blob(["-- backup"], { type: "application/sql" });
    await expect(assertDownloadBlob(blob)).resolves.toBe(blob);
  });

  it("JSON Blob 解析后端业务错误", async () => {
    const blob = new Blob(
      [JSON.stringify({ code: 4004, message: "备份文件不存在" })],
      {
        type: "application/json; charset=utf-8"
      }
    );
    await expect(assertDownloadBlob(blob)).rejects.toThrow("备份文件不存在");
    await expect(assertDownloadBlob(blob)).rejects.toBeInstanceOf(
      DownloadResponseError
    );
  });

  it("无效 JSON Blob 返回格式错误", async () => {
    const blob = new Blob(["not-json"], { type: "application/json" });
    await expect(assertDownloadBlob(blob)).rejects.toThrow(
      "下载失败，响应格式错误"
    );
  });
});

describe("保存下载文件", () => {
  it("创建下载链接并释放对象 URL", () => {
    const createObjectURL = vi.fn(() => "blob:mock-url");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL
    });
    let filename = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      filename = this.download;
    });

    saveBlobAs(new Blob(["xlsx"]), "operation.xlsx");

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
    expect(filename).toBe("operation.xlsx");
    expect(document.querySelector("a")).toBeNull();
  });
});
