import { http } from "@/utils/http";
import { formatToken } from "@/utils/auth";

// ==================== 通用响应类型 ====================
export type Result<T = any> = {
  code: number;
  message: string;
  data: T;
};

export type PageResult<T = any> = {
  code: number;
  message: string;
  data: {
    list: T[];
    total: number;
    page: number;
    pageSize: number;
  };
};

// ==================== 用户管理 ====================
export type UserInfo = {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  email: string;
  phone: string;
  status: number;
  roleId: number;
  role?: RoleInfo;
  roles?: string[];
  perms?: string[];
  lastLoginIp: string;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
  password?: string; // 仅用于创建/更新用户
};

export type LoginResult = {
  // 访问接口使用的 token（登录/刷新响应字段名与前端内部 accessToken 对齐）
  accessToken: string;
  expiresAt: number;
  refreshToken: string;
  refreshExpiresAt: number;
  userInfo: UserInfo;
};

// 登录
export const login = (data: {
  username: string;
  password: string;
  captchaId: string;
  captchaCode: string;
}) => {
  return http.request<Result<LoginResult>>("post", "/v1/system/login", {
    data
  });
};

// 获取验证码
export const getCaptcha = () => {
  return http.request<Result<{ captchaId: string; captchaImg: string }>>(
    "get",
    "/v1/system/captcha"
  );
};

// 登出（需携带 refreshToken，后端会同时拉黑 accessToken 与 refreshToken）
export const logout = (refreshToken: string) => {
  return http.request<Result<null>>(
    "post",
    "/v1/system/logout",
    {},
    {
      headers: { "X-Refresh-Token": refreshToken }
    }
  );
};

// 刷新token（使用 refreshToken 换取新的 accessToken/refreshToken）
export const refreshToken = (refreshTokenStr: string) => {
  return http.request<Result<LoginResult>>(
    "post",
    "/v1/system/refresh-token",
    {},
    { headers: { Authorization: formatToken(refreshTokenStr) } }
  );
};

// 获取当前用户信息
export const getUserInfo = () => {
  return http.request<Result<UserInfo>>("get", "/v1/system/users/info");
};

// 获取用户列表
export const getUserList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: number;
}) => {
  return http.request<PageResult<UserInfo>>("get", "/v1/system/users", {
    params
  });
};

// 创建用户
export const createUser = (data: Partial<UserInfo> & { password: string }) => {
  return http.request<Result<number>>("post", "/v1/system/users", {
    data
  });
};

// 更新用户
export const updateUser = (data: Partial<UserInfo>) => {
  return http.request<Result<null>>("put", `/v1/system/users/${data.id}`, {
    data
  });
};

// 删除用户
export const deleteUser = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/users/${id}`);
};

// 解锁用户（清除锁定状态，后端幂等处理）
export const unlockUser = (id: number) => {
  return http.request<Result<null>>("put", `/v1/system/users/${id}/unlock`);
};

// 批量删除用户（选中含 admin 时后端整体拒绝，错误消息由拦截器/页面原样提示）
export const batchDeleteUsers = (ids: number[]) => {
  return http.request<Result<null>>("delete", "/v1/system/users/batch", {
    data: { ids }
  });
};

// 批量修改用户状态（1启用 2禁用）
export const batchUpdateUserStatus = (ids: number[], status: 1 | 2) => {
  return http.request<Result<null>>("put", "/v1/system/users/batch-status", {
    data: { ids, status }
  });
};

// ==================== 角色管理 ====================
export type RoleInfo = {
  id: number;
  roleName: string;
  roleCode: string;
  description: string;
  status: number;
  sort: number;
  createdAt: string;
  updatedAt: string;
};

// 获取角色列表
export const getRoleList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
}) => {
  return http.request<PageResult<RoleInfo>>("get", "/v1/system/roles", {
    params
  });
};

// 获取角色选项列表（排除超级管理员，用于下拉选择）
export const getRoleOptions = () => {
  return http.request<Result<RoleInfo[]>>("get", "/v1/system/roles/options");
};

// 获取角色详情
export const getRoleDetail = (id: number) => {
  return http.request<Result<RoleInfo>>("get", `/v1/system/roles/${id}`);
};

// 创建角色
export const createRole = (data: Partial<RoleInfo>) => {
  return http.request<Result<number>>("post", "/v1/system/roles", {
    data
  });
};

// 更新角色
export const updateRole = (data: Partial<RoleInfo>) => {
  return http.request<Result<null>>("put", `/v1/system/roles/${data.id}`, {
    data
  });
};

// 删除角色
export const deleteRole = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/roles/${id}`);
};

