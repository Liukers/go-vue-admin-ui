<template>
  <div class="main">
    <el-card v-loading="loading" shadow="never">
      <div class="tabs-wrapper">
        <el-tabs v-model="activeTab" @tab-change="handleTabChange">
          <el-tab-pane label="常用设置" name="common">
            <div class="setting-body">
              <el-divider content-position="left">日志审计</el-divider>
              <el-form label-width="180px" class="setting-form">
                <el-form-item label="操作日志记录">
                  <el-switch
                    v-model="commonForm.enableOperationLog"
                    :active-value="1"
                    :inactive-value="2"
                    active-text="开启"
                    inactive-text="关闭"
                  />
                  <div class="form-tip">
                    开启后系统将记录所有用户的操作行为，包括请求路径、请求参数、响应数据等
                  </div>
                </el-form-item>
                <el-form-item label="登录日志记录">
                  <el-switch
                    v-model="commonForm.enableLoginLog"
                    :active-value="1"
                    :inactive-value="2"
                    active-text="开启"
                    inactive-text="关闭"
                  />
                  <div class="form-tip">
                    开启后系统将记录所有用户的登录行为，包括登录时间、IP地址、浏览器信息等
                  </div>
                </el-form-item>
                <el-form-item v-if="commonForm.updatedAt" label="最后更新时间">
                  <span class="text-muted">{{ commonForm.updatedAt }}</span>
                </el-form-item>
              </el-form>

              <el-divider content-position="left">登录安全</el-divider>
              <el-form label-width="180px" class="setting-form">
                <el-form-item label="失败锁定阈值">
                  <el-input-number
                    v-model="commonForm.maxRetry"
                    :min="1"
                    :max="10"
                  />
                  <div class="form-tip">
                    连续登录失败达到此次数后锁定账号（1-10 次）
                  </div>
                </el-form-item>
                <el-form-item label="锁定时长">
                  <el-input-number
                    v-model="commonForm.lockMinutes"
                    :min="1"
                    :max="1440"
                  />
                  <div class="form-tip">
                    账号锁定后自动解锁的等待分钟数（1-1440）
                  </div>
                </el-form-item>
                <el-form-item label="登录 IP 白名单">
                  <el-input
                    v-model="commonForm.ipWhitelist"
                    type="textarea"
                    :rows="2"
                    placeholder="每行一个 IP 或 CIDR，留空表示不限制"
                  />
                  <div class="form-tip">
                    例如 127.0.0.1、192.168.1.0/24、::1；仅名单内地址可登录
                  </div>
                </el-form-item>
                <el-form-item label="登录 IP 黑名单">
                  <el-input
                    v-model="commonForm.ipBlacklist"
                    type="textarea"
                    :rows="2"
                    placeholder="每行一个 IP 或 CIDR，留空表示不限制"
                  />
                  <div class="form-tip">优先级高于白名单，命中后拒绝登录</div>
                </el-form-item>
              </el-form>

              <el-divider content-position="left">验证码</el-divider>
              <el-form label-width="180px" class="setting-form">
                <el-form-item label="验证码位数">
                  <el-input-number
                    v-model="commonForm.captchaLength"
                    :min="4"
                    :max="8"
                  />
                  <div class="form-tip">验证码的位数（4-8 位）</div>
                </el-form-item>
                <el-form-item label="有效期">
                  <el-input-number
                    v-model="commonForm.captchaTtlMinutes"
                    :min="1"
                    :max="60"
                  />
                  <div class="form-tip">验证码的有效分钟数（1-60）</div>
                </el-form-item>
              </el-form>

              <el-divider content-position="left">文件上传</el-divider>
              <el-form label-width="180px" class="setting-form">
                <el-form-item label="大小上限">
                  <el-input-number
                    v-model="commonForm.uploadMaxSizeMB"
                    :min="1"
                    :max="100"
                  />
                  <div class="form-tip">单个文件大小上限，单位 MB（1-100）</div>
                </el-form-item>
                <el-form-item label="允许类型">
                  <el-checkbox-group v-model="commonForm.uploadAllowedExts">
                    <el-checkbox value="jpg">jpg</el-checkbox>
                    <el-checkbox value="jpeg">jpeg</el-checkbox>
                    <el-checkbox value="png">png</el-checkbox>
                    <el-checkbox value="webp">webp</el-checkbox>
                  </el-checkbox-group>
                </el-form-item>
              </el-form>

              <el-divider content-position="left">访问限流</el-divider>
              <el-form label-width="180px" class="setting-form">
                <el-form-item label="登录接口阈值">
                  <el-input-number
                    v-model="commonForm.rateLimitLogin"
                    :min="1"
                    :max="100"
                  />
                  <div class="form-tip">
                    登录接口每分钟允许的请求次数（1-100）
                  </div>
                </el-form-item>
                <el-form-item label="验证码接口阈值">
                  <el-input-number
                    v-model="commonForm.rateLimitCaptcha"
                    :min="1"
                    :max="100"
                  />
                  <div class="form-tip">
                    验证码接口每分钟允许的请求次数（1-100）
                  </div>
                </el-form-item>
              </el-form>

              <el-divider content-position="left">日志保留</el-divider>
              <el-form label-width="180px" class="setting-form">
                <el-form-item label="日志保留天数">
                  <el-input-number
                    v-model="commonForm.logRetentionDays"
                    :min="1"
                    :max="365"
                  />
                  <div class="form-tip">
                    操作/登录日志的保留天数，超期自动清理（1-365）
                  </div>
                </el-form-item>
              </el-form>

              <div class="save-bar">
                <el-button
                  v-perms="'system:setting:edit'"
                  type="primary"
                  :icon="useRenderIcon(CircleCheck)"
                  :loading="saving"
                  @click="handleSave"
                >
                  保存设置
                </el-button>
              </div>

              <div class="setting-notice">
                <h4>说明</h4>
                <ul>
                  <li>所有配置保存后立即生效，无需重启服务</li>
                  <li>
                    关闭日志功能后，相关的操作日志和登录日志菜单将自动隐藏（保存后刷新页面或点击「刷新菜单」更新侧边栏）
                  </li>
                  <li>
                    开启日志功能会增加数据库存储压力，建议配合「日志保留天数」定期清理
                  </li>
                  <li>
                    「高级配置」标签页面向二次开发：可维护自定义键值对，业务代码通过
                    /configs/key/:key 接口读取
                  </li>
                </ul>
              </div>
            </div>
          </el-tab-pane>
          <!-- 高级配置 Tab 依赖 system:config:view 权限，无权限角色直接隐藏 -->
          <el-tab-pane
            v-if="hasConfigView"
            label="高级配置"
            name="advanced"
            lazy
          >
            <ConfigTable ref="configTableRef" />
          </el-tab-pane>
        </el-tabs>
        <el-button
          class="refresh-btn"
          :icon="useRenderIcon(Refresh)"
          :loading="refreshing"
          @click="handleRefreshMenu"
        >
          刷新菜单
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { message } from "@/utils/message";
import {
  getSystemSetting,
  updateSystemSetting,
  getConfigValues,
  updateConfigByKey
} from "@/api/system";
import ConfigTable from "./components/ConfigTable.vue";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { initRouter } from "@/router/utils";
import { hasPerms } from "@/utils/auth";
import { storageLocal } from "@pureadmin/utils";
import CircleCheck from "~icons/ep/circle-check";
import Refresh from "~icons/ep/refresh";

