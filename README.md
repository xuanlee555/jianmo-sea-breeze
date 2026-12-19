# 海风罐头

风物商店及海风罐头两个入口与场景源码。

## 使用方法

在 `output/海风罐头/` 中打开 `风物商店.html` 或 `海风罐头.html` 即可浏览。使用支持 WebGL 的现代浏览器。

编辑 `src/` 内的模型、印刷图案、交互和页面模板。使用 Node.js 20+ 与 npm，进入上述目录运行 `npm install`，随后 `npm run build` 同时写出两个入口。`package.json` 已指定 Three.js、esbuild 版本。未收录社交平台文案和明信片输出。

## 归档范围

两份网页为同一套源码构建，原目录未留锁文件。不含视频、渲染帧序列、日志、虚拟环境、已安装的包和可再生缓存。

## 许可与素材

[MIT 许可](LICENSE)适用于本项目的原创代码。分发代码时请保留版权和许可全文。

场景几何、罐头标签和印刷图案由 `src/model.js` 与 `src/print.js` 绘制，海浪与音乐由 `src/app.js` 用 Web Audio 合成。页面使用系统字体。未附独立的模型、字体、图片或音乐文件。导出的明信片和录音不另授 MIT 许可。

两份独立网页均内嵌 [Three.js](https://github.com/mrdoob/three.js) 0.186.0 和[原始 MIT 许可](THREE-LICENSE.txt)，包括 RoomEnvironment。再分发网页时请保留内嵌许可。
