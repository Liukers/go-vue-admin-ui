<template>
  <div class="main">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="font-medium">定时任务</span>
          <div class="header-buttons">
            <el-form :inline="true" class="search-form">
              <el-form-item>
                <el-input
                  v-model="keyword"
                  placeholder="任务名称/标识"
                  clearable
                  style="width: 180px"
                  @keyup.enter="handleSearch"
                />
              </el-form-item>
              <el-form-item>
                <el-button
                  type="primary"
                  :icon="useRenderIcon(Search)"
                  @click="handleSearch"
                >
                  搜索
                </el-button>
                <el-button :icon="useRenderIcon(Refresh)" @click="handleReset">
                  重置
                </el-button>
              </el-form-item>
            </el-form>
            <el-button
              v-perms="'system:task:add'"
              type="primary"
              :icon="useRenderIcon(AddFill)"
              @click="handleAdd"
            >
              新增任务
            </el-button>
            <el-button :icon="useRenderIcon(Document)" @click="openLogDrawer">
              执行日志
            </el-button>
          </div>
        </div>
      </template>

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
            <template v-if="col.slot === 'name'">
              <div>{{ row.taskName }}</div>
              <div class="text-secondary text-xs">{{ row.taskKey }}</div>
            </template>
            <template v-else-if="col.slot === 'status'">
              <!-- 启停切换：内置任务也允许启停，无编辑权限时禁用开关 -->
              <el-switch
                v-model="row.status"
                :active-value="1"
                :inactive-value="2"
                :disabled="!canEdit"
                @change="val => handleStatusChange(row, val)"
              />
            </template>
            <template v-else-if="col.slot === 'lastStatus'">
              <el-tag :type="lastStatusTag(row.lastStatus)">
                {{ lastStatusText(row.lastStatus) }}
              </el-tag>
            </template>
            <template v-else-if="col.slot === 'lastMessage'">
              <el-tooltip
                :content="row.lastMessage"
                :disabled="!row.lastMessage"
              >
                <span class="ellipsis-text">{{ row.lastMessage || "-" }}</span>
              </el-tooltip>
            </template>
            <template v-else-if="col.slot === 'operation'">
              <el-button
                v-perms="'system:task:run'"
                link
                type="success"
                :icon="useRenderIcon(VideoPlay)"
                @click="handleRun(row)"
              >
                立即执行
              </el-button>
              <el-button
                v-perms="'system:task:edit'"
                link
                type="primary"
                :icon="useRenderIcon(EditPen)"
                @click="handleEdit(row)"
              >
                编辑
              </el-button>
              <el-button
                v-if="!isBuiltIn(row)"
                v-perms="'system:task:delete'"
                link
                type="danger"
                :icon="useRenderIcon(Delete)"
                @click="handleDelete(row)"
              >
                删除
              </el-button>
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

      <!-- 新增/编辑弹窗 -->
      <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="520px"
        destroy-on-close
      >
        <el-form
          ref="formRef"
          :model="formData"
          :rules="rules"
          label-width="100px"
        >
          <el-form-item label="任务标识" prop="taskKey">
            <el-select
              v-model="formData.taskKey"
              :placeholder="
                formTaskOptions.length ? '选择已注册任务' : '暂无可新增任务'
              "
              filterable
              :disabled="isEditingBuiltIn"
              style="width: 100%"
            >
              <el-option
                v-for="item in formTaskOptions"
                :key="item.taskKey"
                :label="`${item.taskName} (${item.taskKey})`"
                :value="item.taskKey"
              />
              <template #empty>
                <span class="task-option-empty">
                  暂无可新增任务，所有已注册任务均已挂载
                </span>
              </template>
            </el-select>
          </el-form-item>
          <el-form-item label="CRON 表达式" prop="cronExpr">
            <el-input
              v-model="formData.cronExpr"
              placeholder="0 3 * * * 或 @daily"
            />
            <div class="form-tip">
              标准 5 段（分 时 日 月 周），也支持 @daily 等宏
            </div>
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="formData.status">
              <el-radio :value="1">启用</el-radio>
              <el-radio :value="2">禁用</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="备注">
            <el-input
              v-model="formData.remark"
              type="textarea"
              :rows="2"
              placeholder="请输入备注"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="submitting"
            :disabled="!formData.id && formTaskOptions.length === 0"
            @click="handleSubmit"
          >
            确定
          </el-button>
        </template>
      </el-dialog>

      <!-- 执行日志抽屉 -->
      <el-drawer
        v-model="logDrawerVisible"
        title="任务执行日志"
        size="60%"
        destroy-on-close
      >
        <div class="log-toolbar">
          <el-select
            v-model="logTaskKey"
            placeholder="全部任务"
            clearable
            style="width: 220px"
            @change="handleLogSearch"
          >
            <el-option
              v-for="t in logTaskOptions"
              :key="t.taskKey"
              :label="`${t.taskName} (${t.taskKey})`"
              :value="t.taskKey"
            />
          </el-select>
          <el-button
            :icon="useRenderIcon(Refresh)"
            :loading="logLoading"
            @click="fetchLogs"
          >
            刷新
          </el-button>
        </div>
        <el-table v-loading="logLoading" :data="logList" border stripe>
          <el-table-column label="任务" min-width="140">
            <template #default="{ row }">
              <div>{{ row.taskName }}</div>
              <div class="text-secondary text-xs">{{ row.taskKey }}</div>
            </template>
          </el-table-column>
          <el-table-column label="触发方式" width="90">
            <template #default="{ row }">
              {{ row.triggerType === 1 ? "定时" : "手动" }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="logStatusTag(row.status)">
                {{ logStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="耗时(ms)" width="90">
            <template #default="{ row }">
              {{ row.status === 3 ? "-" : row.durationMs }}
            </template>
          </el-table-column>
          <el-table-column prop="startedAt" label="开始时间" min-width="155" />
          <el-table-column label="结束时间" min-width="155">
            <template #default="{ row }">{{ row.finishedAt || "-" }}</template>
          </el-table-column>
          <el-table-column label="消息" min-width="160">
            <template #default="{ row }">
              <el-tooltip :content="row.message" :disabled="!row.message">
                <span class="ellipsis-text">{{ row.message || "-" }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="暂无执行日志" />
          </template>
        </el-table>
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="logPage"
            v-model:page-size="logPageSize"
            :page-sizes="[20, 50, 100]"
            :total="logTotal"
            layout="total, sizes, prev, pager, next"
            @size-change="handleLogSizeChange"
            @current-change="fetchLogs"
          />
        </div>
      </el-drawer>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useCrudPage } from "@/hooks/useCrudPage";
import { hasPerms } from "@/utils/auth";
import { isBuiltIn } from "@/utils/common";
import {
  getTaskFormOptions,
  isValidTaskStatusChange,
  submitTaskStatus
} from "./utils";
import {
  getTaskList,
  getTaskRegistry,
  createTask,
  updateTask,
  deleteTask,
  runTask,
  getTaskLogList,
  type TaskInfo,
  type TaskRegistryItem,
  type TaskLogInfo
} from "@/api/system";
import { ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import AddFill from "~icons/ri/add-circle-line";
import EditPen from "~icons/ep/edit-pen";
import Delete from "~icons/ep/delete";
import Search from "~icons/ep/search";
import Refresh from "~icons/ep/refresh";
import VideoPlay from "~icons/ep/video-play";
import Document from "~icons/ep/document";

defineOptions({ name: "SystemTask" });

const keyword = ref("");
const canEdit = hasPerms("system:task:edit");

const {
  loading,
  dataList,
  total,
  currentPage,
  pageSize,
  dialogVisible,
  dialogTitle,
  fetchData,
  handleSearch,
  handleSizeChange,
  handleCurrentChange
} = useCrudPage<TaskInfo>({
  fetchApi: getTaskList,
  buildParams: () => ({
    keyword: keyword.value || undefined
  }),
  showFetchError: true
});

// 已注册任务（下拉数据源；编辑旧记录时若不在注册表中也补入当前项，避免下拉空白）
const registryList = ref<TaskRegistryItem[]>([]);
const mountedTaskKeys = ref<Set<string>>(new Set());
const fetchRegistry = async () => {
  try {
    const res = await getTaskRegistry();
    if (res.code === 200) {
      registryList.value = res.data ?? [];
    }
  } catch {
    // 网络错误已由拦截器统一提示
  }
};

const fetchMountedTaskKeys = async () => {
  const keys = new Set<string>();
  try {
    for (let page = 1; ; page++) {
      const res = await getTaskList({ page, pageSize: 100 });
      if (res.code !== 200) return;
      const list = res.data.list ?? [];
      list.forEach(task => keys.add(task.taskKey));
      if (list.length < 100 || keys.size >= res.data.total) break;
    }
    mountedTaskKeys.value = keys;
  } catch {
    // 网络错误已由拦截器统一提示
  }
};

const columns = [
  { label: "任务", prop: "taskName", minWidth: 150, slot: "name" },
  { label: "CRON 表达式", prop: "cronExpr", minWidth: 130 },
  { label: "状态", prop: "status", width: 80, slot: "status" },
  { label: "最近执行时间", prop: "lastRunAt", minWidth: 165 },
  { label: "最近结果", prop: "lastStatus", width: 95, slot: "lastStatus" },
  {
    label: "最近消息",
    prop: "lastMessage",
    minWidth: 160,
    slot: "lastMessage"
  },
  { label: "操作", fixed: "right", width: 260, slot: "operation" }
];

// 最近结果编码：0未执行 1成功 2失败
const lastStatusText = (s: number) =>
  s === 1 ? "成功" : s === 2 ? "失败" : "未执行";
const lastStatusTag = (s: number): any =>
  s === 1 ? "success" : s === 2 ? "danger" : "info";

// 执行日志编码：1成功 2失败 3运行中；触发方式：1定时 2手动
const logStatusText = (s: number) =>
  s === 1 ? "成功" : s === 2 ? "失败" : "运行中";
const logStatusTag = (s: number): any =>
  s === 1 ? "success" : s === 2 ? "danger" : "warning";

// 表格内直接启停：失败时回滚开关
const handleStatusChange = async (
  row: TaskInfo,
  val: string | number | boolean
) => {
  const status = Number(val);
  if (!isValidTaskStatusChange(row, status)) return;
  try {
    const res = await submitTaskStatus(row, status);
    if (res.code === 200) {
      message(status === 1 ? "已启用" : "已禁用", { type: "success" });
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  }
};

const handleRun = (row: TaskInfo) => {
  ElMessageBox.confirm(`确定立即执行任务 "${row.taskName}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await runTask(row.id);
    if (res.code === 200) {
      message("已触发，稍后可在日志中查看结果", { type: "success" });
      // 异步执行，稍等片刻自动刷新列表中的最近执行状态
      setTimeout(fetchData, 2500);
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const handleDelete = (row: TaskInfo) => {
  ElMessageBox.confirm(`确定删除任务 "${row.taskName}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await deleteTask(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      fetchData();
      fetchMountedTaskKeys();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const formRef = ref<FormInstance>();
const submitting = ref(false);
const formData = reactive({
  id: undefined as number | undefined,
  taskKey: "",
  cronExpr: "",
  status: 1,
  remark: "",
  builtIn: 0
});

const isEditingBuiltIn = computed(
  () => !!formData.id && isBuiltIn(formData as TaskInfo)
);

const formTaskOptions = computed(() =>
  getTaskFormOptions(
    registryList.value,
    formData.taskKey,
    !!formData.id,
    mountedTaskKeys.value
  )
);

const rules: FormRules = {
  taskKey: [{ required: true, message: "请选择任务标识", trigger: "change" }],
  cronExpr: [
    { required: true, message: "请输入 CRON 表达式", trigger: "blur" },
    {
      validator: (_rule, value: string, callback) => {
        const v = (value || "").trim();
        if (v.startsWith("@") || v.split(/\s+/).length === 5) {
          callback();
        } else {
          callback(new Error("标准 5 段（如 0 3 * * *）或 @daily 等宏"));
        }
      },
      trigger: "blur"
    }
  ]
};

const handleAdd = () => {
  dialogTitle.value = "新增任务";
  Object.assign(formData, {
    id: undefined,
    taskKey: "",
    cronExpr: "",
    status: 1,
    remark: "",
    builtIn: 0
  });
  formRef.value?.resetFields();
  dialogVisible.value = true;
  fetchMountedTaskKeys();
};

const handleEdit = (row: TaskInfo) => {
  dialogTitle.value = "编辑任务";
  Object.assign(formData, row);
  dialogVisible.value = true;
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async valid => {
    if (!valid) return;
    submitting.value = true;
    try {
      const payload = {
        taskKey: formData.taskKey,
        cronExpr: formData.cronExpr.trim(),
        status: formData.status,
        remark: formData.remark
      };
      const res = formData.id
        ? await updateTask(formData.id, payload)
        : await createTask(payload);
      if (res.code === 200) {
        message(formData.id ? "修改成功" : "添加成功", { type: "success" });
        dialogVisible.value = false;
        fetchData();
        fetchMountedTaskKeys();
      } else {
        message(res.message, { type: "error" });
      }
    } finally {
      submitting.value = false;
    }
  });
};

const handleReset = () => {
  keyword.value = "";
  currentPage.value = 1;
  fetchData();
};

// ==================== 执行日志抽屉 ====================
const logDrawerVisible = ref(false);
const logLoading = ref(false);
const logList = ref<TaskLogInfo[]>([]);
const logTaskKey = ref("");
const logPage = ref(1);
const logPageSize = ref(20);
const logTotal = ref(0);

// 筛选项合并注册表与当前任务列表，覆盖已下线但仍有历史日志的任务
const logTaskOptions = computed(() => {
  const map = new Map<string, string>();
  registryList.value.forEach(t => map.set(t.taskKey, t.taskName));
  dataList.value.forEach(t => {
    if (!map.has(t.taskKey)) map.set(t.taskKey, t.taskName);
  });
  return [...map].map(([taskKey, taskName]) => ({ taskKey, taskName }));
});

const fetchLogs = async () => {
  logLoading.value = true;
  try {
    const res = await getTaskLogList({
      page: logPage.value,
      pageSize: logPageSize.value,
      taskKey: logTaskKey.value || undefined
    });
    if (res.code === 200) {
      logList.value = res.data.list ?? [];
      logTotal.value = res.data.total;
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络错误已由拦截器统一提示
  } finally {
    logLoading.value = false;
  }
};

const openLogDrawer = () => {
  logDrawerVisible.value = true;
  logPage.value = 1;
  fetchLogs();
};

const handleLogSearch = () => {
  logPage.value = 1;
  fetchLogs();
};

const handleLogSizeChange = () => {
  logPage.value = 1;
  fetchLogs();
};

onMounted(() => {
  fetchRegistry();
  fetchMountedTaskKeys();
});
</script>

<style scoped>
.card-header {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.header-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.search-form :deep(.el-form-item) {
  margin-right: 10px;
  margin-bottom: 0;
}

.form-tip {
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.task-option-empty {
  display: block;
  padding: 0 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.ellipsis-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.log-toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