defineOptions({
  name: "SystemSetting"
});

const activeTab = ref("common");
const loading = ref(false);
const saving = ref(false);
const refreshing = ref(false);
const hasConfigView = hasPerms("system:config:view");
const configTableRef = ref<{ refresh: () => void }>();

// 两个 Tab 都会改配置：切回「常用设置」重新拉取、切到「高级配置」触发表格刷新，
// 避免一边修改后被另一边的旧数据覆盖（lazy 首次激活时 ref 未挂载，由表格自行加载）
const handleTabChange = (name: string | number) => {
  if (name === "common") {
    fetchSetting();
  } else if (name === "advanced") {
    configTableRef.value?.refresh();
  }
};

// 可视化表单项与后端配置键的映射（值均为字符串存储）
const CONFIG_KEYS = {
  maxRetry: "sys.login.maxRetry",
  lockMinutes: "sys.login.lockMinutes",
  ipWhitelist: "sys.login.ipWhitelist",
  ipBlacklist: "sys.login.ipBlacklist",
  captchaLength: "sys.captcha.length",
  captchaTtlMinutes: "sys.captcha.ttlMinutes",
  uploadMaxSizeMB: "sys.upload.maxSizeMB",
  uploadAllowedExts: "sys.upload.allowedExts",
  rateLimitLogin: "sys.rateLimit.login",
  rateLimitCaptcha: "sys.rateLimit.captcha",
  logRetentionDays: "sys.log.retentionDays"
} as const;

