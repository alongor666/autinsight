# 模块文档：部署到 Firebase (Deployment)

## 1. 核心理念：零配置、自动化

本项目已针对 **Firebase App Hosting** 进行了全面优化。Firebase App Hosting 是 Google 为 Next.js 等现代Web框架量身打造的最新托管解决方案，它能与您的 GitHub 仓库深度集成，实现从代码推送到上线的全自动化流程。

您**无需**了解 Docker、Nginx 或任何服务器配置，只需将代码推送到 GitHub，剩下的全部交给 Firebase。

## 2. 部署流程：三步上线

### 第 1 步：准备工作

- **创建 Firebase 项目**：如果您还没有，请访问 [Firebase 控制台](https://console.firebase.google.com/) 创建一个新项目。
- **推送代码到 GitHub**：确保您要部署的 InsurDash 项目代码已经存在于一个 GitHub 仓库中。

### 第 2 步：连接 Firebase 与 GitHub

1.  打开您的 **Firebase 控制台** 并选择您的项目。
2.  在左侧导航栏中，找到并点击 **构建** > **App Hosting**。
3.  点击“**创建后端**”按钮。
4.  按照屏幕上的指引，授权 Firebase 访问您的 GitHub 账户。
5.  选择您存放 InsurDash 项目代码的 GitHub **仓库**和**分支**（通常是 `main`）。

### 第 3 步：自动部署与验证

-   **自动检测**：完成连接后，Firebase 会自动检测到您仓库根目录下的 `apphosting.yaml` 配置文件，并立即开始为您设置构建环境。
-   **首次部署**：第一次的构建和部署过程可能需要几分钟。您可以在 App Hosting 的控制台中实时查看部署日志。
-   **访问应用**：部署成功后，控制台会提供一个默认的线上访问域名（例如 `your-app-name--xxx.web.app`）。点击该链接即可看到您线上运行的 InsurDash 应用。

## 3. 后续更新

从现在起，您每一次向已连接的 GitHub 分支（例如 `main`）**推送 (push) 代码**，Firebase App Hosting 都会自动触发新一轮的构建和部署。您只需专注于编码，发布上线是自动的。

## 4. 关键文件解读：`apphosting.yaml`

这个文件是 Firebase App Hosting 的核心配置文件，它告诉 Firebase 如何构建和运行您的应用。

```yaml
# Settings to manage and configure a Firebase App Hosting backend.
# https://firebase.google.com/docs/app-hosting/configure

runConfig:
  # Increase this value if you'd like to automatically spin up
  # more instances in response to increased traffic.
  maxInstances: 1
```

对于本项目，您几乎不需要修改此文件。`maxInstances` 参数允许您在未来根据流量增长，配置应用的最大实例数以实现自动扩容。
