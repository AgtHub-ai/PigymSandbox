# PigymSandbox

<div style="text-align: center;">
    <a href="README.md">英文版</a> | <a href="README.zh_CN.md">中文版</a>
</div>

<img src="./doc/assets/demo.gif" alt="项目演示" style="width: 100%; height: auto;">

PigymSandbox 是一个创新项目，旨在为游戏开发和原型设计提供强大的沙盒环境。通过整合多个服务组件，该项目高效管理数据和资源。

## 💡 背景

PigymSandbox 致力于解决具身智能研发与商业化中的核心痛点：

- **对研究人员**：提供可扩展的异步并行沙盒环境，实现机器人行为逻辑（LLM+行为树）与物理硬件的解耦，支持大规模算法验证与“特权观测”调试，将研发效率提升 200%。

- **对商业生态**：打造物理机器人的虚拟入口，通过低门槛交互体验降低获客成本，并为 UGC 内容、开发者社区及增值服务提供基础设施，推动技术向市场的转化。

- **技术前瞻**：通过模块化架构支持感知、伦理、协作等具身智能全栈能力演进，成为连接学术前沿与产业应用的关键桥梁。

- **探索能力**：通过在空间和多智能体交互上的实验，挖掘 AI 在复杂动态环境中的潜力和应用场景，从而推动智能技术的进一步创新和突破。

> 项目不仅解决了算法团队"测试难、成本高"的瓶颈，更构建了"虚拟体验-用户增长-生态扩展"的商业飞轮，推动机器人技术从实验室走向规模化应用。

## ✨ 特性

- **前端与后端分离架构**：后端负责沙盒模拟，前端包括游戏显示和智能代理管理面板。

- **后端异步并行模拟**：每个智能代理独立决策，无需等待其他人，促进高效模拟。

- **状态同步与实时渲染**：前端显示沙盒的实时表现，使用户能够监控正在运行的模拟。

- **与现实世界时钟同步**：多个智能代理同步于现实世界时钟并行运行，增强模拟现实感。

- **核心价值**：

  - **效率提升**：从斯坦福智能城项目的顺序同步执行升级到异步并行执行，显著提高模拟效率。
  - **前端与后端分离**：计算密集型模拟在后端处理，前端提供基于 Web 的接口用于监控、调试和控制。
  - **实时监控**：无需等待完成即可实时监控模拟进度。
  - **支持未来扩展需求**：该沙盒支持感知、理解、决策、行动、学习、协调、伦理等模块的未来集成，且包括：
    - 基于语言的物品行为。
    - 使用@attributes 引用预定义的代理或物品属性。
    - 增强代理属性和物品互动的逻辑检查（确保代理属性存在）。

- **生成操作报告**

## 🚀 快速开始

### **要求**

- [Docker](https://docs.docker.com/engine/install/) (版本 20.10.0+)
- [Docker Compose](https://docs.docker.com/compose/install/) (版本 2.0.0+)
- 端口`5003`和`8000`可用（可在[docker-compose.yaml](./docker-compose.yaml)中修改）

### 模型关键配置

添加一个 LLM 关键配置，可以在后端[config.yaml](./conf/sandbox/config.yaml)中默认设置或通过网页界面修改。

```yaml
llm:
  base_url: ...
  api_key: ...
  model_name: gpt-4o // 项目中使用的LLM必须支持视觉多模态和ToolCall
```

### **运行**

```bash
# 初始化并启动项目
sh run.sh
```

### **预期输出**

成功启动后，您应该看到：

```
sh run.sh
[+] Building 0.0s (0/0)                    docker:desktop-linux
[+] Running 8/0
 ✔ Container redis           Running       0.0s
 ✔ Container zookeeper       Running       0.0s
 ✔ Container pygim-frontend  Running       0.0s
 ✔ Container mongodb         Running       0.0s
 ✔ Container minio           Running       0.0s
 ✔ Container mysql           Running       0.0s
 ✔ Container kafka           Running       0.0s
 ✔ Container pygim-backend   Running       0.0s
init MinIO...
Added `myminio` successfully.
Bucket created successfully `myminio/test`.
Access permission for `myminio/test` is set to `download`
finish MinIO initialization...
Waiting for the service to be healthy...
Waiting for the service to be healthy...
Waiting for the service to be healthy...
The service is healthy!
Install demo...
success initialization!
finish start service！
Open in browser: http://127.0.0.1:5003
```

👉 **在浏览器中打开：** [http://127.0.0.1:5003](http://127.0.0.1:5003)

## 📌 文档

1. [地图制作指南](./doc/地图制作.md)

## 🔄 路线图

| 表情符号             | 模块                                |
| -------------------- | ----------------------------------- |
| **🧠 1. 长期记忆**   | 持久记忆系统                        |
|                      | → 情节/语义记忆存储                 |
|                      | → 情境检索和遗忘机制                |
| **😊 2. 个性与情感** | 动态性状引擎                        |
|                      | → 大五人格建模（OCEAN）             |
|                      | → 情感衰减/触发规则（普鲁奇克轮）   |
| **🤝 3. 多代理合作** | 群体智能框架                        |
|                      | → **感知**：共享环境感知            |
|                      | → **伦理**：偏见/冲突解决协议       |
|                      | → **学习**：跨代理知识转移          |
| **🌍 4. 动态环境**   | 事件驱动的世界模拟                  |
|                      | → 气候/地形                         |
|                      | → 灾难情境（例如资源稀缺）          |
| **🛠️ 5. 对象交互**   | 基于物理的互动引擎                  |
|                      | → 工具使用/创造（例如制作原始工具） |
| **🔌 6. 外部 API**   | 互操作性层                          |
|                      | → 为第三方代理提供 REST/gRPC 接口   |
|                      | → 沙盒插件系统（安全性重点）        |

## ✉️ 招聘

公司正在积极扩展，寻找有才华的开发者加入我们。如果您对我们的项目感兴趣并希望在动态和创新的环境中工作，请联系我们。

**邮箱**：hr@hightorque.cn

## 🙏 鸣谢

特别感谢以下项目的启发，大大帮助了我们的项目。

- [https://github.com/joonspk-research/generative_agents](https://github.com/joonspk-research/generative_agents)
- [https://github.com/OpenBMB/AgentVerse?tab=readme-ov-file](https://github.com/OpenBMB/AgentVerse?tab=readme-ov-file)
- [https://phaser.io](https://phaser.io)

## 🗣️ 讨论

有关更多信息或者如果您有任何问题，请通过以下方式联系我们。您可以扫描上面的二维码与我们联系。我们期待您的反馈！

<img src="doc/assets/qrcode.png" alt="联系二维码" width="200" height="200">

## 许可证

本项目采用[MIT 许可证](./LICENSE)进行授权
