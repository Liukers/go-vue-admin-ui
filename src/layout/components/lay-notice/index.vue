<template>
  <el-dropdown
    trigger="click"
    placement="bottom-end"
    @visible-change="handleVisible"
  >
    <span class="dropdown-badge navbar-bg-hover select-none">
      <el-badge :value="unreadCount || ''" :max="99">
        <span class="header-notice-icon">
          <IconifyIconOffline :icon="BellIcon" />
        </span>
      </el-badge>
    </span>
    <template #dropdown>
      <el-dropdown-menu>
        <div class="notice-panel">
          <div class="notice-header">
            <span class="notice-title">公告</span>
            <el-button
              link
              type="primary"
              :disabled="unreadCount === 0"
              @click="handleReadAll"
            >
              全部已读
            </el-button>
          </div>
          <el-scrollbar v-loading="listLoading" max-height="360px">
            <div v-if="messages.length" class="notice-list">
              <div
                v-for="item in messages"
                :key="item.id"
                class="notice-item"
                @click="openMessage(item)"
              >
                <div class="notice-item-title">
                  <span class="notice-item-title-text">{{ item.title }}</span>
                  <el-tag v-if="!item.read" type="danger" size="small"
                    >未读</el-tag
                  >
                  <el-tag v-else type="info" size="small">已读</el-tag>
                </div>
                <div class="notice-item-content">{{ item.content }}</div>
                <div class="notice-item-time">
                  {{ formatNoticeTime(item.publishedAt) }}
                </div>
              </div>
            </div>
            <el-empty v-else description="暂无公告" :image-size="60" />
          </el-scrollbar>
          <div class="notice-footer">
            <el-button link :loading="listLoading" @click="fetchMessages"
              >刷新</el-button
            >
          </div>
        </div>
      </el-dropdown-menu>
    </template>
  </el-dropdown>

  <el-dialog
    v-model="detailVisible"
    :title="currentMessage?.title"
    width="560px"
  >
    <div class="notice-detail-content">{{ currentMessage?.content }}</div>
    <div class="notice-detail-time">
      发布时间：{{ formatNoticeTime(currentMessage?.publishedAt ?? null) }}
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { message } from "@/utils/message";
import {
  getMessages,
  getUnreadCount,
  markAllMessagesRead,
  markMessageRead,
  type NoticeMessage
} from "@/api/notice";
import { formatNoticeTime } from "@/views/system/notice/utils";
import { createNoticePoller } from "./polling";
import BellIcon from "~icons/ep/bell";

defineOptions({ name: "LayNotice" });

const unreadCount = ref(0);
const messages = ref<NoticeMessage[]>([]);
const countLoading = ref(false);
const listLoading = ref(false);
const detailVisible = ref(false);
const currentMessage = ref<NoticeMessage>();

const fetchUnreadCount = async () => {
  if (countLoading.value) return;
  countLoading.value = true;
  try {
    const res = await getUnreadCount();
    if (res.code === 200) unreadCount.value = res.data.count;
  } catch {
    // 轮询失败保留上次数量，避免未读状态被错误清空
  } finally {
    countLoading.value = false;
  }
};

const fetchMessages = async () => {
  if (listLoading.value) return;
  listLoading.value = true;
  try {
    const res = await getMessages({ page: 1, pageSize: 20 });
    if (res.code === 200) {
      messages.value = res.data.list ?? [];
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    listLoading.value = false;
  }
};

const openMessage = async (item: NoticeMessage) => {
  currentMessage.value = item;
  detailVisible.value = true;
  if (item.read) return;
  const res = await markMessageRead(item.id);
  if (res.code === 200) {
    item.read = true;
    item.readAt = new Date().toISOString();
    fetchUnreadCount();
  } else {
    message(res.message, { type: "error" });
  }
};

const handleReadAll = async () => {
  if (unreadCount.value === 0) return;
  const res = await markAllMessagesRead();
  if (res.code === 200) {
    messages.value.forEach(item => {
      item.read = true;
    });
    unreadCount.value = 0;
    message("已全部标记为已读", { type: "success" });
  } else {
    message(res.message, { type: "error" });
  }
};

const handleVisible = (visible: boolean) => {
  if (visible) fetchMessages();
};

const poller = createNoticePoller(fetchUnreadCount);
const handleVisibility = () => {
  if (document.hidden) {
    poller.stop();
  } else {
    poller.start();
  }
};

onMounted(() => {
  poller.start();
  document.addEventListener("visibilitychange", handleVisibility);
});

onUnmounted(() => {
  poller.stop();
  document.removeEventListener("visibilitychange", handleVisibility);
});
</script>

<style lang="scss" scoped>
.dropdown-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 48px;
  cursor: pointer;

  .header-notice-icon {
    font-size: 18px;
  }
}

.notice-panel {
  width: 360px;
  padding: 8px 16px;
}

.notice-header,
.notice-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.notice-header {
  padding: 4px 0 8px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.notice-title {
  font-size: 15px;
  font-weight: 600;
}

.notice-item {
  padding: 12px 0;
  cursor: pointer;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.notice-item-title {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.notice-item-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
  white-space: nowrap;
}

.notice-item-content {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
  -webkit-box-orient: vertical;
}

.notice-item-time,
.notice-detail-time {
  margin-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.notice-detail-content {
  max-height: 50vh;
  overflow-y: auto;
  line-height: 1.8;
  word-break: break-word;
  white-space: pre-wrap;
}

.notice-footer {
  justify-content: flex-end;
}
</style>
