<template>
  <div class="main">
    <h3 class="page-title">个人中心</h3>
    <el-row :gutter="20">
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>
            <span class="card-title">基本信息</span>
          </template>

          <el-form
            ref="infoFormRef"
            :model="infoForm"
            :rules="infoRules"
            label-position="top"
          >
            <el-form-item label="头像">
              <el-upload
                v-loading="avatarUploading"
                class="avatar-uploader"
                :show-file-list="false"
                :before-upload="beforeAvatarUpload"
                accept=".jpg,.jpeg,.png,.webp"
              >
                <el-avatar :size="80" :src="infoForm.avatar || undefined">
                  {{ infoForm.nickname?.charAt(0) || "U" }}
                </el-avatar>
                <div class="avatar-tip">
                  点击头像上传，支持 jpg/jpeg/png/webp，不超过 2MB
                </div>
              </el-upload>
            </el-form-item>
            <AvatarCropper
              v-model="cropperVisible"
              :img="cropperImg"
              @confirm="handleCropConfirm"
              @cancel="cropperImg = ''"
            />
            <el-form-item label="用户名">
              <el-input v-model="infoForm.username" disabled />
            </el-form-item>
            <el-form-item label="昵称" prop="nickname">
              <el-input
                v-model="infoForm.nickname"
                placeholder="请输入昵称"
                clearable
              />
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input
                v-model="infoForm.email"
                placeholder="请输入邮箱"
                clearable
              />
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input
                v-model="infoForm.phone"
                placeholder="请输入手机号"
                clearable
              />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                :loading="infoLoading"
                @click="handleUpdateInfo"
              >
                保存
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="never">
          <template #header>
            <span class="card-title">修改密码</span>
          </template>

          <el-form
            ref="pwdFormRef"
            :model="pwdForm"
            :rules="pwdRules"
            label-position="top"
          >
            <el-form-item label="旧密码" prop="oldPassword">
              <el-input
                v-model="pwdForm.oldPassword"
                type="password"
                placeholder="请输入旧密码"
                show-password
              />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input
                v-model="pwdForm.newPassword"
                type="password"
                placeholder="请输入新密码"
                show-password
              />
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input
                v-model="pwdForm.confirmPassword"
                type="password"
                placeholder="请再次输入新密码"
                show-password
              />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                :loading="pwdLoading"
                @click="handleUpdatePassword"
              >
                确认
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, defineAsyncComponent } from "vue";
import { message } from "@/utils/message";
import { REGEXP_PWD } from "@/utils/formRules";
import {
  getUserInfo,
  updateCurrentUser,
  updateCurrentUserPassword,
  uploadFile
} from "@/api/system";
import { useUserStoreHook } from "@/store/modules/user";
import { updateUserInfoCache } from "@/utils/auth";
import type { FormInstance, FormRules, UploadRawFile } from "element-plus";

defineOptions({ name: "Profile" });

// 裁剪组件含 vue-cropper，懒加载避免进入首屏 chunk
const AvatarCropper = defineAsyncComponent(
  () => import("./components/AvatarCropper.vue")
);

const userStore = useUserStoreHook();

const userInfo = ref<any>({});

const infoFormRef = ref<FormInstance>();
const infoLoading = ref(false);
const infoForm = reactive({
  username: "",
  nickname: "",
  avatar: "",
  phone: "",
  email: ""
});

const infoRules: FormRules = {
  nickname: [{ max: 50, message: "昵称最多50个字符", trigger: "blur" }],
  phone: [
    { pattern: /^1[3-9]\d{9}$/, message: "手机号格式不正确", trigger: "blur" }
  ],
  email: [{ type: "email", message: "邮箱格式不正确", trigger: "blur" }]
};

const pwdFormRef = ref<FormInstance>();
const pwdLoading = ref(false);
const pwdForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: ""
});

const validateConfirmPassword = (rule: any, value: string, callback: any) => {
  if (value !== pwdForm.newPassword) {
    callback(new Error("两次输入的密码不一致"));
  } else {
    callback();
  }
};

const pwdRules: FormRules = {
  oldPassword: [{ required: true, message: "请输入原密码", trigger: "blur" }],
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    {
      pattern: REGEXP_PWD,
      message: "密码格式应为8-18位数字、字母、符号的任意两种组合",
      trigger: "blur"
    }
  ],
  confirmPassword: [
    { required: true, message: "请再次输入新密码", trigger: "blur" },
    { validator: validateConfirmPassword, trigger: "blur" }
  ]
};

const fetchUserInfo = async () => {
  const res = await getUserInfo();
  if (res.code === 200) {
    userInfo.value = res.data;
    infoForm.username = res.data.username || "";
    infoForm.nickname = res.data.nickname || "";
    infoForm.avatar = res.data.avatar || "";
    infoForm.phone = res.data.phone || "";
    infoForm.email = res.data.email || "";
  }
};

