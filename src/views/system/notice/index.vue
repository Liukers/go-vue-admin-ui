<template>
  <div class="main">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="font-medium">通知公告</span>
          <div class="header-buttons">
            <el-form :inline="true" class="search-form">
              <el-form-item>
                <el-input
                  v-model="keyword"
                  placeholder="公告标题"
                  clearable
                  style="width: 180px"
                  @keyup.enter="handleSearch"
                />
              </el-form-item>
              <el-form-item>
                <el-select
                  v-model="status"
                  placeholder="全部状态"
                  clearable
                  style="width: 130px"
                >
                  <el-option label="草稿" :value="1" />
                  <el-option label="已发布" :value="2" />
                  <el-option label="已下线" :value="3" />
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
              v-perms="'system:notice:add'"
              type="primary"
              :icon="useRenderIcon(AddFill)"
              @click="handleAdd"
            >
              新增公告
            </el-button>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="dataList" border stripe>
        <el-table-column
          prop="title"
          label="标题"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="noticeStatusTag(row.status)">
              {{ noticeStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" min-width="170">
          <template #default="{ row }">{{ row.publishedAt || "-" }}</template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" min-width="170" />
        <el-table-column label="操作" fixed="right" width="290">
          <template #default="{ row }">
            <el-button
              v-perms="'system:notice:publish'"
              link
              :type="row.status === 2 ? 'warning' : 'success'"
              @click="handlePublishState(row)"
            >
              {{ row.status === 2 ? "下线" : "发布" }}
            </el-button>
            <el-button
              v-perms="'system:notice:edit'"
              link
              type="primary"
              :disabled="row.status === 2"
              @click="handleEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              v-perms="'system:notice:delete'"
              link
              type="danger"
              :disabled="row.status === 2"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无公告" />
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
          <el-form-item label="标题" prop="title">
            <el-input
              v-model="formData.title"
              maxlength="200"
              show-word-limit
              placeholder="请输入公告标题"
            />
          </el-form-item>
          <el-form-item label="正文" prop="content">
            <el-input
              v-model="formData.content"
              type="textarea"
              :rows="10"
              maxlength="10000"
              show-word-limit
              placeholder="请输入纯文本公告正文"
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
import { reactive, ref } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useCrudPage } from "@/hooks/useCrudPage";
import {
  createNotice,
  deleteNotice,
  getNoticeList,
  offlineNotice,
  publishNotice,
  updateNotice,
  type NoticeInfo
} from "@/api/notice";
import { noticeStatusTag, noticeStatusText } from "./utils";
import { ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import AddFill from "~icons/ri/add-circle-line";
import Search from "~icons/ep/search";
import Refresh from "~icons/ep/refresh";

defineOptions({ name: "SystemNotice" });

const keyword = ref("");
const status = ref<number>();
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
} = useCrudPage<NoticeInfo>({
  fetchApi: getNoticeList,
  buildParams: () => ({
    keyword: keyword.value || undefined,
    status: status.value
  }),
  showFetchError: true
});

const formRef = ref<FormInstance>();
const submitting = ref(false);
const formData = reactive({
  id: undefined as number | undefined,
  title: "",
  content: ""
});
const rules: FormRules = {
  title: [{ required: true, message: "请输入公告标题", trigger: "blur" }],
  content: [{ required: true, message: "请输入公告正文", trigger: "blur" }]
};

const handleAdd = () => {
  dialogTitle.value = "新增公告";
  Object.assign(formData, { id: undefined, title: "", content: "" });
  formRef.value?.resetFields();
  dialogVisible.value = true;
};

const handleEdit = (row: NoticeInfo) => {
  if (row.status === 2) return;
  dialogTitle.value = "编辑公告";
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
        title: formData.title.trim(),
        content: formData.content.trim()
      };
      const res = formData.id
        ? await updateNotice(formData.id, payload)
        : await createNotice(payload);
      if (res.code === 200) {
        message(formData.id ? "修改成功" : "创建成功", { type: "success" });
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

const handlePublishState = async (row: NoticeInfo) => {
  const publish = row.status !== 2;
  try {
    await ElMessageBox.confirm(
      publish
        ? `确定发布公告“${row.title}”吗？`
        : `确定下线公告“${row.title}”吗？`,
      publish ? "发布公告" : "下线公告",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning"
      }
    );
  } catch {
    return;
  }
  const res = publish
    ? await publishNotice(row.id)
    : await offlineNotice(row.id);
  if (res.code === 200) {
    message(publish ? "发布成功" : "下线成功", { type: "success" });
    fetchData();
  } else {
    message(res.message, { type: "error" });
  }
};

const handleDelete = async (row: NoticeInfo) => {
  if (row.status === 2) return;
  try {
    await ElMessageBox.confirm(`确定删除公告“${row.title}”吗？`, "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    });
  } catch {
    return;
  }
  const res = await deleteNotice(row.id);
  if (res.code === 200) {
    message("删除成功", { type: "success" });
    fetchData();
  } else {
    message(res.message, { type: "error" });
  }
};

const handleReset = () => {
  keyword.value = "";
  status.value = undefined;
  currentPage.value = 1;
  fetchData();
};
</script>

<style scoped>
.card-header,
.header-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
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
