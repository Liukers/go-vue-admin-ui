import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getTaskFormOptions,
  isValidTaskStatusChange,
  submitTaskStatus
} from "@/views/system/task/utils";
import { updateTask, type TaskInfo, type TaskRegistryItem } from "@/api/system";

vi.mock("@/api/system", () => ({
  updateTask: vi.fn()
}));

const makeTask = (): TaskInfo => ({
  id: 7,
  taskKey: "db_backup",
  taskName: "数据库备份",
  cronExpr: "0 2 * * *",
  status: 2,
  builtIn: true,
  remark: "",
  lastRunAt: "",
  lastStatus: 0,
  lastMessage: "",
  createdAt: "",
  updatedAt: ""
});

describe("任务状态更新", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("更新成功保留新状态", async () => {
    vi.mocked(updateTask).mockResolvedValue({
      code: 200,
      message: "success",
      data: null
    });
    const row = makeTask();
    row.status = 1;

    const res = await submitTaskStatus(row, 1);

    expect(res.code).toBe(200);
    expect(row.status).toBe(1);
    expect(updateTask).toHaveBeenCalledWith(7, {
      taskKey: "db_backup",
      cronExpr: "0 2 * * *",
      status: 1,
      remark: ""
    });
  });

  it("业务失败回滚状态", async () => {
    vi.mocked(updateTask).mockResolvedValue({
      code: 5000,
      message: "更新失败",
      data: null
    });
    const row = makeTask();
    row.status = 1;

    const res = await submitTaskStatus(row, 1);

    expect(res.code).toBe(5000);
    expect(row.status).toBe(2);
  });

  it("网络异常回滚状态并继续抛出", async () => {
    vi.mocked(updateTask).mockRejectedValue(new Error("network error"));
    const row = makeTask();
    row.status = 1;

    await expect(submitTaskStatus(row, 1)).rejects.toThrow("network error");
    expect(row.status).toBe(2);
  });
});

describe("新增与编辑任务选项", () => {
  const registry: TaskRegistryItem[] = [
    { taskKey: "db_backup", taskName: "数据库定时备份" },
    { taskKey: "session_cleanup", taskName: "过期登录会话清理" },
    { taskKey: "token_blacklist_cleanup", taskName: "过期Token黑名单清理" }
  ];

  it("新增时过滤已挂载任务", () => {
    const options = getTaskFormOptions(
      registry,
      "",
      false,
      new Set(["db_backup", "session_cleanup"])
    );

    expect(options.map(item => item.taskKey)).toEqual([
      "token_blacklist_cleanup"
    ]);
  });

  it("全部挂载后没有可新增选项", () => {
    const options = getTaskFormOptions(
      registry,
      "",
      false,
      new Set(registry.map(item => item.taskKey))
    );
    expect(options).toEqual([]);
  });

  it("编辑时保留全部注册项及历史未注册任务", () => {
    const mounted = new Set(registry.map(item => item.taskKey));
    expect(
      getTaskFormOptions(registry, "db_backup", true, mounted)
    ).toHaveLength(3);

    const options = getTaskFormOptions(registry, "legacy_task", true, mounted);
    expect(options).toHaveLength(4);
    expect(options.at(-1)).toEqual({
      taskKey: "legacy_task",
      taskName: "legacy_task"
    });
  });
});

describe("任务状态变更参数守卫", () => {
  it("接受有效任务 ID 与状态", () => {
    expect(isValidTaskStatusChange(makeTask(), 1)).toBe(true);
    expect(isValidTaskStatusChange(makeTask(), 2)).toBe(true);
  });

  it("拒绝初始化异常行与非法状态", () => {
    expect(
      isValidTaskStatusChange({ ...makeTask(), id: undefined as any }, 1)
    ).toBe(false);
    expect(isValidTaskStatusChange(makeTask(), Number(undefined))).toBe(false);
    expect(isValidTaskStatusChange(makeTask(), 0)).toBe(false);
  });
});
