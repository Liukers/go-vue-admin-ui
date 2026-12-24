import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatNoticeTime,
  noticeStatusTag,
  noticeStatusText
} from "@/views/system/notice/utils";
import { createNoticePoller } from "@/layout/components/lay-notice/polling";

describe("公告状态与时间", () => {
  it("映射草稿、发布和下线状态", () => {
    expect(noticeStatusText(1)).toBe("草稿");
    expect(noticeStatusText(2)).toBe("已发布");
    expect(noticeStatusText(3)).toBe("已下线");
    expect(noticeStatusTag(2)).toBe("success");
  });

  it("处理空时间和非法时间", () => {
    expect(formatNoticeTime(null)).toBe("-");
    expect(formatNoticeTime("bad-date")).toBe("bad-date");
  });
});

describe("公告轮询", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("立即执行并按间隔轮询，停止后不再请求", async () => {
    const fetchFn = vi.fn().mockResolvedValue(undefined);
    const poller = createNoticePoller(fetchFn, 1000);

    poller.start();
    poller.start();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchFn).toHaveBeenCalledTimes(2);

    poller.stop();
    await vi.advanceTimersByTimeAsync(3000);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(poller.running).toBe(false);
  });

  it("页面隐藏时跳过轮询", async () => {
    const fetchFn = vi.fn().mockResolvedValue(undefined);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    const poller = createNoticePoller(fetchFn, 1000);
    poller.start();

    await vi.advanceTimersByTimeAsync(3000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    poller.stop();

    hidden.mockReturnValue(false);
    poller.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    poller.stop();
  });
});
