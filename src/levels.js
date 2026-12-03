// 六個關卡：每關三波，n = 一般、f = 快速、t = 坦克、b = 大魔王
export const LEVELS = [
  { theme: 'carnival', name: '夜晚遊樂園', waves: ['nnn', 'nnnf', 'nnffn'] },
  { theme: 'candy', name: '糖果森林', waves: ['nnfn', 'nffnn', 'tnfnf'] },
  { theme: 'snow', name: '冰雪村莊', waves: ['ntnf', 'ffntn', 'ttnffn'] },
  { theme: 'beach', name: '夕陽海灘', waves: ['fffn', 'tnffnn', 'ttffnn'] },
  { theme: 'graveyard', name: '南瓜墓園', waves: ['nntffn', 'tfftnn', 'ttfffnn'] },
  { theme: 'moon', name: '月球基地', waves: ['tffnn', 'ttffnn', 'bnf'] }
];
const TYPE_CODES = { n: 'normal', f: 'fast', t: 'tank', b: 'boss' };

export const STATION_NAMES = {
  child: [
    ['迎賓大道', '彩旗市集', '摩天輪前廣場'],
    ['糖霜小路', '棒棒糖林', '糖果工坊外'],
    ['雪村入口', '冰晶步道', '村落深處'],
    ['沙灘入口', '棕櫚步道', '海岸觀景點'],
    ['南瓜小徑', '提燈墓園', '幽光隘口'],
    ['登陸區', '月面通道', '基地前線']
  ],
  adult: [
    ['園區入口', '廢棄商街', '設施封鎖線'],
    ['廠區入口', '貨運通道', '加工區防線'],
    ['隔離區入口', '營地通道', '暴雪封鎖線'],
    ['撤離入口', '海岸公路', '海岸封鎖線'],
    ['墓園外圍', '廢墟通道', '墓園深處'],
    ['登陸區', '前哨通道', '基地防線']
  ]
};

export function waveTypes(levelIndex, waveIndex) { return [...LEVELS[levelIndex].waves[waveIndex]].map(c => TYPE_CODES[c]); }

// 同時在場上的殭屍上限，避免太多造成卡頓
export const MAX_ALIVE = 6;

export function loadProgress(storage) { try { return Math.min(LEVELS.length, Math.max(1, Number(storage.getItem('monster-unlocked')) || 1)); } catch { return 1; } }
export function saveProgress(storage, unlocked) { try { storage.setItem('monster-unlocked', String(unlocked)); } catch {} }