// 获取角色菜单权限
export const getRoleMenus = (id: number) => {
  return http.request<Result<number[]>>("get", `/v1/system/roles/${id}/menus`);
};

// 设置角色菜单权限
export const setRoleMenus = (data: { roleId: number; menuIds: number[] }) => {
  return http.request<Result<null>>(
    "put",
    `/v1/system/roles/${data.roleId}/menus`,
    {
      data
    }
  );
};

// ==================== 菜单管理 ====================
export type MenuInfo = {
  id: number;
  parentId: number;
  menuName: string;
  menuType: number; // 1目录 2菜单 3按钮
  icon: string;
  path: string;
  component: string;
  perm: string;
  apiPath?: string;
  method?: string;
  sort: number;
  status: number;
  visible: number;
  createdAt: string;
  updatedAt: string;
  children?: MenuInfo[];
};

// 获取菜单列表
export const getMenuList = () => {
  return http.request<Result<MenuInfo[]>>("get", "/v1/system/menus");
};

// 获取菜单树
export const getMenuTree = () => {
  return http.request<Result<MenuInfo[]>>("get", "/v1/system/menus/tree");
};

// 创建菜单
export const createMenu = (data: Partial<MenuInfo>) => {
  return http.request<Result<number>>("post", "/v1/system/menus", {
    data
  });
};

// 更新菜单
export const updateMenu = (data: Partial<MenuInfo>) => {
  return http.request<Result<null>>("put", `/v1/system/menus/${data.id}`, {
    data
  });
};

// 删除菜单
export const deleteMenu = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/menus/${id}`);
};

// 更新当前用户信息（个人中心）
export const updateCurrentUser = (data: {
  nickname?: string;
  avatar?: string;
  phone?: string;
  email?: string;
}) => {
  return http.request<Result<null>>("put", "/v1/system/users/profile", {
    data
  });
};

// 修改当前用户密码（个人中心）
export const updateCurrentUserPassword = (data: {
  oldPassword: string;
  newPassword: string;
}) => {
  return http.request<Result<null>>("put", "/v1/system/users/password", {
    data
  });
};

// ==================== 在线用户 ====================
// 登录会话（一条记录代表一次登录，踢下线即删除该会话）
export type SystemLoginSession = {
  id: number;
  jti: string;
  userId: number;
  username: string;
  ip: string;
  userAgent: string;
  loginTime: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
};

// 获取在线用户（登录会话）列表
export const getOnlineUserList = (params?: {
  page?: number;
  pageSize?: number;
}) => {
  return http.request<PageResult<SystemLoginSession>>(
    "get",
    "/v1/system/online-users",
    { params }
  );
};

// 踢下线（删除登录会话，:id 是会话 id 而非用户 id）
export const kickOnlineUser = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/online-users/${id}`);
};

// ==================== 文件上传 ====================
// 上传文件（multipart 字段名固定为 file）
// Content-Type 置 false 覆盖 http 实例默认的 application/json，
// 让浏览器自动生成 multipart boundary，否则后端无法解析表单
export const uploadFile = (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return http.request<Result<{ url: string }>>("post", "/v1/system/upload", {
    data: formData,
    headers: { "Content-Type": false }
  });
};

// ==================== 参数配置 ====================
export type SystemConfig = {
  id: number;
  configKey: string;
  configValue: string;
  configName: string;
  remark: string;
  // 内置标识（内置参数禁止删除、键名不可修改）
  builtIn: number | boolean;
  createdAt: string;
  updatedAt: string;
};

// 获取参数配置列表
export const getConfigList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
}) => {
  return http.request<PageResult<SystemConfig>>("get", "/v1/system/configs", {
    params
  });
};

// 创建参数配置
export const createConfig = (data: {
  configKey: string;
  configValue: string;
  configName: string;
  remark?: string;
}) => {
  return http.request<Result<null>>("post", "/v1/system/configs", { data });
};

// 更新参数配置
export const updateConfig = (
  id: number,
  data: {
    configKey?: string;
    configValue: string;
    configName: string;
    remark?: string;
  }
) => {
  return http.request<Result<null>>("put", `/v1/system/configs/${id}`, {
    data
  });
};

