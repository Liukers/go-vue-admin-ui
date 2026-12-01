<template>
  <el-dialog
    :model-value="modelValue"
    title="调整头像"
    width="640px"
    :close-on-click-modal="false"
    :close-on-press-escape="!exporting"
    :show-close="!exporting"
    destroy-on-close
    class="avatar-cropper-dialog"
    @close="handleDialogClose"
  >
    <div class="cropper-body">
      <div class="cropper-main">
        <VueCropper
          ref="cropperRef"
          :img="img"
          :auto-crop="true"
          :auto-crop-width="220"
          :auto-crop-height="220"
          :fixed="true"
          :fixed-number="[1, 1]"
          :can-scale="true"
          :can-move="true"
          :can-move-box="false"
          :can-resize="false"
          :center-box="true"
          :info-true="true"
          output-type="png"
          mode="contain"
          @real-time="onRealTime"
        />
      </div>
      <div class="cropper-preview">
        <div class="preview-box">
          <div
            class="preview-scale"
            :style="{
              transform: `scale(${preview.w ? PREVIEW_SIZE / preview.w : 1})`
            }"
          >
            <div
              class="preview-circle"
              :style="{
                width: (preview.w || PREVIEW_SIZE) + 'px',
                height: (preview.h || PREVIEW_SIZE) + 'px'
              }"
            >
              <div :style="preview.div">
                <!-- max-width/max-height 必须解除：Tailwind 全局 img{max-width:100%}
                     会把预览图压缩到容器宽，导致预览显示整张缩略图而非框选区域 -->
                <img
                  :src="preview.url"
                  :style="{
                    ...preview.img,
                    maxWidth: 'none',
                    maxHeight: 'none'
                  }"
                  alt="头像预览"
                />
              </div>
            </div>
          </div>
        </div>
        <span class="preview-label">预览</span>
      </div>
    </div>
    <div class="cropper-toolbar">
      <el-button
        :icon="useRenderIcon(ZoomOut)"
        circle
        title="缩小"
        @click="changeScale(-1)"
      />
      <el-button
        :icon="useRenderIcon(ZoomIn)"
        circle
        title="放大"
        @click="changeScale(1)"
      />
      <span class="toolbar-tip">滚轮缩放，拖动调整位置</span>
    </div>
    <template #footer>
      <el-button @click="closeDialog">取消</el-button>
      <el-button type="primary" :loading="exporting" @click="handleConfirm">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { message } from "@/utils/message";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { VueCropper } from "vue-cropper";
import "vue-cropper/dist/index.css";
import ZoomIn from "~icons/ep/zoom-in";
import ZoomOut from "~icons/ep/zoom-out";

defineOptions({ name: "AvatarCropper" });

const props = defineProps<{
  modelValue: boolean;
  /** 待裁剪图片的 dataURL */
  img: string;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "confirm", file: File): void;
  (e: "cancel"): void;
}>();

const PREVIEW_SIZE = 120;
const EXPORT_SIZE = 256;

const cropperRef = ref<InstanceType<typeof VueCropper>>();
const exporting = ref(false);
// 区分「确定关闭」与「取消/右上角关闭」，只有后者才回调 cancel
let confirmed = false;

const preview = reactive<{
  w: number;
  h: number;
  url: string;
  div: Record<string, string>;
  img: Record<string, string>;
}>({ w: 0, h: 0, url: "", div: {}, img: {} });

const onRealTime = (data: any) => {
  Object.assign(preview, data);
};

const changeScale = (num: number) => {
  cropperRef.value?.changeScale(num);
};

// 裁剪结果按原裁剪框分辨率导出，这里用 canvas 重采样到 256×256 PNG，控制上传体积
function resizeTo256(blob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("无法创建画布"));
        return;
      }
      ctx.drawImage(image, 0, 0, EXPORT_SIZE, EXPORT_SIZE);
      canvas.toBlob(
        b => (b ? resolve(b) : reject(new Error("导出头像失败"))),
        "image/png"
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("读取裁剪结果失败"));
    };
    image.src = url;
  });
}

// 检测裁剪结果是否包含图片内容：图片缩得过小时裁剪框可能落在空白区，
// 导出会是全透明图，上传后头像空白，这里兜底拦截
function hasImageContent(blob: Blob): Promise<boolean> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(true);
        return;
      }
      ctx.drawImage(image, 0, 0, 32, 32);
      const { data } = ctx.getImageData(0, 0, 32, 32);
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 10) {
          resolve(true);
          return;
        }
      }
      resolve(false);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(true);
    };
    image.src = url;
  });
}

const handleConfirm = () => {
  if (!cropperRef.value) return;
  exporting.value = true;
  cropperRef.value.getCropBlob(async (blob: Blob) => {
    // 导出是异步的，回调到达时弹窗可能已被关闭（ESC/点 X），此时中止上传并复位状态
    if (!props.modelValue) {
      exporting.value = false;
      return;
    }
    try {
      if (!(await hasImageContent(blob))) {
        message("裁剪区域没有图片内容，请调整图片位置或缩放后再试", {
          type: "warning"
        });
        return;
      }
      const resized = await resizeTo256(blob);
      confirmed = true;
      emit("confirm", new File([resized], "avatar.png", { type: "image/png" }));
      emit("update:modelValue", false);
    } catch (e: any) {
      message(e?.message || "导出头像失败，请重试", { type: "error" });
    } finally {
      exporting.value = false;
    }
  });
};

const closeDialog = () => {
  emit("update:modelValue", false);
};

// 取消、点右上角关闭与确定共用 close 事件，仅未确认时回调 cancel；
// confirmed 每次关闭都重置，避免异常关闭后标志滞留影响下一次打开
const handleDialogClose = () => {
  emit("update:modelValue", false);
  if (!confirmed) {
    emit("cancel");
  }
  confirmed = false;
};
</script>

<style scoped lang="scss">
.cropper-body {
  display: flex;
  gap: 16px;
}

.cropper-main {
  flex: 1;
  height: 320px;
  overflow: hidden;
  border: 1px solid var(--el-border-color);
}

.cropper-preview {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
}

.preview-box {
  width: 120px;
  height: 120px;
  overflow: hidden;
  border: 1px solid var(--el-border-color);
  border-radius: 50%;
}

.preview-scale {
  transform-origin: left top;
}

.preview-circle {
  overflow: hidden;
  border-radius: 50%;
}

.preview-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.cropper-toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 12px;
}

.toolbar-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 1:1 正方形选区用 CSS 圆化，直观提示圆形头像的取图范围 */
:deep(.vue-cropper .cropper-view-box),
:deep(.vue-cropper .cropper-face) {
  border-radius: 50%;
}
</style>
