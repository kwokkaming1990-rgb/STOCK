# ── Stage 1: Build ──────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# 安裝 pnpm
RUN npm install -g pnpm@10.4.1

# 複製 package 檔案
COPY package.json pnpm-lock.yaml ./
COPY patches/ ./patches/

# 安裝所有依賴（包含 devDependencies，用於 build）
RUN pnpm install --frozen-lockfile

# 複製所有原始碼
COPY . .

# 執行 build（前端 vite build + 後端 esbuild）
RUN pnpm run build

# ── Stage 2: Production ─────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

# 安裝 pnpm
RUN npm install -g pnpm@10.4.1

# 只複製 production 所需的 package 檔案
COPY package.json pnpm-lock.yaml ./
COPY patches/ ./patches/

# 只安裝 production 依賴
RUN pnpm install --frozen-lockfile --prod

# 從 builder 複製 build 產物
COPY --from=builder /app/dist ./dist

# Railway 會自動設定 PORT 環境變數
ENV NODE_ENV=production

# 啟動後端伺服器（同時 serve 前端靜態檔案）
CMD ["node", "dist/index.js"]
