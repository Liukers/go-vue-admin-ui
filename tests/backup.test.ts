import { beforeEach, describe, expect, it, vi } from "vitest";
import { ElMessageBox } from "element-plus";
import {
  backupOperationText,
  backupTriggerText,
  confirmManualBackup
} from "@/views/system/backup/utils";
import type { OperationLogInfo } from "@/api/system";

vi.mock("element-plus", () => ({
  ElMessageBox: {
    confirm: vi.fn()
  }
}));

describe("立即备份确认", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("确认后允许执行备份", async () => {
    vi.mocked(ElMessageBox.confirm).mockResolvedValue("confirm" as any);

    await expect(confirmManualBackup()).resolves.toBe(true);
    expect(ElMessageBox.confirm).toHaveBeenCalledWith(
      expect.stringContaining("确定立即备份"),
      "立即备份",
      expect.objectContaining({
        confirmButtonText: "立即备份",
        cancelButtonText: "取消"
      })
    );
  });

  it("取消或关闭后不执行备份", async () => {
    vi.mocked(ElMessageBox.confirm).mockRejectedValue("cancel");
    await expect(confirmManualBackup()).resolves.toBe(false);
  });
});

describe("备份来源与操作记录展示", () => {
  const makeLog = (method: string, path: string) =>
    ({ method, path }) as OperationLogInfo;

  it("区分手动、定时和恢复前安全备份", () => {
    expect(backupTriggerText(1)).toBe("手动");
    expect(backupTriggerText(2)).toBe("定时");
    expect(backupTriggerText(3)).toBe("恢复前安全备份");
    expect(backupTriggerText(0)).toBe("未知");
  });

  it("识别创建、恢复、下载和删除操作", () => {
    expect(backupOperationText(makeLog("POST", "/api/v1/system/backups"))).toBe(
      "手动备份"
    );
    expect(
      backupOperationText(makeLog("POST", "/api/v1/system/backups/8/restore"))
    ).toBe("恢复备份");
    expect(
      backupOperationText(makeLog("GET", "/api/v1/system/backups/8/download"))
    ).toBe("下载备份");
    expect(
      backupOperationText(makeLog("DELETE", "/api/v1/system/backups/8"))
    ).toBe("删除备份");
  });

  it("未知操作保留方法和路径", () => {
    expect(
      backupOperationText(makeLog("PUT", "/api/v1/system/backups/8"))
    ).toBe("PUT /api/v1/system/backups/8");
  });
});