// 删除参数配置（内置参数后端会拒绝）
export const deleteConfig = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/configs/${id}`);
};

// 按键名获取参数配置（供业务代码读取配置值）
export const getConfigByKey = (key: string) => {
  return http.request<Result<{ configKey: string; configValue: string }>>(
    "get",
    `/v1/system/configs/key/${key}`
  );
};

// 批量读取参数配置值（缺失键跳过，供「常用设置」可视化表单一次回显）
export const getConfigValues = (keys: string[]) => {
  return http.request<Result<{ configKey: string; configValue: string }[]>>(
    "get",
    "/v1/system/configs/values",
    { params: { keys: keys.join(",") } }
  );
};

// 按键名更新参数配置值
export const updateConfigByKey = (key: string, configValue: string) => {
  return http.request<Result<null>>("put", `/v1/system/configs/key/${key}`, {
    data: { configValue }
  });
};

// ==================== 数据字典 ====================
export type DictTypeInfo = {
  id: number;
  dictName: string;
  dictType: string;
  status: number;
  // 内置标识（内置类型禁删、禁改编码）
  builtIn: number | boolean;
  remark: string;
  createdAt: string;
  updatedAt: string;
};

export type DictDataInfo = {
  id: number;
  dictType: string;
  dictLabel: string;
  dictValue: string;
  dictSort: number;
  // el-tag 的 type（success/danger/warning/info/primary，空串为默认）
  tagType: string;
  status: number;
  builtIn: number | boolean;
  remark: string;
  createdAt: string;
  updatedAt: string;
};

// 运行时字典项（仅启用项，sort 升序）
export type DictItem = {
  dictLabel: string;
  dictValue: string;
  tagType: string;
  dictSort: number;
};

// 获取字典类型列表
export const getDictTypeList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
}) => {
  return http.request<PageResult<DictTypeInfo>>(
    "get",
    "/v1/system/dict-types",
    { params }
  );
};

// 创建字典类型
export const createDictType = (data: {
  dictName: string;
  dictType: string;
  status?: number;
  remark?: string;
}) => {
  return http.request<Result<null>>("post", "/v1/system/dict-types", { data });
};

// 更新字典类型（内置类型禁改 dictType）
export const updateDictType = (
  id: number,
  data: {
    dictName: string;
    dictType?: string;
    status?: number;
    remark?: string;
  }
) => {
  return http.request<Result<null>>("put", `/v1/system/dict-types/${id}`, {
    data
  });
};

// 删除字典类型（内置拒绝，级联删除数据项）
export const deleteDictType = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/dict-types/${id}`);
};

// 获取指定类型的全部数据项（含禁用，sort 升序）
export const getDictDataList = (dictType: string) => {
  return http.request<Result<DictDataInfo[]>>("get", "/v1/system/dict-data", {
    params: { dictType }
  });
};

// 创建字典数据项
export const createDictData = (data: {
  dictType: string;
  dictLabel: string;
  dictValue: string;
  dictSort?: number;
  tagType?: string;
  status?: number;
  remark?: string;
}) => {
  return http.request<Result<null>>("post", "/v1/system/dict-data", { data });
};

// 更新字典数据项（内置禁改 dictValue；dictType 不可变更）
export const updateDictData = (
  id: number,
  data: {
    dictLabel: string;
    dictValue?: string;
    dictSort?: number;
    tagType?: string;
    status?: number;
    remark?: string;
  }
) => {
  return http.request<Result<null>>("put", `/v1/system/dict-data/${id}`, {
    data
  });
};

