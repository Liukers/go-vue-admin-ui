<template>
  <div class="main">
    <el-row :gutter="16">
      <!-- 左侧：字典类型 -->
      <el-col :span="8">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <span class="font-medium">字典类型</span>
              <el-button
                v-perms="'system:dict:add'"
                type="primary"
                size="small"
                :icon="useRenderIcon(AddFill)"
                @click="handleAddType"
              >
                新增类型
              </el-button>
            </div>
          </template>

          <el-input
            v-model="typeKeyword"
            placeholder="名称/编码搜索"
            clearable
            :prefix-icon="useRenderIcon(Search)"
            class="type-search"
            @input="handleTypeSearch"
          />

          <div v-loading="typeLoading" class="type-list">
            <div
              v-for="item in typeList"
              :key="item.id"
              class="type-item"
              :class="{ active: currentType?.id === item.id }"
              @click="handleSelectType(item)"
            >
              <div class="type-info">
                <span class="type-name">
                  {{ item.dictName }}
                  <el-tag
                    v-if="isBuiltIn(item)"
                    type="warning"
                    size="small"
                    effect="plain"
                  >
                    内置
                  </el-tag>
                </span>
                <span class="type-code">{{ item.dictType }}</span>
              </div>
              <div class="type-actions" @click.stop>
                <el-button
                  v-perms="'system:dict:edit'"
                  link
                  type="primary"
                  :icon="useRenderIcon(EditPen)"
                  @click="handleEditType(item)"
                />
                <el-button
                  v-if="!isBuiltIn(item)"
                  v-perms="'system:dict:delete'"
                  link
                  type="danger"
                  :icon="useRenderIcon(Delete)"
                  @click="handleDeleteType(item)"
                />
              </div>
            </div>
            <el-empty
              v-if="!typeLoading && typeList.length === 0"
              description="暂无字典类型"
            />
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：数据项 -->
      <el-col :span="16">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <span class="font-medium">
                数据项
                <span v-if="currentType" class="current-type">
                  （{{ currentType.dictName }} / {{ currentType.dictType }}）
                </span>
              </span>
              <el-button
                v-perms="'system:dict:add'"
                type="primary"
                size="small"
                :disabled="!currentType"
                :icon="useRenderIcon(AddFill)"
                @click="handleAddData"
              >
                新增数据项
              </el-button>
            </div>
          </template>

          <el-table v-loading="dataLoading" :data="dataList" border stripe>
            <el-table-column label="标签" min-width="120">
              <template #default="{ row }">
                <!-- 标签列直接渲染真实 el-tag，所见即所得 -->
                <el-tag :type="(row.tagType || 'info') as any">
                  {{ row.dictLabel }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="dictValue" label="键值" min-width="100" />
            <el-table-column prop="dictSort" label="排序" width="80" />
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'danger'">
                  {{ row.status === 1 ? "启用" : "禁用" }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column
              prop="remark"
              label="备注"
              min-width="140"
              show-overflow-tooltip
            />
            <el-table-column label="操作" fixed="right" width="150">
              <template #default="{ row }">
                <el-button
                  v-perms="'system:dict:edit'"
                  link
                  type="primary"
                  :icon="useRenderIcon(EditPen)"
                  @click="handleEditData(row)"
                >
                  编辑
                </el-button>
                <!-- 内置项后端拒绝删除，前端直接隐藏入口 -->
                <el-button
                  v-if="!isBuiltIn(row)"
                  v-perms="'system:dict:delete'"
                  link
                  type="danger"
                  :icon="useRenderIcon(Delete)"
                  @click="handleDeleteData(row)"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty
                :description="
                  currentType ? '暂无数据项' : '请先选择左侧字典类型'
                "
              />
            </template>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- 字典类型弹窗 -->
    <el-dialog
      v-model="typeDialogVisible"
      :title="typeDialogTitle"
      width="500px"
      destroy-on-close
    >
      <el-form
        ref="typeFormRef"
        :model="typeForm"
        :rules="typeRules"
        label-width="90px"
      >
        <el-form-item label="名称" prop="dictName">
          <el-input v-model="typeForm.dictName" placeholder="请输入字典名称" />
        </el-form-item>
        <el-form-item label="编码" prop="dictType">
          <el-input
            v-model="typeForm.dictType"
            placeholder="如 sys_common_status"
            :disabled="isEditingBuiltInType"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="typeForm.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="2">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="typeForm.remark"
            type="textarea"
            :rows="2"
            placeholder="请输入备注"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="typeSubmitting"
          @click="handleSubmitType"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 数据项弹窗（语义化控件） -->
    <el-dialog
      v-model="dataDialogVisible"
      :title="dataDialogTitle"
      width="500px"
      destroy-on-close
    >
      <el-form
        ref="dataFormRef"
        :model="dataForm"
        :rules="dataRules"
        label-width="90px"
      >
        <el-form-item label="标签" prop="dictLabel">
          <el-input
            v-model="dataForm.dictLabel"
            placeholder="展示文本，如 启用"
          />
        </el-form-item>
        <el-form-item label="键值" prop="dictValue">
          <el-input
            v-model="dataForm.dictValue"
            placeholder="存储值，如 1"
            :disabled="isEditingBuiltInData"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="dataForm.dictSort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item label="标签颜色">
          <div class="tag-type-field">
            <el-select
              v-model="dataForm.tagType"
              placeholder="选择标签颜色"
              style="width: 180px"
            >
              <el-option label="无" value="" />
              <el-option v-for="t in TAG_TYPES" :key="t" :label="t" :value="t">
                <!-- 选项直接渲染对应颜色的 el-tag，选前可见效果 -->
                <el-tag :type="t" size="small">{{ t }}</el-tag>
              </el-option>
            </el-select>
            <el-tag :type="(dataForm.tagType || 'info') as any">
              {{ dataForm.dictLabel || "预览" }}
            </el-tag>
          </div>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="dataForm.status"
            :active-value="1"
            :inactive-value="2"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="dataForm.remark"
            type="textarea"
            :rows="2"
            placeholder="请输入备注"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dataDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="dataSubmitting"
          @click="handleSubmitData"
        >
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { refreshDict } from "@/hooks/useDict";
import { isBuiltIn } from "@/utils/common";
import {
  getDictTypeList,
  createDictType,
  updateDictType,
  deleteDictType,
  getDictDataList,
  createDictData,
  updateDictData,
  deleteDictData,
  type DictTypeInfo,
  type DictDataInfo
} from "@/api/system";
import { ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import AddFill from "~icons/ri/add-circle-line";
import EditPen from "~icons/ep/edit-pen";
import Delete from "~icons/ep/delete";
import Search from "~icons/ep/search";

defineOptions({ name: "SystemDict" });

const TAG_TYPES = ["success", "danger", "warning", "info", "primary"] as const;

// ==================== 左侧：字典类型 ====================
const typeKeyword = ref("");
const typeLoading = ref(false);
const typeList = ref<DictTypeInfo[]>([]);
const currentType = ref<DictTypeInfo | null>(null);

const fetchTypes = async () => {
  typeLoading.value = true;
  try {
    // 类型数量级小，一次拉全量在前端过滤选中态
    const res = await getDictTypeList({
      page: 1,
      pageSize: 200,
      keyword: typeKeyword.value || undefined
    });
    if (res.code === 200) {
      typeList.value = res.data.list ?? [];
      // 刷新后保持选中态；当前类型被删则自动选第一个
      if (currentType.value) {
        const found = typeList.value.find(t => t.id === currentType.value!.id);
        if (found) {
          currentType.value = found;
        } else {
          handleSelectType(typeList.value[0] ?? null);
        }
      } else if (typeList.value.length > 0) {
        handleSelectType(typeList.value[0]);
      }
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    typeLoading.value = false;
  }
};

let searchTimer: ReturnType<typeof setTimeout>;
const handleTypeSearch = () => {
  // 输入防抖，避免每个字符都发请求
  clearTimeout(searchTimer);
  searchTimer = setTimeout(fetchTypes, 300);
};

const handleSelectType = (item: DictTypeInfo | null) => {
  currentType.value = item;
  if (item) {
    fetchDataList(item.dictType);
  } else {
    dataList.value = [];
  }
};

// ==================== 右侧：数据项 ====================
const dataLoading = ref(false);
const dataList = ref<DictDataInfo[]>([]);

const fetchDataList = async (dictType: string) => {
  dataLoading.value = true;
  try {
    const res = await getDictDataList(dictType);
    if (res.code === 200) {
      dataList.value = res.data ?? [];
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    dataLoading.value = false;
  }
};

// ==================== 类型新增/编辑 ====================
const typeDialogVisible = ref(false);
const typeDialogTitle = ref("");
const typeSubmitting = ref(false);
const typeFormRef = ref<FormInstance>();
const typeForm = reactive<Partial<DictTypeInfo>>({
  id: undefined,
  dictName: "",
  dictType: "",
  status: 1,
  remark: "",
  builtIn: 0
});

const isEditingBuiltInType = computed(
  () => !!typeForm.id && isBuiltIn(typeForm as DictTypeInfo)
);

// 编辑类型前的原编码（handleEditType 时记录），用于保存后失效旧编码缓存
let editingOriginalDictType = "";

const typeRules: FormRules = {
  dictName: [{ required: true, message: "请输入字典名称", trigger: "blur" }],
  dictType: [
    { required: true, message: "请输入字典编码", trigger: "blur" },
    {
      pattern: /^[a-z][a-z0-9_]*$/,
      message: "格式为小写字母开头的字母/数字/下划线，如 sys_common_status",
      trigger: "blur"
    }
  ]
};

const handleAddType = () => {
  typeDialogTitle.value = "新增字典类型";
  typeForm.id = undefined;
  typeForm.dictName = "";
  typeForm.dictType = "";
  typeForm.status = 1;
  typeForm.remark = "";
  typeForm.builtIn = 0;
  typeFormRef.value?.resetFields();
  typeDialogVisible.value = true;
};

const handleEditType = (row: DictTypeInfo) => {
  typeDialogTitle.value = "编辑字典类型";
  // 非内置类型允许改编码，先记录原编码，保存后新旧编码的运行时缓存都要失效
  editingOriginalDictType = row.dictType;
  Object.assign(typeForm, row);
  typeDialogVisible.value = true;
};

const handleDeleteType = (row: DictTypeInfo) => {
  ElMessageBox.confirm(
    `确定删除字典类型 "${row.dictName}" 吗？其下所有数据项将一并删除！`,
    "警告",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  ).then(async () => {
    const res = await deleteDictType(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      refreshDict(row.dictType);
      fetchTypes();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const handleSubmitType = async () => {
  if (!typeFormRef.value) return;
  await typeFormRef.value.validate(async valid => {
    if (!valid) return;
    typeSubmitting.value = true;
    try {
      if (typeForm.id) {
        const res = await updateDictType(typeForm.id, {
          dictName: typeForm.dictName,
          dictType: typeForm.dictType,
          status: typeForm.status,
          remark: typeForm.remark
        });
        if (res.code === 200) {
          message("修改成功", { type: "success" });
          typeDialogVisible.value = false;
          // 与数据项保存的 refreshDict 模式对齐：旧编码必失效，改了编码则新编码一并失效
          refreshDict(editingOriginalDictType);
          if (typeForm.dictType !== editingOriginalDictType) {
            refreshDict(typeForm.dictType);
          }
          fetchTypes();
        } else {
          message(res.message, { type: "error" });
        }
      } else {
        const res = await createDictType({
          dictName: typeForm.dictName,
          dictType: typeForm.dictType,
          status: typeForm.status,
          remark: typeForm.remark
        });
        if (res.code === 200) {
          message("添加成功", { type: "success" });
          typeDialogVisible.value = false;
          fetchTypes();
        } else {
          message(res.message, { type: "error" });
        }
      }
    } finally {
      typeSubmitting.value = false;
    }
  });
};

// ==================== 数据项新增/编辑 ====================
const dataDialogVisible = ref(false);
const dataDialogTitle = ref("");
const dataSubmitting = ref(false);
const dataFormRef = ref<FormInstance>();
const dataForm = reactive<Partial<DictDataInfo>>({
  id: undefined,
  dictLabel: "",
  dictValue: "",
  dictSort: 0,
  tagType: "",
  status: 1,
  remark: "",
  builtIn: 0
});

const isEditingBuiltInData = computed(
  () => !!dataForm.id && isBuiltIn(dataForm as DictDataInfo)
);

const dataRules: FormRules = {
  dictLabel: [{ required: true, message: "请输入标签", trigger: "blur" }],
  dictValue: [{ required: true, message: "请输入键值", trigger: "blur" }]
};

const handleAddData = () => {
  dataDialogTitle.value = `新增数据项 - ${currentType.value?.dictName}`;
  dataForm.id = undefined;
  dataForm.dictLabel = "";
  dataForm.dictValue = "";
  dataForm.dictSort = (dataList.value.at(-1)?.dictSort ?? 0) + 1;
  dataForm.tagType = "";
  dataForm.status = 1;
  dataForm.remark = "";
  dataForm.builtIn = 0;
  dataFormRef.value?.resetFields();
  dataDialogVisible.value = true;
};

const handleEditData = (row: DictDataInfo) => {
  dataDialogTitle.value = `编辑数据项 - ${currentType.value?.dictName}`;
  Object.assign(dataForm, row);
  dataDialogVisible.value = true;
};

const handleDeleteData = (row: DictDataInfo) => {
  ElMessageBox.confirm(`确定删除数据项 "${row.dictLabel}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await deleteDictData(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      // 失效运行时字典缓存，引用该类型的页面自动更新
      refreshDict(row.dictType);
      fetchDataList(row.dictType);
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const handleSubmitData = async () => {
  if (!dataFormRef.value || !currentType.value) return;
  const dictType = currentType.value.dictType;
  await dataFormRef.value.validate(async valid => {
    if (!valid) return;
    dataSubmitting.value = true;
    try {
      if (dataForm.id) {
        const res = await updateDictData(dataForm.id, {
          dictLabel: dataForm.dictLabel,
          dictValue: dataForm.dictValue,
          dictSort: dataForm.dictSort,
          tagType: dataForm.tagType,
          status: dataForm.status,
          remark: dataForm.remark
        });
        if (res.code === 200) {
          message("修改成功", { type: "success" });
          dataDialogVisible.value = false;
          refreshDict(dictType);
          fetchDataList(dictType);
        } else {
          message(res.message, { type: "error" });
        }
      } else {
        const res = await createDictData({
          dictType,
          dictLabel: dataForm.dictLabel,
          dictValue: dataForm.dictValue,
          dictSort: dataForm.dictSort,
          tagType: dataForm.tagType,
          status: dataForm.status,
          remark: dataForm.remark
        });
        if (res.code === 200) {
          message("添加成功", { type: "success" });
          dataDialogVisible.value = false;
          refreshDict(dictType);
          fetchDataList(dictType);
        } else {
          message(res.message, { type: "error" });
        }
      }
    } finally {
      dataSubmitting.value = false;
    }
  });
};

onMounted(() => {
  fetchTypes();
});
</script>

<style scoped lang="scss">
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.type-search {
  margin-bottom: 12px;
}

.type-list {
  min-height: 200px;
}

.type-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  margin-bottom: 6px;
  cursor: pointer;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  transition: all 0.2s;

  &:hover {
    border-color: var(--el-color-primary-light-5);
  }

  &.active {
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary);
  }
}

.type-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.type-name {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 14px;
  font-weight: 500;
}

.type-code {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

.type-actions {
  display: flex;
  flex-shrink: 0;
}

.current-type {
  font-size: 13px;
  font-weight: normal;
  color: var(--el-text-color-secondary);
}

.tag-type-field {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
