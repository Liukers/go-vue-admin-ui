import { ElMessageBox } from "element-plus";
import type { OperationLogInfo } from "@/api/system";

export const backupTriggerText = (triggerType: number) => {
  if (triggerType === 1) return "手动";
  if (triggerType === 2) return "定时";
  if (triggerType === 3) return "恢复前安全备份";
  return "未知";
};

export const backupOperationText = (log: OperationLogInfo) => {
  if (log.method === "POST" && log.path === "/api/v1/system/backups") {
    return "手动备份";
  }
  if (log.method === "POST" && log.path.endsWith("/restore")) {
    return "恢复备份";
  }
  if (log.method === "DELETE") return "删除备份";
  if (log.method === "GET" && log.path.endsWith("/download")) {
    return "下载备份";
  }
  return `${log.method} ${log.path}`;
};

export const confirmManualBackup = async () => {
  try {
    await ElMessageBox.confirm(
      "将导出当前数据库的全部结构和数据，备份文件保存在服务端 ./backups 目录。确定立即备份吗？",
      "立即备份",
      {
        confirmButtonText: "立即备份",
        cancelButtonText: "取消",
        type: "warning"
      }
    );
    return true;
  } catch {
    return false;
  }
};