// 删除字典数据项（内置拒绝）
export const deleteDictData = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/dict-data/${id}`);
};

// 运行时读取字典（认证即可；类型不存在/禁用时后端返回 []）
export const getDicts = (type: string) => {
  return http.request<Result<DictItem[]>>("get", `/v1/system/dicts/${type}`);
};

// ==================== 服务监控 ====================
// 内存/磁盘单位 MB；采集失败的单项为 0
export type GoRuntimeInfo = {
  heapAllocMB: number;
  heapSysMB: number;
  numGC: number;
  pauseTotalMs: number;
  maxProcs: number;
};

export type DBPoolInfo = {
  openConnections: number;
  inUse: number;
  idle: number;
  waitCount: number;
  // 0 表示无限制
  maxOpen: number;
};

export type ProcessInfo = {
  pid: number;
  threads: number;
  rssMB: number;
  // 仅 Linux 采集，Windows 恒 0
  openFDs: number;
};

export type DiskInfo = {
  device: string;
  mountPoint: string;
  fsType: string;
  totalMB: number;
  usedMB: number;
  usedPercent: number;
};

export type ServerMonitorInfo = {
  cpuPercent: number;
  cpuCores: number;
  memTotal: number;
  memUsed: number;
  memPercent: number;
  diskTotal: number;
  diskUsed: number;
  diskPercent: number;
  goroutines: number;
  goVersion: string;
  os: string;
  hostName: string;
  uptimeSeconds: number;
  bootTime: string;
  // 负载均值（Windows 恒 0）
  load1: number;
  load5: number;
  load15: number;
  // 网络开机累计收发（MB，非速率）
  netBytesSentMB: number;
  netBytesRecvMB: number;
  // 嵌套块后端保证返回，前端仍按可选做防御
  goRuntime?: GoRuntimeInfo;
  dbPool?: DBPoolInfo;
  process?: ProcessInfo;
  disks?: DiskInfo[];
};

// 获取服务器监控信息
export const getServerMonitor = () => {
  return http.request<Result<ServerMonitorInfo>>(
    "get",
    "/v1/system/monitor/server"
  );
};

// ==================== 系统设置 ====================
export type SystemSettingInfo = {
  id: number;
  enableOperationLog: number; // 1开启 2关闭
  enableLoginLog: number; // 1开启 2关闭
  createdAt: string;
  updatedAt: string;
};

// 获取系统设置
export const getSystemSetting = () => {
  return http.request<Result<SystemSettingInfo>>("get", "/v1/system/settings");
};

// 更新系统设置
export const updateSystemSetting = (data: {
  enableOperationLog: number;
  enableLoginLog: number;
}) => {
  return http.request<Result<null>>("put", "/v1/system/settings", {
    data
  });
};

// ==================== 日志管理 ====================
export type OperationLogInfo = {
  id: number;
  userId: number;
  username: string;
  roleName: string;
  method: string;
  path: string;
  requestData: string;
  responseData: string;
  status: number; // 1成功 2失败
  errorMessage: string;
  ip: string;
  userAgent: string;
  operationTime: number;
  createdAt: string;
};

export type LoginLogInfo = {
  id: number;
  username: string;
  ip: string;
  location: string;
  browser: string;
  os: string;
  userAgent: string;
  status: number; // 1成功 2失败
  message: string;
  createdAt: string;
};

// 获取操作日志列表
export const getOperationLogList = (params?: {
  page?: number;
  pageSize?: number;
  username?: string;
  status?: number;
  startTime?: string;
  endTime?: string;
}) => {
  return http.request<PageResult<OperationLogInfo>>(
    "get",
    "/v1/system/operation-logs",
    { params }
  );
};

// 导出操作日志 Excel（沿用列表筛选条件）
export const exportOperationLogs = (params?: {
  username?: string;
  status?: number;
  startTime?: string;
  endTime?: string;
}) => {
  return http.request<Blob>(
    "get",
    "/v1/system/operation-logs/export",
    { params },
    { responseType: "blob" }
  );
};

// 删除操作日志
export const deleteOperationLog = (id: number) => {
  return http.request<Result<null>>(
    "delete",
    `/v1/system/operation-logs/${id}`
  );
};

// 清空操作日志（days=0 清空全部）
export const clearOperationLog = () => {
  return http.request<Result<null>>("delete", "/v1/system/operation-logs", {
    params: { days: 0 }
  });
};

// 批量删除操作日志
export const batchDeleteOperationLog = (ids: number[]) => {
  return http.request<Result<null>>(
    "delete",
    "/v1/system/operation-logs/batch",
    { data: { ids } }
  );
};

// 获取登录日志列表
export const getLoginLogList = (params?: {
  page?: number;
  pageSize?: number;
  username?: string;
  status?: number;
  startTime?: string;
  endTime?: string;
}) => {
  return http.request<PageResult<LoginLogInfo>>(
    "get",
    "/v1/system/login-logs",
    { params }
  );
};

// 导出登录日志 Excel（沿用列表筛选条件）
export const exportLoginLogs = (params?: {
  username?: string;
  status?: number;
  startTime?: string;
  endTime?: string;
}) => {
  return http.request<Blob>(
    "get",
    "/v1/system/login-logs/export",
    { params },
    { responseType: "blob" }
  );
};

// 删除登录日志
export const deleteLoginLog = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/login-logs/${id}`);
};