// 默认值与后端配置种子保持一致，仅在接口缺键/解析失败时兜底
const commonForm = reactive({
  enableOperationLog: 2,
  enableLoginLog: 2,
  updatedAt: "",
  maxRetry: 5,
  lockMinutes: 30,
  ipWhitelist: "",
  ipBlacklist: "",
  captchaLength: 4,
  captchaTtlMinutes: 5,
  uploadMaxSizeMB: 2,
  uploadAllowedExts: ["jpg", "jpeg", "png", "webp"],
  rateLimitLogin: 5,
  rateLimitCaptcha: 20,
  logRetentionDays: 30
});

// 配置值是字符串存储，回显时 Number 解析，缺失/解析失败回退默认值
const toNum = (v: string | undefined, def: number) => {
  if (v === undefined || v === "") return def;
  const n = Number(v);
  return Number.isNaN(n) ? def : n;
};

const fetchSetting = async () => {
  loading.value = true;
  try {
    // 一次批量读 11 个配置键 + 原有 /settings 两个开关
    const [settingRes, valuesRes] = await Promise.all([
      getSystemSetting(),
      getConfigValues(Object.values(CONFIG_KEYS))
    ]);
    if (settingRes.code === 200) {
      commonForm.enableOperationLog = settingRes.data.enableOperationLog;
      commonForm.enableLoginLog = settingRes.data.enableLoginLog;
      // 过滤 Go 零值时间（0001-01-01），老数据无更新时间时不显示
      const t = settingRes.data.updatedAt;
      commonForm.updatedAt = t && !t.startsWith("0001") ? t : "";
    } else {
      message(settingRes.message, { type: "error" });
    }
    if (valuesRes.code === 200) {
      const map = new Map(
        (valuesRes.data ?? []).map(i => [i.configKey, i.configValue])
      );
      commonForm.maxRetry = toNum(map.get(CONFIG_KEYS.maxRetry), 5);
      commonForm.lockMinutes = toNum(map.get(CONFIG_KEYS.lockMinutes), 30);
      commonForm.ipWhitelist = map.get(CONFIG_KEYS.ipWhitelist) ?? "";
      commonForm.ipBlacklist = map.get(CONFIG_KEYS.ipBlacklist) ?? "";
      commonForm.captchaLength = toNum(map.get(CONFIG_KEYS.captchaLength), 4);
      commonForm.captchaTtlMinutes = toNum(
        map.get(CONFIG_KEYS.captchaTtlMinutes),
        5
      );
      commonForm.uploadMaxSizeMB = toNum(
        map.get(CONFIG_KEYS.uploadMaxSizeMB),
        2
      );
      commonForm.rateLimitLogin = toNum(map.get(CONFIG_KEYS.rateLimitLogin), 5);
      commonForm.rateLimitCaptcha = toNum(
        map.get(CONFIG_KEYS.rateLimitCaptcha),
        20
      );
      commonForm.logRetentionDays = toNum(
        map.get(CONFIG_KEYS.logRetentionDays),
        30
      );
      // 允许类型按逗号拼接存储，缺失时保留默认全选
      const exts = map.get(CONFIG_KEYS.uploadAllowedExts);
      if (exts !== undefined) {
        commonForm.uploadAllowedExts = exts.split(",").filter(Boolean);
      }
    } else {
      message(valuesRes.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示，catch 兜底防 unhandledrejection
  } finally {
    loading.value = false;
  }
};

const handleSave = async () => {
  if (commonForm.uploadAllowedExts.length === 0) {
    message("请至少选择一种允许的上传类型", { type: "warning" });
    return;
  }
  saving.value = true;
  try {
    // 开关走 /settings，其余 11 个键逐键写入（值统一 String() 转换）；
    // 并发提交，任一失败都收集起来并指出具体失败的键
    const tasks: {
      label: string;
      run: () => Promise<{ code: number; message: string }>;
    }[] = [
      {
        label: "日志开关",
        run: () =>
          updateSystemSetting({
            enableOperationLog: commonForm.enableOperationLog,
            enableLoginLog: commonForm.enableLoginLog
          })
      },
      {
        label: CONFIG_KEYS.maxRetry,
        run: () =>
          updateConfigByKey(CONFIG_KEYS.maxRetry, String(commonForm.maxRetry))
      },
      {
        label: CONFIG_KEYS.lockMinutes,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.lockMinutes,
            String(commonForm.lockMinutes)
          )
      },
      {
        label: CONFIG_KEYS.ipWhitelist,
        run: () =>
          updateConfigByKey(CONFIG_KEYS.ipWhitelist, commonForm.ipWhitelist)
      },
      {
        label: CONFIG_KEYS.ipBlacklist,
        run: () =>
          updateConfigByKey(CONFIG_KEYS.ipBlacklist, commonForm.ipBlacklist)
      },
      {
        label: CONFIG_KEYS.captchaLength,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.captchaLength,
            String(commonForm.captchaLength)
          )
      },
      {
        label: CONFIG_KEYS.captchaTtlMinutes,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.captchaTtlMinutes,
            String(commonForm.captchaTtlMinutes)
          )
      },
      {
        label: CONFIG_KEYS.uploadMaxSizeMB,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.uploadMaxSizeMB,
            String(commonForm.uploadMaxSizeMB)
          )
      },
      {
        label: CONFIG_KEYS.uploadAllowedExts,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.uploadAllowedExts,
            commonForm.uploadAllowedExts.join(",")
          )
      },
      {
        label: CONFIG_KEYS.rateLimitLogin,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.rateLimitLogin,
            String(commonForm.rateLimitLogin)
          )
      },
      {
        label: CONFIG_KEYS.rateLimitCaptcha,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.rateLimitCaptcha,
            String(commonForm.rateLimitCaptcha)
          )
      },
      {
        label: CONFIG_KEYS.logRetentionDays,
        run: () =>
          updateConfigByKey(
            CONFIG_KEYS.logRetentionDays,
            String(commonForm.logRetentionDays)
          )
      }
    ];
    const results = await Promise.all(
      tasks.map(t =>
        t
          .run()
          .then(r => ({ ...r, label: t.label }))
          .catch(() => ({ code: -1, message: "网络错误", label: t.label }))
      )
    );
    const failed = results.filter(r => r.code !== 200);
    // 只要日志开关任务成功，后端日志菜单显隐就已变化，即使其他键失败也要清掉旧路由缓存
    if (results[0]?.code === 200) {
      storageLocal().removeItem("async-routes");
    }
    if (failed.length === 0) {
      message("保存成功，请刷新页面以更新菜单", { type: "success" });
      fetchSetting();
    } else {
      message(
        `部分配置保存失败：${failed.map(f => f.label).join("、")}（${failed[0].message}）`,
        { type: "error" }
      );
    }
  } finally {
    saving.value = false;
  }
};

