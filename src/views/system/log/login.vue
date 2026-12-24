<template>
  <div class="main">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="font-medium">登录日志</span>
          <div class="search-area">
            <el-form :inline="true" :model="searchForm" class="search-form">
              <el-form-item label="用户名">
                <el-input
                  v-model="searchForm.username"
                  placeholder="请输入用户名"
                  clearable
                  style="width: 140px"
                />
              </el-form-item>
              <el-form-item label="状态">
                <el-select
                  v-model="searchForm.status"
                  placeholder="请选择状态"
                  clearable
                  style="width: 110px"
                >
                  <el-option
                    v-for="d in sys_log_status"
                    :key="d.value"
                    :label="d.label"
                    :value="Number(d.value)"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="开始时间">
                <el-date-picker
                  v-model="searchForm.startTime"
                  type="date"
                  placeholder="选择开始时间"
                  value-format="YYYY-MM-DD"
                  style="width: 135px"
                />
              </el-form-item>
              <el-form-item label="结束时间">
                <el-date-picker
                  v-model="searchForm.endTime"
                  type="date"
                  placeholder="选择结束时间"
                  value-format="YYYY-MM-DD"
                  style="width: 135px"
                />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleSearch">搜索</el-button>
                <el-button @click="handleReset">重置</el-button>
              </el-form-item>
            </el-form>
            <el-button
              v-perms="'system:log:login:view'"
              :icon="useRenderIcon(Download)"
              :loading="exporting"
              @click="handleExport"
            >
              导出 Excel
            </el-button>
            <el-button
              v-perms="'system:log:login:clear'"
              type="danger"
              :disabled="selectedRows.length === 0"
              @click="handleBatchDelete"
            >
              批量删除
            </el-button>
            <el-button
              v-perms="'system:log:login:clear'"
              type="danger"
              @click="handleClear"
            >
              清空日志
            </el-button>
          </div>
        </div>
      </template>

      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="dataList"
        border
        stripe
        row-key="id"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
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
            <template v-if="col.slot === 'status'">
              <DictTag :list="sys_log_status" :value="row.status" />
            </template>
            <template v-else-if="col.slot === 'operation'">
              <div class="operation-buttons">
                <el-button
                  v-perms="'system:log:login:delete'"
                  link
                  type="danger"
                  :icon="useRenderIcon(Delete)"
                  @click="handleDelete(row)"
                >
                  删除
                </el-button>
              </div>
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
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { message } from "@/utils/message";
import { useCrudPage } from "@/hooks/useCrudPage";
import { useDict } from "@/hooks/useDict";
import DictTag from "@/components/DictTag/index.vue";
import {
  getLoginLogList,
  exportLoginLogs,
  deleteLoginLog,
  clearLoginLog,
  batchDeleteLoginLog,
  type LoginLogInfo
} from "@/api/system";
import { ElMessageBox, type TableInstance } from "element-plus";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { assertDownloadBlob, saveBlobAs } from "@/utils/download";
import Delete from "~icons/ep/delete";
import Download from "~icons/ep/download";

defineOptions({
  name: "LoginLog"
});

// 状态选项/标签颜色均来自数据字典 sys_log_status
const { sys_log_status } = useDict("sys_log_status");

const searchForm = reactive({
  username: "",
  status: undefined as number | undefined,
  startTime: "",
  endTime: ""
});

const {
  loading,
  dataList,
  total,
  currentPage,
  pageSize,
  fetchData,
  handleSearch,
  handleSizeChange,
  handleCurrentChange
} = useCrudPage<LoginLogInfo>({
  fetchApi: getLoginLogList,
  buildParams: () => ({
    username: searchForm.username || undefined,
    status: searchForm.status,
    startTime: searchForm.startTime || undefined,
    endTime: searchForm.endTime || undefined
  }),
  showFetchError: true
});

const columns = [
  { label: "ID", prop: "id", width: 80 },
  { label: "用户名", prop: "username", minWidth: 100 },
  { label: "IP地址", prop: "ip", width: 130 },
  { label: "登录地点", prop: "location", minWidth: 120 },
  { label: "浏览器", prop: "browser", minWidth: 150 },
  { label: "操作系统", prop: "os", minWidth: 120 },
  {
    label: "原始 User-Agent",
    prop: "userAgent",
    minWidth: 200,
    showOverflowTooltip: true
  },
  { label: "状态", prop: "status", width: 80, slot: "status" },
  { label: "消息", prop: "message", minWidth: 150 },
  { label: "登录时间", prop: "createdAt", minWidth: 160 },
  { label: "操作", fixed: "right", width: 100, slot: "operation" }
];

const exporting = ref(false);
const handleExport = async () => {
  exporting.value = true;
  try {
    const blob = await assertDownloadBlob(
      await exportLoginLogs({
        username: searchForm.username || undefined,
        status: searchForm.status,
        startTime: searchForm.startTime || undefined,
        endTime: searchForm.endTime || undefined
      })
    );
    saveBlobAs(blob, `登录日志_${Date.now()}.xlsx`);
  } finally {
    exporting.value = false;
  }
};

const handleReset = () => {
  searchForm.username = "";
  searchForm.status = undefined;
  searchForm.startTime = "";
  searchForm.endTime = "";
  currentPage.value = 1;
  fetchData();
};

const handleDelete = (row: LoginLogInfo) => {
  ElMessageBox.confirm(`确定删除该登录日志吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await deleteLoginLog(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const handleClear = () => {
  ElMessageBox.confirm(`确定清空所有登录日志吗？此操作不可恢复！`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await clearLoginLog();
    if (res.code === 200) {
      message("清空成功", { type: "success" });
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const tableRef = ref<TableInstance>();
const selectedRows = ref<LoginLogInfo[]>([]);

const handleSelectionChange = (rows: LoginLogInfo[]) => {
  selectedRows.value = rows;
};

const handleBatchDelete = () => {
  ElMessageBox.confirm(
    `确定删除选中的 ${selectedRows.value.length} 条登录日志吗？`,
    "提示",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  ).then(async () => {
    const res = await batchDeleteLoginLog(selectedRows.value.map(r => r.id));
    if (res.code === 200) {
      message("批量删除成功", { type: "success" });
      tableRef.value?.clearSelection();
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  });
};
</script>

<style scoped>
.card-header {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.search-area {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
}

.search-form :deep(.el-form-item) {
  margin-right: 10px;
  margin-bottom: 0;
}

.operation-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
