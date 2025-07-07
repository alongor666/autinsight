# 模块文档：通过Firebase CLI部署

## 1. 核心理念：CLI驱动、框架感知

本项目已针对 **Firebase Hosting** 进行了全面优化，并通过 **Firebase CLI** 进行部署。此方案利用了Firebase的**框架感知托管 (Framework-aware Hosting)**能力，能自动识别我们的Next.js应用，并处理所有复杂的构建和服务配置。

您无需关心服务器细节，只需通过几条简单的CLI命令即可完成部署。

## 2. 部署流程：三步上线

### 第 1 步：安装并登录CLI

-   如果您尚未安装Firebase CLI，请遵循我们项目中的官方参考文档：[[docs/firebase-cli.md]]。
-   安装后，请运行 `firebase login` 登录您的Google账户。

### 第 2 步：关联Firebase项目

1.  打开您的项目根目录。
2.  运行以下命令，将您的本地代码与云端的Firebase项目关联起来：
    ```bash
    firebase use --add
    ```
3.  在弹出的交互式提示中，选择您希望部署到的Firebase项目，并为其设置一个别名（例如 `production`）。`.firebaserc` 文件会自动记录此关联。

### 第 3 步：执行部署

-   一切准备就绪后，在项目根目录下运行部署命令：
    ```bash
    firebase deploy
    ```
-   Firebase CLI 将会：
    1.  读取 `firebase.json` 配置文件。
    2.  自动检测到这是一个Next.js项目。
    3.  在云端构建您的应用。
    4.  将构建产物部署到Firebase Hosting。
    5.  自动配置一个后端的云函数来处理服务器端渲染 (SSR)。
-   部署成功后，CLI会输出您线上应用的访问地址。

## 3. 关键文件解读

-   **`firebase.json`**: 这是部署的核心配置文件。`"source": "."` 告诉Firebase在当前目录下查找并识别我们的Next.js框架。
-   **`.firebaserc`**: 此文件存储了本地代码库与云端Firebase项目的关联关系（项目别名）。

这个流程确保了部署的高效、可靠与可重复性。
