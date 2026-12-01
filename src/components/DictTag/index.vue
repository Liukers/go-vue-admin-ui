<template>
  <el-tag :type="item?.tagType || 'info'">
    {{ item?.label || value }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { dictTag, type DictOption } from "@/hooks/useDict";

defineOptions({ name: "DictTag" });

const props = defineProps<{
  /** useDict 返回的字典数组（模板中传 ref 会自动解包） */
  list: DictOption[];
  /** 字段原始值，数字会自动转字符串匹配 */
  value: string | number;
}>();

// 无匹配项（字典未加载/值不在字典中）时显示原始值、type 回退 info，不致空白
const item = computed(() => dictTag(props.list, props.value));
</script>
