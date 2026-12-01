import { http } from "@/utils/http";
import type { Result, PageResult } from "./system";

// ==================== 示例模块：文章管理 ====================
// 二开示范：新业务模块在 src/api/ 下独立建文件，类型定义与接口函数放一起，
// 不挤进 system.ts（系统模块专用）

export type ArticleInfo = {
  id: number;
  title: string;
  category: string;
  // 状态走自定义字典 biz_article_status（"0" 草稿 / "1" 已发布），字符串存储
  status: string;
  content: string;
  sort: number;
  createdAt: string;
  updatedAt: string;
};

// 获取文章列表
export const getArticleList = (params?: {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: string;
}) => {
  return http.request<PageResult<ArticleInfo>>("get", "/v1/demo/articles", {
    params
  });
};

// 获取文章详情
export const getArticleDetail = (id: number) => {
  return http.request<Result<ArticleInfo>>("get", `/v1/demo/articles/${id}`);
};

// 创建文章
export const createArticle = (data: {
  title: string;
  category?: string;
  status?: string;
  content?: string;
  sort?: number;
}) => {
  return http.request<Result<number>>("post", "/v1/demo/articles", { data });
};

// 更新文章
export const updateArticle = (
  id: number,
  data: Partial<Omit<ArticleInfo, "id" | "createdAt" | "updatedAt">>
) => {
  return http.request<Result<null>>("put", `/v1/demo/articles/${id}`, {
    data
  });
};

// 删除文章
export const deleteArticle = (id: number) => {
  return http.request<Result<null>>("delete", `/v1/demo/articles/${id}`);
};
