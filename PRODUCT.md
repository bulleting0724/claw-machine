# 抓娃娃竞技场 3D Demo 产品文档

## 1. 产品概述

抓娃娃竞技场 3D Demo 是一个面向 Web 和移动 Web 的在线抓娃娃交互原型。当前版本使用 Three.js 构建 3D 娃娃机、夹爪、娃娃、出口、钢索、相机视角和物理感动画，业务层覆盖投币、移动夹爪、抓取判定、运输掉落、出口释放、库存统计和多语言展示。

该 Demo 适合用于验证以下方向：

- 3D 抓娃娃交互体验
- 夹爪移动、惯性、晃动和抓取过程表现
- 抓取概率、上升掉落概率、运输掉落概率等可配置玩法参数
- Web/PWA 形态的轻量部署

## 2. 当前功能范围

### 2.1 核心玩法

- 用户拥有初始余额。
- 用户点击投币后，可通过方向按钮或键盘方向键移动夹爪。
- 点击抓取后，夹爪缓慢下降，最低点闭合。
- 系统根据闭合瞬间夹爪位置、娃娃位置、娃娃大小和抓取概率判定是否抓住。
- 抓住后，夹爪先垂直上升到最高点。
- 上升过程中可按配置概率发生掉落。
- 未掉落时，夹爪本体、钢索和娃娃一起移动到出口。
- 运输过程中掉落概率会随夹起位置到出口的距离增加。
- 到达出口后，夹爪释放娃娃，娃娃以物理掉落动画进入出口。
- 中途掉落的娃娃会回到可抓区域，并更新业务位置，后续仍可继续抓取。

### 2.2 3D 表现

- Three.js WebGL 场景。
- 3D 娃娃机机柜、玻璃、灯光、轨道、出口和娃娃。
- 独立钢索从上方轨道连接到夹爪。
- 三爪夹模型，包含金属头、环形连接件和带钩爪臂。
- 夹爪移动具备弹簧惯性和明显晃动。
- 抓取、上升、运输和释放均带有惯性摆动。
- 物理掉落包含重力、旋转、弹跳和阻尼效果。

### 2.3 交互方式

- 鼠标或触摸拖动画面旋转视角。
- 鼠标滚轮或双指捏合缩放视角。
- 页面按钮切换正面视角和顶视视角。
- 方向按钮控制夹爪移动。
- 键盘方向键控制夹爪移动。
- 空格键触发抓取。
- 支持中英文界面切换。

## 3. 设计说明

### 3.1 产品设计目标

当前版本重点不是完整商业闭环，而是验证用户对 3D 抓娃娃过程的感知是否成立。设计目标包括：

- 让用户明确看到夹爪、钢索、娃娃和出口之间的关系。
- 让抓取结果看起来由落点、娃娃大小、概率和运输过程共同决定。
- 让失败过程可解释，包括没夹中、上升掉落、运输掉落。
- 保持玩法参数集中配置，便于快速调参。

### 3.2 视觉设计

整体视觉采用深色电玩城风格：

- 深色机台背景突出发光钢索、出口和娃娃。
- 娃娃使用高饱和颜色区分类型。
- 出口使用醒目的黄色边框，作为抓取终点。
- 玻璃和金属材质用于增强娃娃机真实感。
- 控制区保持按钮清晰，适配桌面和移动端。

### 3.3 交互设计

当前交互围绕“一局抓取”组织：

1. 投币。
2. 移动夹爪。
3. 观察惯性和落点。
4. 抓取。
5. 查看是否抓住、是否掉落、是否进入出口。

用户不需要先选择奖品。系统会根据夹爪闭合点自动判定最近且可抓的娃娃，避免“先选择奖品再抓”的不真实流程。

### 3.4 玩法参数设计

主要参数位于 `src/core/game-config.js`：

```js
const PLAY_COST = 3;
const PRIZE_COUNT = 72;
const PRIZE_STACK_LAYERS = 3;
const MOVE_STEP = 2;
const GAME_CONFIG = {
  catchProbability: 0.82,
  liftDropProbability: 0.12,
  carryDropProbability: 0.45,
  carryDistanceDropFactor: 0.32,
};
```

