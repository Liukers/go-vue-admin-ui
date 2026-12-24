<template>
  <div class="main">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="font-medium">备份恢复</span>
          <div class="header-buttons">
            <el-button
              v-perms="'system:backup:add'"
              type="primary"
              :icon="useRenderIcon(Plus)"
              :loading="backingUp"
              @click="handleBackup"
            >
              立即备份
            </el-button>
            <el-button
              :icon="useRenderIcon(Document)"
              @click="openOperationDrawer"
            >
              操作记录
            </el-button>
          </div>
        </div>
      </template>

      <div class="notice">
        备份文件存于服务端 ./backups 目录；恢复前会自动生成当前库安全备份。
      </div>

      <el-table v-loading="loading" :data="dataList" border stripe>
        <el-table-column
          v-for="col in columns"
          :key="col.prop"
          :prop="col.prop"
          :label="col.label"
          :width="col.width"
          :min-width="col.minWidth"
          :fixed="col.fixed"
        >
          <template #default="{ row }">
            <template v-if="col.slot === 'triggerType'">
              <!-- 备份来源：1手动 2定时 3恢复前安全备份 -->
              {{ backupTriggerText(row.triggerType) }}
            </template>
            <template v-else-if="col.slot === 'status'">
              <el-tag :type="row.status === 1 ? 'success' : 'danger'">
                {{ row.status === 1 ? "成功" : "失败" }}
              </el-tag>
            </template>
            <template v-else-if="col.slot === 'message'">
              <el-tooltip :content="row.message" :disabled="!row.message">
                <span class="ellipsis-text">{{ row.message || "-" }}</span>
              </el-tooltip>
            </template>
            <template v-else-if="col.slot === 'operation'">
              <el-button
                v-perms="'system:backup:view'"
                link
                type="primary"
                :icon="useRenderIcon(Download)"
                :loading="downloadingId === row.id"
                @click="handleDownload(row)"
              >
                下载
              </el-button>
              <el-button
                v-perms="'system:backup:restore'"
                link
                type="warning"
                :icon="useRenderIcon(RefreshLeft)"
                :disabled="row.status !== 1"
                :loading="restoringId === row.id"
                @click="handleRestore(row)"
              >
                恢复
              </el-button>
              <el-button
                v-perms="'system:backup:delete'"
                link
                type="danger"
                :icon="useRenderIcon(Delete)"
                @click="handleDelete(row)"
              >
                删除
              </el-button>
            </template>
            <template v-else-if="col.slot === 'fileSize'">
              {{ formatSize(row.fileSize) }}
            </template>
            <template v-else>
              {{ row[col.prop] || "-" }}
            </template>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无数据" />
        </template>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>

      <el-drawer
        v-model="operationDrawerVisible"
        title="备份与恢复操作记录"
        size="70%"
        destroy-on-close
      >
        <div class="operation-toolbar">
          <span class="operation-tip"
            >记录来自系统操作日志，需开启操作日志记录。</span
          >
          <el-button
            :icon="useRenderIcon(Refresh)"
            :loading="operationLoading"
            @click="fetchOperations"
          >
            刷新
          </el-button>
        </div>
        <el-table
          v-loading="operationLoading"
          :data="operationList"
          border
          stripe
        >
          <el-table-column label="操作" min-width="110">
            <template #default="{ row }">{{
              backupOperationText(row)
            }}</template>
          </el-table-column>
          <el-table-column prop="username" label="用户" width="100" />
          <el-table-column label="状态" width="80">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'danger'">
                {{ row.status === 1 ? "成功" : "失败" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="耗时" width="90">
            <template #default="{ row }">{{ row.operationTime }} ms</template>
          </el-table-column>
          <el-table-column prop="createdAt" label="操作时间" min-width="165" />
          <el-table-column label="失败原因" min-width="180">
            <template #default="{ row }">
              <el-tooltip
                :content="row.errorMessage"
                :disabled="!row.errorMessage"
              >
                <span class="ellipsis-text">{{ row.errorMessage || "-" }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="暂无操作记录" />
          </template>
        </el-table>
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="operationPage"
            v-model:page-size="operationPageSize"
            :page-sizes="[20, 50, 100]"
            :total="operationTotal"
            layout="total, sizes, prev, pager, next"
            @size-change="handleOperationSizeChange"
            @current-change="fetchOperations"
          />
        </div>
      </el-drawer>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { message } from "@/utils/message";
import { assertDownloadBlob, DownloadResponseError } from "@/utils/download";
import {
  backupOperationText,
  backupTriggerText,
  confirmManualBackup
} from "./utils";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useCrudPage } from "@/hooks/useCrudPage";
import {
  getBackupList,
  getBackupOperationList,
  createBackup,
  downloadBackup,
  deleteBackup,
  restoreBackup,
  type BackupInfo,
  type OperationLogInfo
} from "@/api/system";
import { ElMessageBox } from "element-plus";
import Plus from "~icons/ep/plus";
import Download from "~icons/ep/download";
import RefreshLeft from "~icons/ep/refresh-left";
import Refresh from "~icons/ep/refresh";
import Delete from "~icons/ep/delete";
import Document from "~icons/ep/document";

defineOptions({ name: "SystemBackup" });

const {
  loading,
  dataList,
  total,
  currentPage,
  pageSize,
  fetchData,
  handleSizeChange,
  handleCurrentChange
} = useCrudPage<BackupInfo>({
  fetchApi: getBackupList,
  showFetchError: true
});

const columns = [
  { label: "文件名", prop: "fileName", minWidth: 220 },
  { label: "大小", prop: "fileSize", width: 110, slot: "fileSize" },
  { label: "来源", prop: "triggerType", width: 90, slot: "triggerType" },
  { label: "状态", prop: "status", width: 90, slot: "status" },
  { label: "创建时间", prop: "createdAt", minWidth: 165 },
  { label: "失败/备注消息", prop: "message", minWidth: 180, slot: "message" },
  { label: "操作", fixed: "right", width: 220, slot: "operation" }
];

// 兼容后端返回字节数或已格式化的字符串
const formatSize = (size: number | string) => {
  if (typeof size === "string") return size || "-";
  if (!size) return "0 KB";
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(2)} MB`;
  return `${(size / 1024).toFixed(1)} KB`;
};

// 同步备份：loading 期间防重复点击，完成后刷新列表
const backingUp = ref(false);
const handleBackup = async () => {
  if (backingUp.value || !(await confirmManualBackup())) return;
  backingUp.value = true;
  try {
    const res = await createBackup();
    if (res.code === 200) {
      message("备份成功", { type: "success" });
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    backingUp.value = false;
  }
};

// 下载：blob 响应由 http 实例自动携带 Authorization，再转为浏览器附件下载
const downloadingId = ref<number | null>(null);
const handleDownload = async (row: BackupInfo) => {
  downloadingId.value = row.id;
  try {
    const blob = await assertDownloadBlob(await downloadBackup(row.id));
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = row.fileName || `backup-${row.id}.sql`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    if (error instanceof DownloadResponseError) {
      message(error.message, { type: "error" });
    }
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    downloadingId.value = null;
  }
};

// 强确认恢复：仅成功状态的备份可恢复，同步等待结果
const restoringId = ref<number | null>(null);
const handleRestore = (row: BackupInfo) => {
  if (row.status !== 1) return;
  ElMessageBox.confirm(
    "恢复将覆盖当前数据库全部数据！系统将先自动备份当前库。确定继续？",
    "危险操作",
    {
      confirmButtonText: "确定恢复",
      cancelButtonText: "取消",
      type: "error",
      confirmButtonClass: "el-button--danger"
    }
  ).then(async () => {
    restoringId.value = row.id;
    try {
      const res = await restoreBackup(row.id);
      if (res.code === 200) {
        message("恢复成功", { type: "success" });
        fetchData();
      } else {
        message(res.message, { type: "error" });
      }
    } catch {
      // 网络/HTTP 层错误已由响应拦截器统一提示
    } finally {
      restoringId.value = null;
    }
  });
};

const handleDelete = (row: BackupInfo) => {
  ElMessageBox.confirm(`确定删除备份 "${row.fileName}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await deleteBackup(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const operationDrawerVisible = ref(false);
const operationLoading = ref(false);
const operationList = ref<OperationLogInfo[]>([]);
const operationPage = ref(1);
const operationPageSize = ref(20);
const operationTotal = ref(0);

const fetchOperations = async () => {
  operationLoading.value = true;
  try {
    const res = await getBackupOperationList({
      page: operationPage.value,
      pageSize: operationPageSize.value
    });
    if (res.code === 200) {
      operationList.value = res.data.list ?? [];
      operationTotal.value = res.data.total;
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    operationLoading.value = false;
  }
};

const openOperationDrawer = () => {
  operationDrawerVisible.value = true;
  operationPage.value = 1;
  fetchOperations();
};

const handleOperationSizeChange = () => {
  operationPage.value = 1;
  fetchOperations();
};
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-buttons,
.operation-toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
}

.operation-toolbar {
  justify-content: space-between;
  margin-bottom: 12px;
}

.operation-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 与系统设置页 notice 块同款样式 */
.notice {
  padding: 12px 16px;
  margin-bottom: 16px;
  font-size: 12px;
  line-height: 1.8;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border-radius: 6px;
}

.ellipsis-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
