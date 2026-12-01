<template>
  <footer
    class="layout-footer text-[rgba(0,0,0,0.6)] dark:text-[rgba(220,220,242,0.8)]"
  >
    Copyright © {{ year }}
    <a
      class="hover:text-primary!"
      href="https://github.com/Liukers/go-vue-admin-ui"
      target="_blank"
    >
      &nbsp;{{ TITLE }}
    </a>
  </footer>
</template>

<script setup lang="ts">
import { getConfig } from "@/config";

const TITLE = getConfig("Title");
// 年份动态获取，跨年无需改代码
const year = new Date().getFullYear();
</script>

<style lang="scss" scoped>
.layout-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 0 0 8px;
  font-size: 14px;
}
</style>
