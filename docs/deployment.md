# 模块文档：部署到 Firebase Hosting

本文档提供了将 车险25保单成本概况 (一个纯静态导出的 Next.js 应用) 部署到 Firebase Hosting 的标准操作流程。

## 核心理念：CLI 驱动的静态部署

本项目采用 Next.js 的“静态导出”模式 (`output: 'export'`)，生成纯粹的 HTML/CSS/JS 文件。我们使用 Firebase CLI 将这些静态文件直接部署到 Firebase Hosting 的全球CDN网络，以实现最佳的加载性能和可靠性。

`firebase.json` 文件是本次部署的核心，它被精确配置为：
-   `"public": "out"`: 明确告诉 Firebase，我们所有要部署的文件都在构建后生成的 `out` 目录中。
-   `"rewrites"`: 确保应用作为单页应用 (SPA) 正常工作，即使用户直接访问深层链接（如 `/upload`）也不会出现404错误。

---

## 部署流程：三步上线

### 第一阶段：一次性设置（仅需为项目执行一次）

#### **第 1 步：安装并登录 Firebase CLI**

-   **安装**: 如果您尚未安装 Firebase 命令行工具，请严格遵循项目内置的官方参考文档：[[docs/firebase-cli.md]]。
-   **登录**: 安装后，请在终端中运行以下命令。它会打开浏览器，请您登录 Google 账户以授权 CLI。
    ```bash
    firebase login
    ```

#### **第 2 步：关联您的 Firebase 项目**

此步骤会将您的本地代码与您在云端的 Firebase 项目进行关联。

1.  在项目根目录（例如 `~/studio/`）下，运行以下命令：
    ```bash
    firebase use --add
    ```
2.  CLI 会显示一个列表，其中包含您有权访问的所有 Firebase 项目。请使用键盘方向键 **选择您希望部署到的项目**，然后按回车确认。
3.  当提示为项目设置别名时，建议直接输入 `default` 然后按回车。`.firebaserc` 文件会自动创建并记录此关联。

### 第二阶段：重复部署（每次更新应用时执行）

每当您想发布新版本的应用时，只需重复执行以下两个命令即可。

#### **第 1 步：构建您的应用**

此命令会执行 `next build`，它会读取 `next.config.ts` 中的 `output: 'export'` 配置，将您的 Next.js 应用打包成一系列静态文件，并全部存放在 `out/` 目录中。

-   在项目根目录的终端中，运行：
    ```bash
    npm run build
    ```
-   请务必等待此命令成功完成，您应该会看到 `✓ Exporting...` 的成功提示。

#### **第 2 步：执行部署**

现在 `out/` 目录已准备就绪，此命令会读取 `firebase.json` 的配置，将该目录的内容上传到 Firebase Hosting。

-   在项目根目录的终端中，运行：
    ```bash
    firebase deploy --only hosting
    ```
-   部署成功后，终端会输出 `✔ Deploy complete!` 以及您的线上应用的 **Hosting URL**。您可以通过此链接访问您的应用。