参数含义：

- `PLAY_COST`：每局投币消耗。
- `PRIZE_COUNT`：娃娃池数量。
- `PRIZE_STACK_LAYERS`：娃娃视觉堆叠层数。
- `MOVE_STEP`：每次方向输入移动夹爪的 board 坐标步长。
- `catchProbability`：夹爪闭合点覆盖娃娃后的基础抓住概率。
- `liftDropProbability`：夹起后上升到最高点阶段的掉落概率。
- `carryDropProbability`：从最高点移动到出口阶段的基础掉落概率。
- `carryDistanceDropFactor`：距离系数，夹起位置离出口越远，运输掉落概率越高。

实际运输掉落概率：

```text
carryDropProbability + distanceFactor * carryDistanceDropFactor
```

其中 `distanceFactor` 是夹起位置到出口距离在可玩区域对角线上的归一化比例，最终概率会限制在 `0` 到 `1`。

### 3.5 可抓区域设计

可抓区域使用统一配置，避免夹爪移动范围和娃娃分布范围不一致：

```js
const PLAY_AREA = {
  minX: 4,
  maxX: 96,
  minY: 8,
  maxY: 92,
};
```

该范围同时用于：

- 夹爪移动边界。
- 初始娃娃分布。
- 掉落后娃娃位置回写。
- 掉落后位置限制。

Three.js 场景通过 `src/assets/machine-definitions.js` 中的 `boardMapping` 将 board 坐标映射到机柜内部地板。该映射应尽量覆盖可见箱体内部，同时保留少量边框安全距离，避免出现大片可见空白区域无法分布娃娃或移动夹爪。

### 3.6 娃娃堆叠设计

娃娃使用多层软体堆叠表现。业务层仍使用精确 board 坐标判断最近娃娃和抓取结果，视觉层根据 `stackLayer`、`compression` 和软体堆叠参数计算高度与压缩形变。

- 多层堆叠由 `PRIZE_STACK_LAYERS` 控制。
- 娃娃允许一定重叠和压缩，避免刚体式完全分离。
- 中途掉落后会回写最终 board 坐标、层级和压缩状态，保持业务位置和视觉位置一致。

## 4. 技术架构

### 4.1 文件结构

```text
.
├── index.html
├── styles.css
├── manifest.webmanifest
├── src
│   ├── assets
│   │   ├── machine-definitions.js
│   │   ├── material-tokens.js
│   │   └── prize-definitions.js
│   ├── core
│   │   ├── game-config.js
│   │   └── prize-rules.js
│   ├── app.js
│   ├── i18n.js
│   └── scene-adapter.js
├── Dockerfile
├── nginx.conf
└── PRODUCT.md
```

### 4.2 模块职责

- `index.html`：页面结构、PWA manifest、Three.js import map、应用入口。
- `styles.css`：布局、控制区、响应式适配和 canvas 容器样式。
- `src/app.js`：Web 页面业务编排、投币、移动、抓取流程、库存展示和状态同步。
- `src/core/game-config.js`：玩法参数、可抓区域、移动步长和出口 board 坐标。
- `src/core/prize-rules.js`：奖池生成、距离计算、最近可抓娃娃查找和通用数值工具。
- `src/assets/prize-definitions.js`：娃娃类型、形状、颜色、尺寸和文案 key 等引擎无关资源描述。
- `src/assets/machine-definitions.js`：机台、夹爪、出口和物理调参的引擎无关描述。
- `src/assets/material-tokens.js`：Three.js 当前使用的颜色和材质 token，后续可映射到其他引擎材质。
- `src/scene-adapter.js`：Three.js 场景适配层，负责将资源描述转成 mesh、相机、动画和物理表现。
- `src/i18n.js`：中英文文案配置。
- `manifest.webmanifest`：PWA 基础配置。

### 4.3 外部依赖

当前项目没有 npm 构建链。Three.js 通过浏览器 import map 从 CDN 加载：

