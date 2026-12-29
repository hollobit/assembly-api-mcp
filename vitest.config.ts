import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // 생성된 카탈로그 데이터는 커버리지 수치를 부풀리므로 뺀다
      exclude: ["src/index.ts", "src/api/catalog.generated.ts"],
    },
  },
});
