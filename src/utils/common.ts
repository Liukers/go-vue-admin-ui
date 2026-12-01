// 通用小工具（跨页面/模块共享，与具体业务无关）

/**
 * 是否内置数据（内置禁删、关键字段禁改，前后端双重保护）
 * 后端 builtIn 可能是 1/2 或布尔，统一按「真值即内置」处理
 */
export const isBuiltIn = (row: { builtIn: number | boolean }) =>
  row.builtIn === true || row.builtIn === 1;