```html
<script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.164.1/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.164.1/examples/jsm/"
    }
  }
</script>
```

注意：运行环境需要能访问 `unpkg.com`。如果要内网或离线部署，需要把 Three.js 资源本地化。

## 5. 使用说明

### 5.1 本地运行

在项目根目录启动任意静态服务器即可。例如：

```bash
python -m http.server 4173 --bind 127.0.0.1
```

浏览器访问：

```text
http://127.0.0.1:4173/
```

### 5.2 操作方式

- 点击“投币”开始一局。
- 使用方向按钮或键盘方向键移动夹爪。
- 使用鼠标拖拽或触摸拖动画面调整视角。
- 使用鼠标滚轮或双指捏合缩放视角。
- 点击“抓取”或按空格键开始抓取。
- 观察夹爪下降、闭合、上升、运输、掉落或出口释放。
- 点击“充值”或快捷套餐增加余额。

### 5.3 参数调整

修改 `src/core/game-config.js` 配置后刷新页面即可生效：

```js
const PLAY_COST = 3;
const PRIZE_COUNT = 72;
const PRIZE_STACK_LAYERS = 3;
const MOVE_STEP = 2;
const GAME_CONFIG = {
  catchProbability: 0.82,
  liftDropProbability: 0.12,
  carryDropProbability: 0.45,
  carryDistanceDropFactor: 0.32,
};
```

常见调参建议：

- 想更容易抓中：提高 `catchProbability`。
- 想上升阶段更容易掉：提高 `liftDropProbability`。
- 想运输阶段更容易掉：提高 `carryDropProbability`。
- 想让远距离运输明显更危险：提高 `carryDistanceDropFactor`。
- 想增加娃娃数量：提高 `PRIZE_COUNT`。

## 6. 部署说明

### 6.1 静态服务器部署

项目是纯静态文件，可直接部署到任意静态文件服务器，例如：

- Nginx
- Apache
- Caddy
- GitHub Pages
- Cloudflare Pages
- Vercel 静态站点
- 内部对象存储静态托管

部署目录需要包含：

```text
index.html
styles.css
manifest.webmanifest
src/
```

### 6.2 Docker 镜像部署

项目已提供 `Dockerfile` 和 `nginx.conf`，使用 Nginx 托管静态文件。

#### 6.2.1 通用镜像命令

以下命令在 Windows、Linux 和 macOS 上一致，区别主要在 Docker 的安装方式和终端环境。

进入项目根目录：

```bash
cd claw-arena-demo
```

构建镜像：

```bash
docker build -t claw-arena-demo:latest .
```

如果 Docker Hub 访问不稳定，可通过构建参数切换到可访问的 Nginx 基础镜像源：

```bash
docker build --build-arg NGINX_IMAGE=nginx:1.27-alpine -t claw-arena-demo:latest .
```

当内部仓库或镜像加速服务已经同步了 Nginx 镜像时，也可以替换为内部地址：

```bash
docker build --build-arg NGINX_IMAGE=registry.example.com/library/nginx:1.27-alpine -t claw-arena-demo:latest .
```

启动容器：

```bash
docker run --rm -p 8080:80 claw-arena-demo:latest
```

访问：

```text
http://localhost:8080/
```

后台运行：

```bash
docker run -d --name claw-arena-demo -p 8080:80 claw-arena-demo:latest
```

停止容器：

```bash
docker stop claw-arena-demo
```

删除镜像：

```bash
docker rmi claw-arena-demo:latest
```

#### 6.2.2 Windows 部署

推荐环境：

- Windows 10/11 64 位。
- Docker Desktop for Windows。
- WSL 2 后端。
- PowerShell、Windows Terminal 或 WSL 终端。

安装步骤：

1. 安装 Docker Desktop for Windows。
2. 启动 Docker Desktop。
3. 在 Docker Desktop 设置中确认使用 WSL 2 backend。
4. 打开 PowerShell 或 Windows Terminal。
5. 进入项目目录。

PowerShell 示例：

