# 河谷纪事

一款以城镇经营和探索为主的中文单人游戏。选择大唐、法兰克或拜占庭，从一名村民和一座城镇中心起步，采集资源、扩建聚落、救援并探索海岸。

![开局界面](docs/lobby.png)

## 开始游戏

下载并解压仓库，使用桌面版 Chrome 打开 [index.html](index.html)。浏览器版自带地图、人物和建筑素材，无需编译原生引擎。

- 点空地移动，右键只移动，Esc 停步，空格定位。
- 通过左上角国家菜单保存退出。存档保存在本机浏览器，继续游戏时请使用同一浏览器和打开路径。
- 每座建筑独立升级。哨塔可逐步升为箭塔、1 门、2 门和 4 门炮塔。试射时各门轮流开火。

![四门炮塔试射](docs/turret-four.png)

## 项目与文档

- [玩法、开发记录与原生构建](OPENAGE.md) · [建筑与角色图鉴](fieldguide.html) · [城镇中心图鉴](centers.html)
- [规则对照与设计笔记](game-review.html) 记录参考游戏和设计建议，实际功能以浏览器版为准。
- [浏览器测试](tests/) 使用 Node.js、playwright-core 和本机 Chrome。执行 `npm install --no-save --package-lock=false playwright-core`，然后运行 `node tests/turrets.cjs` 或 `node tests/estates.cjs`。测试使用独立的浏览器上下文。
- [原生演示](native/) 单独验证寻路与救援。首次在 macOS 上运行 `./native/prepare.sh` 获取指定版本的 openage 和 nyan 并应用补丁，然后按开发记录运行 `./build-local.sh` 和 `./verify.sh`。已有同名目录会跳过。

## 素材与许可

仓库保留原有 [Apache 2.0 许可证](LICENSE)。第三方代码、素材及其衍生内容各自沿用相应许可，参见[美术署名](art/credits.html)、[openage 声明](native/openage/copying.md)和 [nyan 声明](native/nyan/copying.md)。原生补丁分别随上游适用 [GPLv3+](native/GPLv3) 和 [LGPLv3+](native/LGPLv3)。两张炮塔图由项目方提供，未核实其再分发授权。
