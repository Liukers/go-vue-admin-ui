<template>
  <div class="main">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="font-medium">服务监控</span>
          <el-button
            type="primary"
            :icon="useRenderIcon(Refresh)"
            :loading="loading"
            @click="fetchMonitor"
          >
            刷新
          </el-button>
        </div>
      </template>

      <!-- 第一行：机器资源概览 -->
      <el-row v-loading="loading" :gutter="16">
        <el-col :span="6">
          <!-- 内层用带边框的 div 而非嵌套 el-card，避免卡片套卡片的厚重感 -->
          <div class="stat-card">
            <div class="stat-label">CPU</div>
            <el-progress
              type="circle"
              :percentage="roundPercent(info.cpuPercent)"
              :stroke-width="10"
            />
            <div class="stat-detail">{{ info.cpuCores || "-" }} 核</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">内存</div>
            <el-progress
              type="circle"
              :percentage="roundPercent(info.memPercent)"
              :stroke-width="10"
              color="#e6a23c"
            />
            <div class="stat-detail">
              {{ formatMB(info.memUsed) }} / {{ formatMB(info.memTotal) }}
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">磁盘</div>
            <el-progress
              type="circle"
              :percentage="roundPercent(info.diskPercent)"
              :stroke-width="10"
              color="#909399"
            />
            <div class="stat-detail">
              {{ formatMB(info.diskUsed) }} / {{ formatMB(info.diskTotal) }}
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card env-card">
            <div class="stat-label">运行环境</div>
            <el-descriptions :column="1" size="small">
              <el-descriptions-item label="Go 版本">
                {{ info.goVersion || "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="操作系统">
                {{ info.os || "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="主机名">
                {{ info.hostName || "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="Goroutine">
                {{ info.goroutines || "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="已运行">
                {{ formatUptime(info.uptimeSeconds) }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-col>
      </el-row>

      <!-- 第二行：运行时与进程明细 -->
      <el-row :gutter="16" class="stat-row">
        <el-col :span="6">
          <div class="stat-card env-card">
            <div class="stat-label">Go 运行时</div>
            <el-descriptions :column="1" size="small">
              <el-descriptions-item label="堆内存">
                {{ formatMB(info.goRuntime?.heapAllocMB) }} /
                {{ formatMB(info.goRuntime?.heapSysMB) }}
              </el-descriptions-item>
              <el-descriptions-item label="GC 次数">
                {{ info.goRuntime?.numGC ?? "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="GC 累计暂停">
                {{ formatMs(info.goRuntime?.pauseTotalMs) }}
              </el-descriptions-item>
              <el-descriptions-item label="最大线程数">
                {{ info.goRuntime?.maxProcs || "-" }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card env-card">
            <div class="stat-label">数据库连接池</div>
            <el-descriptions :column="1" size="small">
              <el-descriptions-item label="打开 / 上限">
                {{ info.dbPool?.openConnections ?? "-" }} /
                {{ info.dbPool?.maxOpen ? info.dbPool.maxOpen : "无限制" }}
              </el-descriptions-item>
              <el-descriptions-item label="在用 / 空闲">
                {{ info.dbPool?.inUse ?? "-" }} /
                {{ info.dbPool?.idle ?? "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="累计等待">
                {{ info.dbPool?.waitCount ?? "-" }}
              </el-descriptions-item>
            </el-descriptions>
            <!-- 在用占打开连接的比例，直观看出池压力 -->
            <el-progress
              :percentage="dbPoolUsage"
              :stroke-width="8"
              color="#67c23a"
            />
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card env-card">
            <div class="stat-label">负载与网络</div>
            <el-descriptions :column="1" size="small">
              <!-- Windows 下负载恒 0 属正常，原样展示 -->
              <el-descriptions-item label="负载 1/5/15 分">
                {{ formatLoad(info.load1) }} / {{ formatLoad(info.load5) }} /
                {{ formatLoad(info.load15) }}
              </el-descriptions-item>
              <!-- 开机累计收发，非速率 -->
              <el-descriptions-item label="网络累计发送">
                {{ formatMB(info.netBytesSentMB) }}
              </el-descriptions-item>
              <el-descriptions-item label="网络累计接收">
                {{ formatMB(info.netBytesRecvMB) }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card env-card">
            <div class="stat-label">进程</div>
            <el-descriptions :column="1" size="small">
              <el-descriptions-item label="PID">
                {{ info.process?.pid || "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="线程数">
                {{ info.process?.threads || "-" }}
              </el-descriptions-item>
              <el-descriptions-item label="RSS 内存">
                {{ formatMB(info.process?.rssMB) }}
              </el-descriptions-item>
              <!-- openFDs 仅 Linux 采集，Windows 恒 0 属正常 -->
              <el-descriptions-item label="打开文件数">
                {{ info.process?.openFDs || "-" }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-col>
      </el-row>

      <!-- 多磁盘挂载点明细 -->
      <el-divider content-position="left">磁盘挂载点</el-divider>
      <el-table :data="info.disks ?? []" border stripe>
        <el-table-column prop="device" label="设备" min-width="140" />
        <el-table-column prop="mountPoint" label="挂载点" min-width="140" />
        <el-table-column prop="fsType" label="文件系统" width="110" />
        <el-table-column label="总量" width="120">
          <template #default="{ row }">{{ formatMB(row.totalMB) }}</template>
        </el-table-column>
        <el-table-column label="已用" width="120">
          <template #default="{ row }">{{ formatMB(row.usedMB) }}</template>
        </el-table-column>
        <el-table-column label="使用率" min-width="180">
          <template #default="{ row }">
            <el-progress
              :percentage="roundPercent(row.usedPercent)"
              :stroke-width="10"
            />
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="无磁盘挂载信息" />
        </template>
      </el-table>

      <div class="monitor-notice">
        数据为手动刷新的瞬时快照（网络收发为开机累计值，非速率）。如需自动轮询，可自行加
        setInterval 并在 onUnmounted 中 clearInterval
        清理，避免页面销毁后继续请求。
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { getServerMonitor, type ServerMonitorInfo } from "@/api/system";
import Refresh from "~icons/ep/refresh";

defineOptions({ name: "SystemMonitor" });

const loading = ref(false);
const info = reactive<ServerMonitorInfo>({
  cpuPercent: 0,
  cpuCores: 0,
  memTotal: 0,
  memUsed: 0,
  memPercent: 0,
  diskTotal: 0,
  diskUsed: 0,
  diskPercent: 0,
  goroutines: 0,
  goVersion: "",
  os: "",
  hostName: "",
  uptimeSeconds: 0,
  bootTime: "",
  load1: 0,
  load5: 0,
  load15: 0,
  netBytesSentMB: 0,
  netBytesRecvMB: 0
});

// 采集失败的单项后端返回 0，这里原样展示即可
const fetchMonitor = async () => {
  loading.value = true;
  try {
    const res = await getServerMonitor();
    if (res.code === 200) {
      Object.assign(info, res.data);
    } else {
      message(res.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    loading.value = false;
  }
};

const roundPercent = (v: number) => Math.round(v || 0);

// MB → 保留一位小数的 GB（小于 1GB 时直接显示 MB）；0/undefined 兜底 "-"
const formatMB = (mb: number | undefined) => {
  if (!mb) return "-";
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`;
};

// 负载均值保留两位小数
const formatLoad = (v: number | undefined) => (v ?? 0).toFixed(2);

// GC 暂停毫秒 → 秒（超过 1s 时更易读）
const formatMs = (ms: number | undefined) => {
  if (!ms) return "-";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`;
};

// 秒 → X天X小时X分
const formatUptime = (seconds: number) => {
  if (!seconds) return "-";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${d > 0 ? d + "天" : ""}${h > 0 ? h + "小时" : ""}${m}分`;
};

// 连接池在用占打开的比例
const dbPoolUsage = computed(() => {
  const pool = info.dbPool;
  if (!pool?.openConnections) return 0;
  return roundPercent((pool.inUse / pool.openConnections) * 100);
});

onMounted(() => {
  fetchMonitor();
});
</script>

<style scoped>
/* 卡片头结构与在线用户等列表页一致：标题居左、工具按钮居右 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-row {
  margin-top: 16px;
}

.stat-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
  justify-content: center;
  min-height: 220px;
  padding: 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}

.env-card {
  align-items: stretch;
  justify-content: flex-start;
}

.stat-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.stat-detail {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 与系统设置页 notice 块同款样式 */
.monitor-notice {
  padding: 12px 16px;
  margin-top: 16px;
  font-size: 12px;
  line-height: 1.8;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border-radius: 6px;
}
</style>