const avatarUploading = ref(false);
const cropperVisible = ref(false);
const cropperImg = ref("");

// 超过 4096px 的大图先等比降采样再喂给裁剪器：
// 2MB 的 PNG 解码成位图可能占数百 MB 内存，裁剪器直接加载会卡死页面
const MAX_IMAGE_EDGE = 4096;
const readAndDownsample = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const { naturalWidth: w, naturalHeight: h } = img;
        const scale = MAX_IMAGE_EDGE / Math.max(w, h);
        if (scale >= 1) {
          resolve(dataUrl);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(file.type));
      };
      img.onerror = () => reject(new Error("图片解码失败"));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(file);
  });

// 头像预校验：类型 jpg/jpeg/png/webp、大小 ≤2MB，不符直接拦截不发请求；
// 校验通过后经降采样读为 dataURL 弹出裁剪对话框，并返回 false 阻止 el-upload 自动上传
const beforeAvatarUpload = (rawFile: UploadRawFile) => {
  // 上传进行中禁止再次打开裁剪，防止并发上传互相覆盖
  if (avatarUploading.value) return false;
  const allowTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowTypes.includes(rawFile.type)) {
    message("仅支持 jpg/jpeg/png/webp 格式的图片", { type: "warning" });
    return false;
  }
  if (rawFile.size > 2 * 1024 * 1024) {
    message("头像大小不能超过 2MB", { type: "warning" });
    return false;
  }
  readAndDownsample(rawFile)
    .then(dataUrl => {
      cropperImg.value = dataUrl;
      cropperVisible.value = true;
    })
    .catch((e: Error) => {
      message(e?.message || "读取图片失败，请重试", { type: "error" });
    });
  return false;
};

// 裁剪确认：拿到 256×256 PNG 的 File，走原有上传 + 保存流程
const handleCropConfirm = (file: File) => {
  uploadAvatar(file);
};

// 先上传拿 url，再保存到用户资料，成功后同步 store 与 USER_KEY 本地缓存
const uploadAvatar = async (file: File) => {
  avatarUploading.value = true;
  try {
    const res = await uploadFile(file);
    if (res.code !== 200) {
      message(res.message, { type: "error" });
      return;
    }
    const url = res.data.url;
    const saveRes = await updateCurrentUser({ avatar: url });
    if (saveRes.code === 200) {
      message("头像更新成功", { type: "success" });
      infoForm.avatar = url;
      userStore.SET_AVATAR(url);
      updateUserInfoCache({ avatar: url });
      fetchUserInfo();
    } else {
      message(saveRes.message, { type: "error" });
    }
  } catch {
    // 网络/HTTP 层错误已由响应拦截器统一提示
  } finally {
    avatarUploading.value = false;
  }
};

const handleUpdateInfo = async () => {
  if (!infoFormRef.value) return;
  await infoFormRef.value.validate(async valid => {
    if (valid) {
      infoLoading.value = true;
      try {
        const { username, ...updateData } = infoForm;
        const res = await updateCurrentUser(updateData);
        if (res.code === 200) {
          message("修改成功", { type: "success" });
          if (infoForm.nickname) userStore.SET_NICKNAME(infoForm.nickname);
          if (infoForm.avatar) userStore.SET_AVATAR(infoForm.avatar);
          // 同步写入 USER_KEY 本地缓存，避免刷新页面后昵称/头像回退
          updateUserInfoCache({
            nickname: infoForm.nickname,
            avatar: infoForm.avatar
          });
          fetchUserInfo();
        } else {
          message(res.message, { type: "error" });
        }
      } finally {
        infoLoading.value = false;
      }
    }
  });
};

const handleUpdatePassword = async () => {
  if (!pwdFormRef.value) return;
  await pwdFormRef.value.validate(async valid => {
    if (valid) {
      pwdLoading.value = true;
      try {
        const res = await updateCurrentUserPassword({
          oldPassword: pwdForm.oldPassword,
          newPassword: pwdForm.newPassword
        });
        if (res.code === 200) {
          message("密码修改成功，请重新登录", { type: "success" });
          pwdForm.oldPassword = "";
          pwdForm.newPassword = "";
          pwdForm.confirmPassword = "";
          setTimeout(() => {
            userStore.logOut();
          }, 1500);
        } else {
          message(res.message, { type: "error" });
        }
      } finally {
        pwdLoading.value = false;
      }
    }
  });
};

onMounted(() => {
  fetchUserInfo();
});
</script>

<style scoped lang="scss">
.page-title {
  margin: 0 0 20px;
  font-size: 18px;
  font-weight: 500;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
}

:deep(.el-card__header) {
  padding: 15px 20px;
  border-bottom: 1px solid #e4e7ed;
}

.avatar-uploader {
  :deep(.el-upload) {
    display: flex;
    align-items: center;
  }
}

.avatar-tip {
  margin-left: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