```powershell
cd D:\git\claw-arena-demo
docker build -t claw-arena-demo:latest .
docker run --rm -p 8080:80 claw-arena-demo:latest
```

访问：

```text
http://localhost:8080/
```

后台运行：

```powershell
docker run -d --name claw-arena-demo -p 8080:80 claw-arena-demo:latest
```

查看运行状态：

```powershell
docker ps
```

查看日志：

```powershell
docker logs claw-arena-demo
```

停止容器：

```powershell
docker stop claw-arena-demo
```

Windows 常见问题：

- 如果提示 `docker` 命令不存在，说明 Docker Desktop 未安装、未启动，或终端需要重新打开。
- 如果端口 `8080` 被占用，可改用 `-p 8081:80`，然后访问 `http://localhost:8081/`。
- 如果公司网络无法访问 Docker Hub，需要配置 Docker Desktop 代理或镜像源。
- 如果报错 `failed to fetch oauth token`、`auth.docker.io/token` 或 `registry-1.docker.io` 连接超时，说明 Docker Hub 鉴权服务不可达。可在 Docker Desktop 的 Settings -> Resources -> Proxies 中配置代理，或在 Settings -> Docker Engine 中配置可用的 registry mirror。
- 配置镜像源后建议先执行 `docker pull nginx:1.27-alpine` 验证基础镜像是否能拉取，再重新执行 `docker build`。
- 如果公司有内部镜像仓库，可使用 `--build-arg NGINX_IMAGE=内部仓库地址/nginx:1.27-alpine` 指定基础镜像。
- 当前 Three.js 依赖 CDN，容器启动后客户端浏览器仍需能访问 `https://unpkg.com`。

#### 6.2.3 Linux 部署

推荐环境：

- Ubuntu、Debian、CentOS、Rocky Linux、AlmaLinux 等主流发行版。
- Docker Engine。
- 普通用户加入 `docker` 用户组，或使用 `sudo docker`。

Ubuntu/Debian 安装示例：

```bash
sudo apt update
sudo apt install -y docker.io
sudo systemctl enable --now docker
```

如果希望当前用户免 `sudo` 执行 Docker：

```bash
sudo usermod -aG docker "$USER"
newgrp docker
```

进入项目目录并构建：

```bash
cd /path/to/claw-arena-demo
docker build -t claw-arena-demo:latest .
```

启动容器：

```bash
docker run -d --name claw-arena-demo -p 8080:80 claw-arena-demo:latest
```

访问：

```text
http://服务器IP:8080/
```

本机访问：

```text
http://localhost:8080/
```

查看状态和日志：

```bash
docker ps
docker logs claw-arena-demo
```

停止和删除容器：

```bash
docker stop claw-arena-demo
docker rm claw-arena-demo
```

Linux 常见问题：

- 如果提示权限不足，可使用 `sudo docker ...`，或将用户加入 `docker` 组。
- 云服务器需要在安全组或防火墙中放行 `8080` 端口。
- 如果端口被占用，可改用 `-p 8081:80`。
- 如果构建时拉取 `nginx:1.27-alpine` 失败，需要检查 Docker Hub 网络访问。
- 如果无法访问 `auth.docker.io` 或 `registry-1.docker.io`，需要配置 Docker daemon 代理或 registry mirror。
- 配置 daemon 后执行 `sudo systemctl restart docker`，再运行 `docker pull nginx:1.27-alpine` 验证。
- 在内网服务器上部署时，可以在一台能访问 Docker Hub 的机器上执行 `docker pull nginx:1.27-alpine` 和 `docker save nginx:1.27-alpine -o nginx-1.27-alpine.tar`，复制到目标机器后执行 `docker load -i nginx-1.27-alpine.tar`，再构建业务镜像。

#### 6.2.4 macOS 部署

推荐环境：

- macOS 12 或更高版本。
- Docker Desktop for Mac。
- Terminal、iTerm2 或其他 shell。

安装步骤：

1. 安装 Docker Desktop for Mac。
2. 启动 Docker Desktop，等待状态变为 Running。
3. 打开 Terminal。
4. 进入项目目录。

