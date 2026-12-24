import { beforeEach, describe, expect, it, vi } from "vitest";
import Cookies from "js-cookie";
import { getToken, setToken, TOKEN_KEY, multipleTabsKey } from "@/utils/auth";
import { useUserStoreHook } from "@/store/modules/user";

const api = vi.hoisted(() => ({
  login: vi.fn(),
  logout: vi.fn(),
  refreshToken: vi.fn()
}));

vi.mock("@/api/system", () => ({
  login: api.login,
  logout: api.logout,
  refreshToken: api.refreshToken
}));

vi.mock("@/store/utils", async () => {
  const [{ store }, { storageLocal }] = await Promise.all([
    import("@/store"),
    import("@pureadmin/utils")
  ]);
  return {
    store,
    storageLocal,
    router: { push: vi.fn() },
    resetRouter: vi.fn(),
    routerArrays: []
  };
});

vi.mock("@/store/modules/multiTags", () => ({
  useMultiTagsStoreHook: () => ({ handleTags: vi.fn() })
}));

describe("用户 Token 契约", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem("test-seed", "1");
    Cookies.remove(TOKEN_KEY);
    Cookies.remove(multipleTabsKey);
  });

  it("登录将响应 accessToken 写入本地双 Token", async () => {
    api.login.mockResolvedValue({
      code: 200,
      message: "success",
      data: {
        accessToken: "login-access",
        expiresAt: 2000000000,
        refreshToken: "login-refresh",
        refreshExpiresAt: 2000000100,
        userInfo: {
          username: "admin",
          nickname: "管理员",
          avatar: "",
          roles: ["admin"],
          perms: ["*:*:*"]
        }
      }
    });

    await useUserStoreHook().loginByUsername({
      username: "admin",
      password: "secret",
      captchaId: "captcha",
      captchaCode: "0000"
    });

    expect(getToken()?.accessToken).toBe("login-access");
    expect(getToken()?.refreshToken).toBe("login-refresh");
    expect(useUserStoreHook().permissions).toEqual(["*:*:*"]);
  });

  it("刷新将新 accessToken 与 refreshToken 写入本地", async () => {
    setToken({
      accessToken: "old-access",
      expires: 1000,
      refreshToken: "old-refresh",
      refreshExpires: 2000,
      avatar: "",
      username: "admin",
      nickname: "管理员",
      roles: ["admin"],
      permissions: ["*:*:*"]
    } as any);
    api.refreshToken.mockResolvedValue({
      code: 200,
      message: "success",
      data: {
        accessToken: "rotated-access",
        expiresAt: 2000000200,
        refreshToken: "rotated-refresh",
        refreshExpiresAt: 2000000300
      }
    });

    await useUserStoreHook().handRefreshToken({
      accessToken: "old-access",
      refreshToken: "old-refresh",
      expires: 1000,
      refreshExpires: 2000
    });

    expect(getToken()?.accessToken).toBe("rotated-access");
    expect(getToken()?.refreshToken).toBe("rotated-refresh");
    expect(getToken()?.expires).toBe(2000000200000);
    expect(getToken()?.refreshExpires).toBe(2000000300000);
  });
});
