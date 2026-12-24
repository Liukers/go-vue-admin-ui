export const noticeStatusText = (status: number) => {
  if (status === 1) return "草稿";
  if (status === 2) return "已发布";
  if (status === 3) return "已下线";
  return "未知";
};

export const noticeStatusTag = (status: number) => {
  if (status === 1) return "info";
  if (status === 2) return "success";
  if (status === 3) return "warning";
  return "danger";
};

export const formatNoticeTime = (value: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};
