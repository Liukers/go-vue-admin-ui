FROM node:20-alpine as build-stage

WORKDIR /app
RUN corepack enable
# 钉住 pnpm 版本与本地开发一致（@latest 会漂移到大版本，构建脚本审批等行为可能变化导致构建失败）
RUN corepack prepare pnpm@10.32.1 --activate

RUN npm config set registry https://registry.npmmirror.com

COPY .npmrc package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM nginx:stable-alpine as production-stage

COPY --from=build-stage /app/dist /usr/share/nginx/html
# 反代配置：/api 与 /uploads 转发到 compose 服务 api:8080（见 nginx.conf 注释）
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]