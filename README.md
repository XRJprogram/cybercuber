# cybercuber

极简建筑感魔方竞速计时工作站，设计语言参考 `xrjprogram.github.io` 主页面，全面增强 csTimer 核心与进阶功能。

## 下载 PC 客户端（Tauri v2，约 3–5 MB）

前往 [Releases](https://github.com/XRJprogram/cybercuber/releases/latest) 下载：

- `cybercuber_2.0.3_x64-setup.exe`（Windows NSIS 安装版，免管理员权限）
- `cybercuber_2.0.3_x64_en-US.msi`（Windows MSI 安装包）
- `cybercuber-Portable-2.0.3-x64.exe`（免安装便携单文件）

桌面端基于 **Tauri v2** + 系统自带 WebView2（相比 Electron 体积缩小 95%+），数据按会话拆分保存在本机 `%APPDATA%\cybercuber\`：

- `settings.json`：全局设置与自定义快捷键
- `index.json`：会话目录与当前激活会话
- `sessions/<id>.json`：每个会话独立一个 JSON 文件，离线可用（自动无损迁移旧版 `data.json`）。

## 直接使用（网页 / 本地）

- 支持 **`file://` 协议直接双击打开** `index.html`，零构建、零外部 CDN 依赖，全部字体与脚本均已本地化。
- 也支持任意静态 HTTP 服务或 GitHub Pages 部署。

## 主要功能

- **高精度计时引擎**：WCA 完整状态机、冻结延迟 0–550ms、双手垫模式（默认左右 `Ctrl`）、手动录入（支持 `1234`、`1:02.34+`、`DNF`）、WCA 15 秒观察与 8s/12s 提示音/语音、1–6 段分段计时、运行中隐藏时间、专注模式（`F`）。
- **全项目打乱与 2D/3D 预览**：覆盖 `2x2`–`7x7`、`3x3 OH/BLD/FMC`、`Pyraminx`、`Skewb`、`Square-1`、`Clock`、`Megaminx`、专项子集与 PLL/OLL 训练；内置真实状态模拟展开图与半透明无边框可拖拽 **3D 魔方画布**（魔表为双面 2D 预览）。
- **统计与图表**：`BEST` / `MEAN` / `AO5` / `AO12` / `AO25` / `AO50` / `AO100` / `AO500` / `AO1000`、去极值均值、中位数、标准差、`BPA`/`WPA` 实时预测、目标达成率、悬停趋势图、直方图与分段占比条。
- **训练与辅助工具**：21 个 PLL、全部 57 个 OLL、17 个 SQ1 公式与 20 个高阶/其他常用公式库（含 4x4/5x5/6x6 翻棱与特殊情况），Web Audio 前瞻节拍器（30–320 BPM、Tap 测速），16 周训练量热力图。
- **csTimer 数据互通**：完整支持 csTimer JSON 格式导入/导出、本地完整备份 JSON、会话 CSV 导出与多步撤销（`Ctrl+Z`）。
- **自定义快捷键**：点击说明弹窗（`?`）中的按键徽章并按下新键即可重绑定，自动阻止冲突。
- **外观与双语**：LIGHT（纸墨白）/ DARK（深空反色）/ AUTO 主题切换与中/英文切换（位于设置弹窗内）。

## 本地构建 Tauri 桌面端

```bash
npm install
npm run build
```

推送形如 `v2.0.0` 的标签至 GitHub 会自动触发 `.github/workflows/release.yml` 构建并发布到 Releases。
