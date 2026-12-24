import { http } from "@/utils/http";
import type { PageResult, Result } from "./system";

export type NoticeInfo = {
  id: number;
  title: string;
  content: string;
  status: number;
  publisherId: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NoticeReq = {
  title: string;
  content: string;
};

export type NoticeMessage = {
  id: number;
  title: string;
  content: string;
  publishedAt: string | null;
  read: boolean;
  readAt: string | null;
};

export const getNoticeList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: number;
}) => {
  return http.request<PageResult<NoticeInfo>>("get", "/v1/system/notices", {
    params
  });
};

export const createNotice = (data: NoticeReq) => {
  return http.request<Result<number>>("post", "/v1/system/notices", { data });
};

export const updateNotice = (id: number, data: NoticeReq) => {
  return http.request<Result<null>>("put", `/v1/system/notices/${id}`, {
    data
  });
};

export const deleteNotice = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/system/notices/${id}`);
};

export const publishNotice = (id: number) => {
  return http.request<Result<null>>("put", `/v1/system/notices/${id}/publish`);
};

export const offlineNotice = (id: number) => {
  return http.request<Result<null>>("put", `/v1/system/notices/${id}/offline`);
};

export const getMessages = (params?: {
  page?: number;
  pageSize?: number;
  unread?: number;
}) => {
  return http.request<PageResult<NoticeMessage>>("get", "/v1/system/messages", {
    params
  });
};

export const getUnreadCount = () => {
  return http.request<Result<{ count: number }>>(
    "get",
    "/v1/system/messages/unread-count"
  );
};

export const markMessageRead = (id: number) => {
  return http.request<Result<null>>("put", `/v1/system/messages/${id}/read`);
};

export const markAllMessagesRead = () => {
  return http.request<Result<null>>("put", "/v1/system/messages/read-all");
};