// 清空登录日志（days=0 清空全部）
export const clearLoginLog = () => {
  return http.request<Result<null>>("delete", "/v1/system/login-logs", {
    params: { days: 0 }
  });
};

// 批量删除登录日志
export const batchDeleteLoginLog = (ids: number[]) => {
  return http.request<Result<null>>("delete", "/v1/system/login-logs/batch", {
    data: { ids }
  });
};

// ==================== 定时任务 ====================
export type TaskInfo = {
  id: number;
  taskKey: string;
  taskName: string;
  cronExpr: string;
  status: number; // 1启用 2禁用
  builtIn: number | boolean;
  remark: string;
  lastRunAt: string;
  lastStatus: number; // 0未执行 1成功 2失败
  lastMessage: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskRegistryItem = {
  taskKey: string;
  taskName: string;
};

export type TaskLogInfo = {
  id: number;
  taskKey: string;
  taskName: string;
  triggerType: number; // 1定时 2手动
  status: number; // 1成功 2失败 3运行中
  message: string;
  durationMs: number;
  startedAt: string;
  finishedAt: string;
  createdAt: string;
};

// 获取定时任务列表
export const getTaskList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
}) => {
  return http.request<PageResult<TaskInfo>>("get", "/v1/system/tasks", {
    params
  });
};

// 获取代码中已注册的可执行任务
export const getTaskRegistry = () => {
  return http.request<Result<TaskRegistryItem[]>>(
    "get",
    "/v1/system/tasks/registry"
  );
};

// 创建定时任务
export const createTask = (data: {
  taskKey: string;
  cronExpr: string;
  status?: number;
  remark?: string;
}) => {
  return http.request<Result<null>>("post", "/v1/system/tasks", { data });
};

// 更新定时任务（内置禁改 taskKey）
export const updateTask = (
  id: number,
  data: { taskKey?: string; cronExpr: string; status?: number; remark?: string }
) => {
  return http.request<Result<null>>("put", `/v1/system/tasks/${id}`, {
    data
  });
};

// 删除定时任务（内置拒绝）
export const deleteTask = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/tasks/${id}`);
};

// 手动立即执行任务（异步触发，结果稍后到执行日志查看）
export const runTask = (id: number) => {
  return http.request<Result<null>>("post", `/v1/system/tasks/${id}/run`);
};

// 获取任务执行日志
export const getTaskLogList = (params?: {
  page?: number;
  pageSize?: number;
  taskKey?: string;
}) => {
  return http.request<PageResult<TaskLogInfo>>("get", "/v1/system/tasks/logs", {
    params
  });
};

// ==================== 备份恢复 ====================
export type BackupInfo = {
  id: number;
  fileName: string;
  filePath: string;
  fileSize: number;
  status: number; // 1成功 2失败
  message: string;
  triggerType: number; // 1手动 2定时 3恢复前安全备份
  createdAt: string;
};

// 获取备份记录列表
export const getBackupList = (params?: {
  page?: number;
  pageSize?: number;
}) => {
  return http.request<PageResult<BackupInfo>>("get", "/v1/system/backups", {
    params
  });
};

// 获取备份与恢复操作记录（复用系统操作日志）
export const getBackupOperationList = (params?: {
  page?: number;
  pageSize?: number;
}) => {
  return http.request<PageResult<OperationLogInfo>>(
    "get",
    "/v1/system/backups/operations",
    { params }
  );
};

// 立即创建备份（同步执行，耗时与库大小相关）
export const createBackup = () => {
  return http.request<Result<BackupInfo>>("post", "/v1/system/backups");
};

// 下载备份文件（.sql 附件流；走 http 实例自动携带 Authorization 与续期逻辑）
export const downloadBackup = (id: number) => {
  return http.request<Blob>(
    "get",
    `/v1/system/backups/${id}/download`,
    {},
    {
      responseType: "blob"
    }
  );
};

// 删除备份（文件 + 记录）
export const deleteBackup = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/backups/${id}`);
};

// 恢复备份（危险操作：后端会先自动备份当前库，同步执行）
export const restoreBackup = (id: number) => {
  return http.request<Result<null>>("post", `/v1/system/backups/${id}/restore`);
};