const handleRefreshMenu = async () => {
  refreshing.value = true;
  try {
    // 清除路由缓存
    storageLocal().removeItem("async-routes");
    await initRouter();
    message("菜单已刷新", { type: "success" });
  } catch (error) {
    message("刷新菜单失败，请稍后重试", { type: "error" });
  } finally {
    refreshing.value = false;
  }
};

onMounted(() => {
  fetchSetting();
});
</script>

<style scoped>
/* 刷新菜单按钮浮在 Tab 栏右侧（原卡片头标题行已移除，页名由面包屑/标签页承担） */
.tabs-wrapper {
  position: relative;
}

.refresh-btn {
  position: absolute;
  top: 0;
  right: 0;
}

.setting-body {
  padding-top: 4px;
}

.setting-form {
  max-width: 640px;
}

.form-tip {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

/* 行内提示（紧跟数字输入框/复选组）与控件留出间距，块级提示（开关下方）不受影响 */
.el-input-number + .form-tip,
.el-checkbox-group + .form-tip {
  margin-top: 0;
  margin-left: 10px;
}

.text-muted {
  color: var(--el-text-color-secondary);
}

.save-bar {
  padding: 4px 0 16px 180px;
}

.setting-notice {
  padding: 16px 20px;
  margin-top: 10px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
}

.setting-notice h4 {
  margin: 0 0 10px;
  font-size: 14px;
  color: var(--el-text-color-primary);
}

.setting-notice ul {
  padding-left: 20px;
  margin: 0;
}

.setting-notice li {
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-secondary);
}
</style>
