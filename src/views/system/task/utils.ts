import { updateTask, type TaskInfo, type TaskRegistryItem } from "@/api/system";

export const getTaskFormOptions = (
  registry: TaskRegistryItem[],
  currentTaskKey: string,
  isEditing: boolean,
  mountedTaskKeys: Set<string>
) => {
  const options = isEditing
    ? [...registry]
    : registry.filter(item => !mountedTaskKeys.has(item.taskKey));
  if (
    currentTaskKey &&
    !options.some(item => item.taskKey === currentTaskKey)
  ) {
    options.push({ taskKey: currentTaskKey, taskName: currentTaskKey });
  }
  return options;
};

export const isValidTaskStatusChange = (row: TaskInfo, status: number) =>
  Number.isInteger(row?.id) && row.id > 0 && (status === 1 || status === 2);

export const submitTaskStatus = async (row: TaskInfo, status: number) => {
  const rollback = () => {
    row.status = status === 1 ? 2 : 1;
  };

  try {
    const res = await updateTask(row.id, {
      taskKey: row.taskKey,
      cronExpr: row.cronExpr,
      status,
      remark: row.remark
    });
    if (res.code !== 200) rollback();
    return res;
  } catch (error) {
    rollback();
    throw error;
  }
};
