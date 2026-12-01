import { ref, type Ref } from "vue";
import { getDicts } from "@/api/system";

export type DictOption = {
  label: string;
  /** 后端统一字符串存储，与数字字段比较时注意 String()/Number() 转换 */
  value: string;
  /** el-tag 的 type（后端存字符串，模板直接绑定，放宽类型与现有 getMenuTypeTag 一致） */
  tagType: any;
};

// 模块级缓存：同类型字典全局共享一份响应式数组，页面间不重复请求
const cache = new Map<string, Ref<DictOption[]>>();
// 进行中的请求：多个页面同时首次使用同一类型时并发去重，只发一次
const pending = new Map<string, Promise<void>>();

const fetchDict = (type: string): Promise<void> => {
  if (!pending.has(type)) {
    pending.set(
      type,
      getDicts(type)
        .then(res => {
          if (res.code === 200) {
            cache.get(type)!.value = (res.data ?? []).map(d => ({
              label: d.dictLabel,
              value: d.dictValue,
              tagType: d.tagType
            }));
          }
        })
        .catch(() => {
          // 网络错误由响应拦截器统一提示。失败时保持空数组：
          // 列表场景有 `|| row.status` 兜底不受影响，但表单选项（radio/select）
          // 会渲染为空，重要业务页面建议自行提供 fallback 选项
        })
        .finally(() => {
          pending.delete(type);
        })
    );
  }
  return pending.get(type)!;
};

/**
 * 数据字典 hook
 * 用法：`const { sys_user_status, sys_log_status } = useDict("sys_user_status", "sys_log_status")`
 * 每个键是对应类型的响应式数组 `[{ label, value, tagType }]`，类型不存在/禁用时为空数组
 */
export function useDict(...types: string[]): Record<string, Ref<DictOption[]>> {
  const result: Record<string, Ref<DictOption[]>> = {};
  for (const type of types) {
    if (!cache.has(type)) {
      cache.set(type, ref<DictOption[]>([]));
    }
    result[type] = cache.get(type)!;
    fetchDict(type);
  }
  return result;
}

/** 字典管理页保存/删除后调用：失效缓存并重新拉取，已引用该类型的页面自动更新 */
export function refreshDict(type: string) {
  if (cache.has(type)) {
    fetchDict(type);
  }
}

/** 按 value 查字典项（渲染 el-tag 用）；数字 value 会自动转字符串比较 */
export function dictTag(
  list: DictOption[],
  value: string | number
): DictOption | undefined {
  return list.find(d => d.value === String(value));
}
