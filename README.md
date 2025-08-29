# PigymSandbox

<div style="text-align: center;">
    <a href="README.md">English</a> | <a href="README.zh_CN.md">Chinese</a>
</div>

<img src="./doc/assets/demo.gif" alt="Project Demo" style="width: 100%; height: auto;">

PigymSandbox is an innovative project designed to offer a robust sandbox environment for game development and prototyping. By integrating multiple service components, this project efficiently manages data and resources.

## 💡 Background

PigymSandbox is dedicated to addressing core challenges in embodied intelligence R&D and commercialization:

- **For Researchers**: Provides a scalable asynchronous parallel sandbox environment that decouples robotic behavior logic (LLM + behavior tree) from physical hardware, supporting large-scale algorithm verification and "privileged observation" debugging, increasing research and development efficiency by 200%.

- **For Commercial Ecosystems**: Creates a virtual entry point for physical robots, reducing customer acquisition costs through low-threshold interactive experiences, and provides infrastructure for UGC content, developer communities, and value-added services, fostering the transformation of technology to the market.

- **Technological Foresight**: Supports the evolution of full-stack capabilities in perception, ethics, collaboration, and other embodied intelligence areas through modular architecture, becoming a critical bridge between academic frontiers and industrial applications.

- **Exploration Capabilities**: By conducting experiments on spatial and multi-agent interactions, we uncover the potential and application scenarios of AI in complex dynamic environments, thereby promoting further innovation and breakthroughs in intelligent technology.

> The project not only addresses the "testing difficulty and high cost" bottleneck of algorithm teams but also builds a "virtual experience-user growth-ecosystem expansion" commercial flywheel, propelling robotic technology from the lab to large-scale application.

## ✨ Features

- **Decoupled Frontend and Backend Architecture**: The backend handles sandbox simulation, while the frontend comprises the game display and the management panel for intelligent agents.

- **Asynchronous Parallel Simulations in Backend**: Every intelligent agent makes autonomous decisions without waiting for others, facilitating efficient simulation.

- **State Synchronization and Real-time Rendering**: The frontend displays the sandbox's real-time performance, allowing users to monitor the simulation as it runs.

- **Synchronized with Real-world Clock**: Multiple intelligent agents operate in parallel while synchronizing with the real-world clock, enhancing simulation realism.

- **Core Values**:

  - **Efficiency Boost**: Upgrade from the sequential synchronous execution of the Stanford Intelligent Town project to asynchronous parallel execution, significantly enhancing simulation efficiency.
  - **Frontend and Backend Separation**: Compute-intensive simulations are processed in the backend, while the frontend offers a web-based interface for monitoring, debugging, and controlling.
  - **Real-Time Monitoring**: Monitor simulation progress in real-time without waiting for it to complete.
  - **Support for Future Expansion Needs**: Unlike the original Intelligent Town project, which lacks code architecture design and engineering optimization, this sandbox supports future integration of modules for Perception, Understanding, Decision-Making, Action, Learning, Coordination, Ethics, etc. It includes:
    - Language-driven item behavior.
    - Using @attributes to reference predefined agent or item attributes.
    - Enhanced logic check for agent attributes and item interactions (ensuring agent attributes exist).

- **Generate Operation Reports**

## 🚀 Quick Start

### **Requirements**

- [Docker](https://docs.docker.com/engine/install/) (version 20.10.0+)
- [Docker Compose](https://docs.docker.com/compose/install/) (version 2.0.0+)
- Port `5003` and `8000` available (modifiable in [docker-compose.yaml](./docker-compose.yaml))

### Model Key Configuration

Add a LLM key configuration, which can be set by default from the backend [config.yaml](./conf/sandbox/config.yaml) following or modified through the webpage interface.

```yaml
llm:
  base_url: ...
  api_key: ...
  model_name: gpt-4o // LLM used in the project must support both Visual Multimodality and ToolCall
```

### **Running**

```bash
# Init and start the project
sh run.sh
```

### **Expected Output**

After successful startup, you should see:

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

👉 **Open in browser:** [http://127.0.0.1:5003](http://127.0.0.1:5003)

## 📌 Documentation

1. [Map Creation Guide](./doc/map.md)

## 🔄 Roadmap

| Emoji                               | Module                                               |
| ----------------------------------- | ---------------------------------------------------- |
| **🧠 1. Long-term Memory**          | Persistent Memory System                             |
|                                     | → Episodic/Semantic memory storage                   |
|                                     | → Contextual retrieval & forgetting mechanisms       |
| **😊 2. Personality & Emotion**     | Dynamic Traits Engine                                |
|                                     | → Big Five personality modeling (OCEAN)              |
|                                     | → Emotion decay/trigger rules (Plutchik wheel)       |
| **🤝 3. Multi-Agent Collaboration** | Swarm Intelligence Framework                         |
|                                     | → **Perception**: Shared environment sensing         |
|                                     | → **Ethics**: Bias/conflict resolution protocols     |
|                                     | → **Learning**: Cross-agent knowledge transfer       |
| **🌍 4. Dynamic Environment**       | Event-Driven World Simulation                        |
|                                     | → Climate/terrain                                    |
|                                     | → Disaster scenarios (e.g., resource scarcity)       |
| **🛠️ 5. Object Interaction**        | Physics-Based Interaction Engine                     |
|                                     | → Tool use/creation (e.g., crafting primitive tools) |
| **🔌 6. External API**              | Interoperability Layer                               |
|                                     | → REST/gRPC 接口 for 3rd-party agents                |
|                                     | → Sandboxed plugin system (security-focused)         |

## ✉️ Hiring

The company is actively expanding and looking for talented developers to join us. If you are interested in our project and wish to work in a dynamic and innovative environment, please contact us.

**Email**: hr@hightorque.cn

## 🙏 Acknowledgments

Special thanks to projects for their inspiration, which greatly aided our project.

- [https://github.com/joonspk-research/generative_agents](https://github.com/joonspk-research/generative_agents)
- [https://github.com/OpenBMB/AgentVerse?tab=readme-ov-file](https://github.com/OpenBMB/AgentVerse?tab=readme-ov-file)
- [https://phaser.io](https://phaser.io)

## 🗣️ Discussion

For more information or if you have any questions, please contact us via the method below.You can scan the QR code above to get in touch with us.We look forward to your feedback!

<img src="doc/assets/qrcode.png" alt="Contact QR Code" width="200" height="200">

## License

This project is licensed under the terms of the [MIT license](./LICENSE)
