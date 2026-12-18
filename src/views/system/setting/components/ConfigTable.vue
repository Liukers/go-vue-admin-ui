<template>
  <div class="config-table">
    <div class="table-toolbar">
      <el-form :inline="true" class="search-form">
        <el-form-item label="关键字">
          <el-input
            v-model="keyword"
            placeholder="键名/名称"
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
        v-perms="'system:config:add'"
        type="primary"
        :icon="useRenderIcon(AddFill)"
        @click="handleAdd"
      >
        新增参数
      </el-button>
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
        :show-overflow-tooltip="col.tooltip"
      >
        <template #default="{ row }">
          <template v-if="col.slot === 'builtIn'">
            <el-tag :type="isBuiltIn(row) ? 'warning' : 'success'">
              {{ isBuiltIn(row) ? "内置" : "自定义" }}
            </el-tag>
          </template>
          <template v-else-if="col.slot === 'operation'">
            <el-button
              v-perms="'system:config:edit'"
              link
              type="primary"
              :icon="useRenderIcon(EditPen)"
              @click="handleEdit(row)"
            >
              编辑
            </el-button>
            <!-- 内置参数前端直接隐藏删除入口（后端也会拒绝），减少无效操作 -->
            <el-button
              v-if="!isBuiltIn(row)"
              v-perms="'system:config:delete'"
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

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="80px"
      >
        <el-form-item label="键名" prop="configKey">
          <el-input
            v-model="formData.configKey"
            placeholder="如 sys.xxx.yyy"
            :disabled="isEditingBuiltIn"
          />
        </el-form-item>
        <el-form-item label="名称" prop="configName">
          <el-input
            v-model="formData.configName"
            placeholder="请输入参数名称"
          />
        </el-form-item>
        <el-form-item label="参数值" prop="configValue">
          <el-input
            v-model="formData.configValue"
            type="textarea"
            :rows="4"
            placeholder="请输入参数值"
          />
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
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useCrudPage } from "@/hooks/useCrudPage";
import { isBuiltIn } from "@/utils/common";
import {
  getConfigList,
  createConfig,
  updateConfig,
  deleteConfig,
  type SystemConfig
} from "@/api/system";
import { ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import AddFill from "~icons/ri/add-circle-line";
import EditPen from "~icons/ep/edit-pen";
import Delete from "~icons/ep/delete";
import Search from "~icons/ep/search";
import Refresh from "~icons/ep/refresh";

defineOptions({ name: "ConfigTable" });

const keyword = ref("");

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
} = useCrudPage<SystemConfig>({
  fetchApi: getConfigList,
  buildParams: () => ({
    keyword: keyword.value || undefined
  }),
  showFetchError: true
});

const formRef = ref<FormInstance>();
const formData = reactive<Partial<SystemConfig>>({
  id: undefined,
  configKey: "",
  configName: "",
  configValue: "",
  remark: "",
  builtIn: 0
});

// 编辑内置参数时键名不可修改（后端同样限制）
const isEditingBuiltIn = computed(
  () => !!formData.id && isBuiltIn(formData as SystemConfig)
);

const rules: FormRules = {
  configKey: [
    { required: true, message: "请输入参数键名", trigger: "blur" },
    // 对齐后端 SystemConfig.ConfigKey varchar(128)
    { max: 128, message: "键名最长 128 字符", trigger: "blur" },
    {
      // 与后端放宽后的规则一致：允许大小写字母/数字/点号（内置键含 camelCase，如 sys.login.maxRetry）
      pattern: /^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)*$/,
      message: "格式为字母、数字与点号，如 sys.xxx.yyy",
      trigger: "blur"
    }
  ],
  configName: [{ required: true, message: "请输入参数名称", trigger: "blur" }],
  configValue: [{ required: true, message: "请输入参数值", trigger: "blur" }]
};

const columns = [
  { label: "参数名称", prop: "configName", minWidth: 140 },
  { label: "参数键名", prop: "configKey", minWidth: 180 },
  { label: "参数值", prop: "configValue", minWidth: 120, tooltip: true },
  { label: "备注", prop: "remark", minWidth: 240, tooltip: true },
  { label: "是否内置", prop: "builtIn", width: 90, slot: "builtIn" },
  { label: "创建时间", prop: "createdAt", minWidth: 165 },
  { label: "操作", fixed: "right", width: 160, slot: "operation" }
];

const handleAdd = () => {
  dialogTitle.value = "新增参数";
  resetForm();
  dialogVisible.value = true;
};

const handleEdit = (row: SystemConfig) => {
  dialogTitle.value = "编辑参数";
  Object.assign(formData, row);
  dialogVisible.value = true;
};

const handleDelete = (row: SystemConfig) => {
  ElMessageBox.confirm(`确定删除参数 "${row.configName}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await deleteConfig(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const submitting = ref(false);

const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async valid => {
    if (!valid) return;
    // 提交期间禁用确定按钮，防止双击重复提交
    submitting.value = true;
    try {
      if (formData.id) {
        const res = await updateConfig(formData.id, {
          configKey: formData.configKey,
          configValue: formData.configValue,
          configName: formData.configName,
          remark: formData.remark
        });
        if (res.code === 200) {
          message("修改成功", { type: "success" });
          dialogVisible.value = false;
          fetchData();
        } else {
          message(res.message, { type: "error" });
        }
      } else {
        const res = await createConfig({
          configKey: formData.configKey,
          configValue: formData.configValue,
          configName: formData.configName,
          remark: formData.remark
        });
        if (res.code === 200) {
          message("添加成功", { type: "success" });
          dialogVisible.value = false;
          fetchData();
        } else {
          message(res.message, { type: "error" });
        }
      }
    } finally {
      submitting.value = false;
    }
  });
};

const resetForm = () => {
  formData.id = undefined;
  formData.configKey = "";
  formData.configName = "";
  formData.configValue = "";
  formData.remark = "";
  formData.builtIn = 0;
  formRef.value?.resetFields();
};

const handleReset = () => {
  keyword.value = "";
  currentPage.value = 1;
  fetchData();
};

// 暴露给父组件（系统设置页 Tab 切换时刷新列表）
defineExpose({ refresh: fetchData });
</script>

<style scoped>
.config-table {
  padding-top: 4px;
}

.table-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
}

.search-form :deep(.el-form-item) {
  margin-right: 10px;
  margin-bottom: 0;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
