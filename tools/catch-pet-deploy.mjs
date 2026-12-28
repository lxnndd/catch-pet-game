// ============ 抓宠游戏 · 统一部署脚本（复用云服务器部署引擎） ============
// node tools/catch-pet-deploy.mjs          # sha256 增量打包直传 + 按需重启
// node tools/catch-pet-deploy.mjs --full   # 全量重传并强制重启服务
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { deployApp, collectDir } = await import(
  pathToFileURL('C:/Users/10709/Desktop/AI/云服务器部署/deploy-core.mjs').href
);

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = join(HERE, '..', 'app');

await deployApp({
  service: 'catch-pet',
  description: 'catch-pet static game server (zhuachong)',
  port: 8727,
  appDir: '/opt/catch-pet/app',
  env: {
    PORT: '8727',
    ROOT: '/opt/catch-pet/app/site',
    LOG_DIR: '/opt/catch-pet/log',
    DATA_DIR: '/opt/catch-pet/data',
  },
  extraDirs: ['/opt/catch-pet/log', '/opt/catch-pet/data'],
  files: [
    { local: join(APP_DIR, 'server.mjs'), rel: 'server.mjs' },
    ...collectDir(join(APP_DIR, 'site'), 'site'),
  ],
  verifyPaths: [
    '/css/base.css',
    '/css/modals.css',
    '/data/game-data.js',
    '/data/ability-data.js',
    '/data/story-kanto.js',
    '/data/story-johto.js',
    '/data/story-hoenn.js',
    '/data/story-sinnoh.js',
    '/data/story-unova.js',
    '/data/story-kalos.js',
    '/data/story-alola.js',
    '/data/story-galar.js',
    '/data/story-paldea.js',
    '/js/config-worlds.js',
    '/js/battle-abilities.js',
    '/js/story-quests.js',
    '/js/input-boot.js',
    '/assets/world/house_small.webp',
    '/assets/world/hosp_center.webp',
    '/assets/world/tex_grass_temperate.webp',
    '/assets/arena/arena_plain.webp',
    '/assets/arena/pad_grass.webp',
    '/assets/home_ranch_bg.webp',
    '/assets/home_nursery_bg.webp',
    '/assets/egg_normal.webp',
    '/assets/egg_ready.webp',
  ],
});
