<template>
  <div class="main">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="font-medium">在线用户</span>
          <el-button :icon="useRenderIcon(Refresh)" @click="fetchData">
            刷新
          </el-button>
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
          :show-overflow-tooltip="col.slot === 'ua'"
        >
          <template #default="{ row }">
            <template v-if="col.slot === 'ua'">
              {{ row.userAgent || "-" }}
            </template>
            <template v-else-if="col.slot === 'operation'">
              <el-button
                v-perms="'system:online:kick'"
                link
                type="danger"
                :icon="useRenderIcon(SwitchButton)"
                @click="handleKick(row)"
              >
                踢下线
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
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { message } from "@/utils/message";
import { useCrudPage } from "@/hooks/useCrudPage";
import {
  getOnlineUserList,
  kickOnlineUser,
  type SystemLoginSession
} from "@/api/system";
import { ElMessageBox } from "element-plus";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import Refresh from "~icons/ep/refresh";
import SwitchButton from "~icons/ep/switch-button";

defineOptions({ name: "SystemOnline" });

const {
  loading,
  dataList,
  total,
  currentPage,
  pageSize,
  fetchData,
  handleSizeChange,
  handleCurrentChange
} = useCrudPage<SystemLoginSession>({
  fetchApi: getOnlineUserList
});

const columns = [
  { label: "ID", prop: "id", width: 80 },
  { label: "用户名", prop: "username", minWidth: 120 },
  { label: "IP地址", prop: "ip", minWidth: 130 },
  { label: "浏览器UA", prop: "userAgent", minWidth: 220, slot: "ua" },
  { label: "登录时间", prop: "loginTime", minWidth: 170 },
  { label: "过期时间", prop: "expiresAt", minWidth: 170 },
  { label: "操作", fixed: "right", width: 120, slot: "operation" }
];

const handleKick = (row: SystemLoginSession) => {
  ElMessageBox.confirm(
    `确定将用户 "${row.username}" 踢下线吗？踢下线后该用户所有登录状态将立即失效。`,
    "提示",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  ).then(async () => {
    const res = await kickOnlineUser(row.id);
    if (res.code === 200) {
      message("已踢下线", { type: "success" });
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
  align-items: center;
  justify-content: space-between;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
