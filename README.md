# 社交内容推荐平台

技术栈：React + NestJS + PostgreSQL + GraphQL

## 项目结构

```
recommend-platform/
├── backend/              # NestJS后端
│   ├── src/
│   │   ├── user/        # 用户模块
│   │   ├── post/        # 内容模块
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env
│   └── package.json
└── frontend/            # React前端
    ├── src/
    │   ├── App.tsx
    │   └── main.tsx
    └── package.json
```

## 配置与运行

### 后端

1. 安装依赖：
```bash
cd backend
npm install
```

2. 配置PostgreSQL数据库：
修改 `.env` 文件中的数据库连接信息

3. 启动后端服务：
```bash
npm run start:dev
```

GraphQL Playground：http://localhost:3000/graphql

### 前端

1. 安装依赖：
```bash
cd frontend
npm install
```

2. 启动前端开发服务器：
```bash
npm run dev
```

访问：http://localhost:5173

## 功能模块

- 用户管理（注册、登录）
- 内容发布（帖子、文章）
- 内容推荐
- 点赞、评论
- 关注系统

## 开发说明

- 使用TypeORM连接PostgreSQL
- 使用GraphQL进行前后端通信
- 前端使用Apollo Client管理GraphQL状态