<template>
  <div class="main">
    <el-card shadow="never">
      <!-- 卡片头：左侧页名，右侧搜索栏 + 新增按钮（列表页通用布局） -->
      <template #header>
        <div class="card-header">
          <span class="font-medium">文章管理</span>
          <div class="search-area">
            <el-form :inline="true" class="search-form">
              <el-form-item label="标题">
                <el-input
                  v-model="keyword"
                  placeholder="标题关键字"
                  clearable
                  style="width: 180px"
                  @keyup.enter="handleSearch"
                />
              </el-form-item>
              <el-form-item label="状态">
                <el-select
                  v-model="status"
                  placeholder="全部"
                  clearable
                  style="width: 110px"
                >
                  <!-- 选项来自自定义字典 biz_article_status，值为字符串无需转换 -->
                  <el-option
                    v-for="d in biz_article_status"
                    :key="d.value"
                    :label="d.label"
                    :value="d.value"
                  />
                </el-select>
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
              v-perms="'demo:article:add'"
              type="primary"
              :icon="useRenderIcon(AddFill)"
              @click="handleAdd"
            >
              新增文章
            </el-button>
          </div>
        </div>
      </template>

      <!-- 列表：columns 配置驱动列渲染，特殊列用 slot 分支 -->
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
            <template v-if="col.slot === 'status'">
              <DictTag :list="biz_article_status" :value="row.status" />
            </template>
            <template v-else-if="col.slot === 'operation'">
              <el-button
                v-perms="'demo:article:edit'"
                link
                type="primary"
                :icon="useRenderIcon(EditPen)"
                @click="handleEdit(row)"
              >
                编辑
              </el-button>
              <el-button
                v-perms="'demo:article:delete'"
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

      <!-- 分页：状态由 useCrudPage 托管 -->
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

      <!-- 新增/编辑共用弹窗：有 id 即编辑 -->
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
          <el-form-item label="标题" prop="title">
            <el-input v-model="formData.title" placeholder="请输入标题" />
          </el-form-item>
          <el-form-item label="分类">
            <el-input
              v-model="formData.category"
              placeholder="请输入分类，如 公告/教程"
            />
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="formData.status">
              <el-radio
                v-for="d in biz_article_status"
                :key="d.value"
                :value="d.value"
              >
                {{ d.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="formData.sort" :min="0" :max="999" />
          </el-form-item>
          <el-form-item label="内容">
            <el-input
              v-model="formData.content"
              type="textarea"
              :rows="5"
              placeholder="请输入内容"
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
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useCrudPage } from "@/hooks/useCrudPage";
import { useDict } from "@/hooks/useDict";
import DictTag from "@/components/DictTag/index.vue";
import {
  getArticleList,
  createArticle,
  updateArticle,
  deleteArticle,
  type ArticleInfo
} from "@/api/demo";
import { ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import AddFill from "~icons/ri/add-circle-line";
import EditPen from "~icons/ep/edit-pen";
import Delete from "~icons/ep/delete";
import Search from "~icons/ep/search";
import Refresh from "~icons/ep/refresh";

// name 与后端菜单 component（/demo/article/index）对应，keep-alive 依赖它
defineOptions({ name: "DemoArticle" });

// 状态字典（自定义字典示范）：biz_article_status → 草稿/已发布
const { biz_article_status } = useDict("biz_article_status");

// 搜索条件：buildParams 注入到 useCrudPage 的分页请求里
const keyword = ref("");
const status = ref("");

// useCrudPage 托管加载态/分页/弹窗显隐，页面只留业务逻辑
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
} = useCrudPage<ArticleInfo>({
  fetchApi: getArticleList,
  buildParams: () => ({
    keyword: keyword.value || undefined,
    status: status.value || undefined
  }),
  showFetchError: true
});

// 新增/编辑表单
const formRef = ref<FormInstance>();
const submitting = ref(false);
const formData = reactive({
  id: undefined as number | undefined,
  title: "",
  category: "",
  status: "0",
  content: "",
  sort: 0
});

const rules: FormRules = {
  title: [{ required: true, message: "请输入标题", trigger: "blur" }]
};

const columns = [
  { label: "ID", prop: "id", width: 80 },
  { label: "标题", prop: "title", minWidth: 200 },
  { label: "分类", prop: "category", minWidth: 120 },
  { label: "状态", prop: "status", width: 100, slot: "status" },
  { label: "排序", prop: "sort", width: 80 },
  { label: "创建时间", prop: "createdAt", minWidth: 170 },
  { label: "操作", fixed: "right", width: 160, slot: "operation" }
];

const handleAdd = () => {
  dialogTitle.value = "新增文章";
  formData.id = undefined;
  formData.title = "";
  formData.category = "";
  formData.status = "0";
  formData.content = "";
  formData.sort = 0;
  formRef.value?.resetFields();
  dialogVisible.value = true;
};

const handleEdit = (row: ArticleInfo) => {
  dialogTitle.value = "编辑文章";
  Object.assign(formData, row);
  dialogVisible.value = true;
};

// 删除走确认弹窗；失败消息由拦截器/else 分支原样提示
const handleDelete = (row: ArticleInfo) => {
  ElMessageBox.confirm(`确定删除文章 "${row.title}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    const res = await deleteArticle(row.id);
    if (res.code === 200) {
      message("删除成功", { type: "success" });
      fetchData();
    } else {
      message(res.message, { type: "error" });
    }
  });
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async valid => {
    if (!valid) return;
    submitting.value = true;
    try {
      const payload = {
        title: formData.title,
        category: formData.category,
        status: formData.status,
        content: formData.content,
        sort: formData.sort
      };
      const res = formData.id
        ? await updateArticle(formData.id, payload)
        : await createArticle(payload);
      if (res.code === 200) {
        message(formData.id ? "修改成功" : "添加成功", { type: "success" });
        dialogVisible.value = false;
        fetchData();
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
  status.value = "";
  currentPage.value = 1;
  fetchData();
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

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
