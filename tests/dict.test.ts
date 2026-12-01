import { describe, it, expect, vi, beforeEach } from "vitest";

// mock 运行时字典接口，useDict 内部只依赖这一个函数
const getDictsMock = vi.hoisted(() => vi.fn());
vi.mock("@/api/system", () => ({
  getDicts: getDictsMock
}));

import {
  useDict,
  refreshDict,
  dictTag,
  type DictOption
} from "@/hooks/useDict";

// useDict 的缓存是模块级 Map，各用例使用独立类型名隔离，避免互相污染
let seq = 0;
const uniqueType = () => `test_dict_${++seq}`;

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const sampleData = [
  { dictLabel: "启用", dictValue: "1", tagType: "success", dictSort: 1 },
  { dictLabel: "禁用", dictValue: "2", tagType: "danger", dictSort: 2 }
];

beforeEach(() => {
  getDictsMock.mockReset();
});

describe("dictTag", () => {
  const list: DictOption[] = [
    { label: "启用", value: "1", tagType: "success" },
    { label: "禁用", value: "2", tagType: "danger" }
  ];

  it("命中返回对应项", () => {
    expect(dictTag(list, "1")).toEqual({
      label: "启用",
      value: "1",
      tagType: "success"
    });
  });

  it("未命中返回 undefined", () => {
    expect(dictTag(list, "99")).toBeUndefined();
  });

  it("数字 value 自动 String() 转换后匹配", () => {
    expect(dictTag(list, 2)?.label).toBe("禁用");
  });

  it("空列表返回 undefined", () => {
    expect(dictTag([], "1")).toBeUndefined();
  });
});

describe("useDict", () => {
  it("同类型多处使用共享缓存，只发一次请求，返回同一响应式引用", async () => {
    const type = uniqueType();
    getDictsMock.mockResolvedValue({ code: 200, data: sampleData });

    const page1 = useDict(type);
    const page2 = useDict(type);
    // 第二次调用时首个请求仍在 pending 中，并发去重生效
    expect(getDictsMock).toHaveBeenCalledTimes(1);
    expect(page1[type]).toBe(page2[type]);

    await flush();
    expect(page1[type].value).toHaveLength(2);
    expect(page1[type].value[0]).toEqual({
      label: "启用",
      value: "1",
      tagType: "success"
    });
  });

  it("refreshDict 后重新拉取，已持有的引用响应式更新", async () => {
    const type = uniqueType();
    getDictsMock.mockResolvedValue({ code: 200, data: sampleData });

    const { [type]: dict } = useDict(type);
    await flush();
    expect(dict.value).toHaveLength(2);

    // 模拟管理页改完字典后失效缓存
    getDictsMock.mockResolvedValue({ code: 200, data: [sampleData[0]] });
    refreshDict(type);
    expect(getDictsMock).toHaveBeenCalledTimes(2);

    await flush();
    // 同一 ref 对象被就地更新，引用它的页面自动拿到新值
    expect(dict.value).toHaveLength(1);
  });

  it("接口失败保持空数组且不抛错", async () => {
    const type = uniqueType();
    getDictsMock.mockRejectedValue(new Error("network error"));

    const { [type]: dict } = useDict(type);
    await flush();
    expect(dict.value).toEqual([]);
  });

  it("接口返回非 200 保持空数组", async () => {
    const type = uniqueType();
    getDictsMock.mockResolvedValue({
      code: 500,
      message: "服务器错误",
      data: null
    });

    const { [type]: dict } = useDict(type);
    await flush();
    expect(dict.value).toEqual([]);
  });

  it("refreshDict 对未加载过的类型不发起请求", () => {
    refreshDict(uniqueType());
    expect(getDictsMock).not.toHaveBeenCalled();
  });
});
