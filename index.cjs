// mods/visualizer-motionlab/index.cjs
// 主入口：只做一件事 —— 把操作台的「一键导出」转成宿主的 api.render.exportVideo。
// 导出的画面就是 Folia 当前看到的那一套（样式 + 设置 + 歌词 + 主题），所以操作台写完设置再导出即可。

'use strict';

/** @param {import('../folium').FoliumMainApi} api */
module.exports = function activate(api) {
  const log = (level, ...args) => {
    try {
      const fn = api && api.log && api.log[level];
      if (typeof fn === 'function') fn.call(api.log, ...args);
    } catch { /* 忽略 */ }
  };

  const clean = (spec) => {
    const out = {};
    if (!spec || typeof spec !== 'object') return out;
    if (spec.codec === 'vp9' || spec.codec === 'prores') out.codec = spec.codec;
    ['width', 'height', 'fps', 'startSec', 'endSec'].forEach((key) => {
      const value = Number(spec[key]);
      if (Number.isFinite(value)) out[key] = value;
    });
    if (spec.background === 'theme' || spec.background === 'transparent') out.background = spec.background;
    return out;
  };

  api.rpc.handle('export-video', async (spec) => {
    if (!api.render || typeof api.render.exportVideo !== 'function') {
      log('warn', '宿主没有 api.render.exportVideo，导出不可用');
      return { ok: false, error: 'export-unsupported' };
    }
    try {
      const result = await api.render.exportVideo(clean(spec));
      log('info', '导出结束', result && result.outputPath);
      return {
        ok: Boolean(result && result.ok),
        path: (result && result.outputPath) || '',
        error: (result && result.error) || '',
        frames: (result && result.frameCount) || 0,
        warnings: (result && result.warnings) || [],
      };
    } catch (error) {
      log('warn', '导出失败', error);
      return { ok: false, error: String((error && error.message) || error) };
    }
  });

  if (typeof api.onDispose === 'function') {
    api.onDispose(() => {});
  }

  log('info', `visualizer-motionlab ${api.manifest.version}：一键导出接到 api.render.exportVideo`);
};