构建和运行：

```bash
cd /path/to/claw-arena-demo
docker build -t claw-arena-demo:latest .
docker run --rm -p 8080:80 claw-arena-demo:latest
```

访问：

```text
http://localhost:8080/
```

后台运行：

```bash
docker run -d --name claw-arena-demo -p 8080:80 claw-arena-demo:latest
```

查看状态和日志：

```bash
docker ps
docker logs claw-arena-demo
```

停止容器：

```bash
docker stop claw-arena-demo
```

macOS 常见问题：

- 如果提示 `Cannot connect to the Docker daemon`，通常是 Docker Desktop 尚未启动完成。
- Apple Silicon 和 Intel Mac 都可使用该 Dockerfile，`nginx:1.27-alpine` 支持多架构镜像。
- 如果端口 `8080` 被占用，可改用 `-p 8081:80`。
- 如果构建时报 `failed to fetch oauth token` 或 Docker Hub 连接超时，可在 Docker Desktop 的 Settings -> Resources -> Proxies 中配置代理，或使用可访问的镜像仓库地址作为 `NGINX_IMAGE` 构建参数。

#### 6.2.5 Docker Hub 访问失败处理

如果构建时报错类似：

```text
failed to fetch oauth token
Post "https://auth.docker.io/token": dial tcp ... connectex
```

说明 Docker 正在拉取 `nginx:1.27-alpine` 基础镜像，但当前网络无法访问 Docker Hub 的鉴权服务。可按以下顺序处理：

1. 验证 Docker Hub 是否可访问：

```bash
docker pull nginx:1.27-alpine
```

2. 如果拉取失败，配置 Docker Desktop 或 Docker daemon 的代理。

3. 如果有可用的镜像加速器或内部仓库，使用 `NGINX_IMAGE` 构建参数：

```bash
docker build --build-arg NGINX_IMAGE=registry.example.com/library/nginx:1.27-alpine -t claw-arena-demo:1.0 .
```

4. 如果目标机器不能联网，可在可联网机器上导出基础镜像：

```bash
docker pull nginx:1.27-alpine
docker save nginx:1.27-alpine -o nginx-1.27-alpine.tar
```

复制到目标机器后导入：

```bash
docker load -i nginx-1.27-alpine.tar
docker build -t claw-arena-demo:1.0 .
```

### 6.3 Docker Compose 示例

可新建 `docker-compose.yml`：

```yaml
services:
  claw-arena-demo:
    image: claw-arena-demo:latest
    build:
      context: .
    ports:
      - "8080:80"
    restart: unless-stopped
```

启动：

```bash
docker compose up -d --build
```

停止：

```bash
docker compose down
```

### 6.4 部署注意事项

- 当前 Three.js 从 CDN 加载，部署环境需要允许访问 `https://unpkg.com`。
- 如果生产环境网络无法访问 CDN，应将 Three.js 和 addons 下载到本地，并更新 `index.html` 中的 import map。
- 该 Demo 不包含服务端账户、支付、库存持久化和真实订单逻辑。
- 当前余额、抓取结果和娃娃状态只存在浏览器运行时内存中，刷新页面会重置。

## 7. 移动端交互说明

- 方向按钮和其他高频点击控件不应触发移动浏览器的双击页面缩放。
- 控制按钮使用 `touch-action: manipulation`，让连续点击保持在游戏控制层。
- Three.js 画布继续保留自己的触摸处理，用于拖拽旋转视角和双指缩放 3D 相机。

## 8. 后续迭代建议

- 增加本地化 Three.js 依赖，支持完全离线部署。
- 增加真实物理引擎，例如 cannon-es 或 rapier，提升掉落和碰撞真实性。
- 增加移动端虚拟摇杆。
- 增加抓取历史和奖品背包。
- 增加后端接口，用于余额、订单、奖品库存和概率策略管理。
- 增加运营配置面板，动态调整概率、娃娃数量和可抓区域。
- 增加自动化测试和视觉回归截图。
