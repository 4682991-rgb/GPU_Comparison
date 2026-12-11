#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const USAGE = `Usage: node scripts/import-gpus.mjs --source <all_gpus.json> [options]

Options:
  --source   Path to the dbgpu JSON export (required)
  --curated  Curated overrides JSON (default: scripts/data/curated.json)
  --out      Output JSON (default: src/data/gpus.json)
  --help     Show this message

See README.md ("Updating the dataset") for how to produce all_gpus.json.`;

const args = process.argv.slice(2);
const readArg = (name) => {
  const index = args.indexOf(`--${name}`);
  if (index === -1) return undefined;
  const value = args[index + 1];
  return value && !value.startsWith('--') ? value : undefined;
};

if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}

const sourceArg = readArg('source');
if (!sourceArg) {
  console.error(USAGE);
  process.exit(1);
}

const curatedPath = resolve(readArg('curated') ?? join(projectRoot, 'scripts/data/curated.json'));
const outputPath = resolve(readArg('out') ?? join(projectRoot, 'src/data/gpus.json'));
const allPath = resolve(sourceArg);

const curated = JSON.parse(readFileSync(curatedPath, 'utf8'));

const curatedDbNames = new Set([
  'GeForce RTX 5090',
  'GeForce RTX 5080',
  'GeForce RTX 5070 Ti',
  'GeForce RTX 5070',
  'GeForce RTX 4090',
  'GeForce RTX 4080 SUPER',
  'GeForce RTX 4070 Ti',
  'GeForce RTX 4070 SUPER',
  'GeForce RTX 4070',
  'GeForce RTX 4060 Ti 16 GB',
  'GeForce RTX 4060',
  'GeForce RTX 3080 Ti',
  'GeForce RTX 3080',
  'GeForce RTX 3070',
  'GeForce RTX 3060 Ti',
  'GeForce RTX 3060 12 GB',
  'Radeon RX 9070 XT',
  'Radeon RX 9070',
  'Radeon RX 7900 XTX',
  'Radeon RX 7900 XT',
  'Radeon RX 7800 XT',
  'Radeon RX 7700 XT',
  'Radeon RX 7600',
  'Radeon RX 6950 XT',
  'Radeon RX 6800 XT',
  'Arc B580',
  'Arc B570',
  'Arc A770',
  'Arc A750',
  'Arc A580',
]);

const data = JSON.parse(readFileSync(allPath, 'utf8'));
const brands = ['NVIDIA', 'AMD', 'Intel'];
const brandOrder = { NVIDIA: 0, AMD: 1, Intel: 2 };

const mobileExcluded =
  /mobile|max-q|laptop|notebook|embedded|integrated|\bgo\b|mobility|mxm|switch|playstation|xbox|console|\d+m\b|\d+mx\b/i;

const professionalFamily = (name) => {
  if (/^CMP\b/i.test(name)) return 'mining';
  if (/^Quadro\b/i.test(name)) return 'workstation';
  if (/^Tesla\b/i.test(name)) return 'datacenter';
  if (/\b(A100|H100)\b/i.test(name)) return 'datacenter';
  return null;
};

const excluded =
  /mobile|max-q|laptop|notebook|embedded|integrated|\bgo\b|mobility|quadro|tesla|titan|firepro|radeon pro|rtx a\d|arc pro|instinct|data center|jetson|playstation|xbox|console|ada generation|\bnvl\b|\bsxm\b|\bb[123]00\b|\bh[12]00\b|\ba100\b|\bl40\b|\bl4\b|graphics|radeon vega|radeon \d{3}m|\d+m\b|\d+s\b|\d+mx\b|\bmx\b|mx\d|mxm|radeon e\d|i7[45]0|i8[01]0|\bpro\b|ryzen|switch|\bgb\d+\b|\boem\b|\bnvs\b|mac edition|\brev\b|\bpci\b|\b6000d\b|\ba\d{1,2}\b|\ba800\b|\bh\d{3}\b|\bl\d+[a-z]*\b|xeon|arctic sound|dg1|h3c|xg310|pcie x1|bios|\d+a\b/i;

const nameKey = (name) =>
  name.toLowerCase().replace(/(\d+) gb/g, '$1gb').replace(/\s+/g, ' ').trim();

const completeness = (gpu) =>
  [gpu.thermal_design_power_w, gpu.suggested_psu_w].filter((value) => value !== null).length;

let candidates = data
  .filter((gpu) => brands.includes(gpu.manufacturer))
  .filter((gpu) => !mobileExcluded.test(gpu.name))
  .filter((gpu) => professionalFamily(gpu.name) !== null || !excluded.test(gpu.name))
  .filter((gpu) => String(gpu.release_date ?? '') >= '2010-01-01')
  .filter(
    (gpu) =>
      gpu.memory_bus_bits !== null &&
      gpu.memory_bandwidth_gb_s !== null &&
      gpu.single_float_performance_gflop_s !== null,
  )
  .filter((gpu) => !curatedDbNames.has(gpu.name));

const byName = new Map();
for (const gpu of candidates) {
  const key = nameKey(gpu.name);
  const previous = byName.get(key);
  if (!previous || completeness(gpu) > completeness(previous)) byName.set(key, gpu);
}
candidates = [...byName.values()];

const displayName = (name) =>
  name.replace(/(\d+)\s*GB/g, '$1GB').replace(/^(GeForce|Radeon)\s+/, '');

const consumerPrefix = /^(RTX|GTX|GTS|GT|HD|RX|R[3579]|Arc|VII)\b/;
const junkName = /\bm\d{3}|\b(ad|ga|gp|tu|gm|gk|gf)\d{3}\b|\bgpu\b|\bcmp\b|\bp1\d{2}\b|\bgrid\b|\bwii\b|\ba\d{1,2}[a-z]?\b/i;

candidates = candidates
  .map((gpu) => ({ ...gpu, display: displayName(gpu.name) }))
  .filter(
    (gpu) =>
      professionalFamily(gpu.display) !== null ||
      (consumerPrefix.test(gpu.display) && !junkName.test(gpu.display)),
  );

const slug = (value) =>
  value
    .toLowerCase()
    .replace(/(\d+)\s*gb/g, '$1gb')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const usedIds = new Set(curated.map((gpu) => gpu.id));

const archMap = {
  'Blackwell 2.0': 'Blackwell',
  'RDNA 4.0': 'RDNA 4',
  'RDNA 3.0': 'RDNA 3',
  'RDNA 2.0': 'RDNA 2',
  'Xe-HPG': 'Xe-HPG (Alchemist)',
  'Xe2-HPG': 'Xe2-HPG (Battlemage)',
};

const coreLabels = { NVIDIA: 'CUDA', AMD: 'Stream Processors', Intel: 'Xe Shaders' };

const technologiesFor = (brand, name, architecture, category, rayTracingCores) => {
  if (category !== 'consumer') {
    return category === 'workstation' && Number(rayTracingCores) > 0 ? ['RT'] : [];
  }

  if (brand === 'NVIDIA') {
    if (architecture === 'Blackwell' || architecture === 'Ada Lovelace') {
      return ['DLSS', 'DLSS FG', 'RT', 'FSR', 'FSR FG'];
    }
    if (architecture === 'Ampere') return ['DLSS', 'RT', 'FSR', 'FSR FG'];
    if (architecture === 'Turing') {
      return /^RTX/.test(name) ? ['DLSS', 'RT', 'FSR', 'FSR FG'] : ['FSR'];
    }
    return [];
  }

  if (brand === 'AMD') {
    if (architecture === 'RDNA 4' || architecture === 'RDNA 3' || architecture === 'RDNA 2') {
      return ['FSR', 'FSR FG', 'RT'];
    }
    if (architecture === 'RDNA 1') return ['FSR', 'FSR FG'];
    if (architecture === 'GCN 5' || architecture === 'GCN 5.1' || architecture === 'GCN 4') {
      return ['FSR'];
    }
    return [];
  }

  if (brand === 'Intel' && architecture.startsWith('Xe')) {
    return ['XeSS', 'RT', 'FSR'];
  }

  return [];
};

const tensorCoresFor = (brand, tensorCores) => {
  if (brand !== 'NVIDIA') return null;
  const value = Number(tensorCores);
  return Number.isFinite(value) && value > 0 ? value : null;
};

const normalizeSeries = (brand, generation, architecture, category) => {
  if (category === 'mining') return 'Mining';
  if (category === 'workstation') return `Quadro ${architecture}`;
  if (category === 'datacenter') {
    return generation.startsWith('Tesla') ? `Tesla ${architecture}` : `Data Center ${architecture}`;
  }

  if (brand === 'NVIDIA') {
    const match = generation.match(/^GeForce (\d+)$/);
    if (match) {
      const value = Number(match[1]);
      if ([20, 30, 40, 50].includes(value)) return `GeForce RTX ${value}`;
      if ([10, 16].includes(value)) return `GeForce GTX ${value}`;
    }
    return generation;
  }

  if (brand === 'AMD') {
    const match = generation.match(/^[^()]+\(([^)]+)\)$/);
    if (!match) return generation;
    const group = match[1].replace(/^Rx /, 'RX ');
    return group.startsWith('Radeon') ? group : `Radeon ${group}`;
  }

  if (brand === 'Intel') {
    if (generation.includes('Alchemist')) return 'Arc A-Series';
    return generation;
  }

  return generation;
};

const round1 = (value) => Math.round(value * 10) / 10;
const formatMb = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

const bulk = candidates.map((gpu) => {
  const rawName = gpu.name.replace(/(\d+)\s*GB/g, '$1GB');
  const display = gpu.display;
  const brand = gpu.manufacturer;

  let id = slug(display);
  if (!id) id = `gpu-${gpu.tpu_id}`;
  if (usedIds.has(id)) id = `${id}-${gpu.year ?? String(gpu.release_date).slice(0, 4)}`;
  if (usedIds.has(id)) id = `${id}-${slug(gpu.tpu_id ?? '')}`;
  usedIds.add(id);

  const architecture = archMap[gpu.architecture] ?? gpu.architecture.replace(/\.0$/, '');
  const foundry = gpu.foundry ?? '';
  const process = foundry ? `${foundry} ${gpu.process_size_nm} nm` : `${gpu.process_size_nm} nm`;
  const category = professionalFamily(display) ?? 'consumer';

  return {
    id,
    brand,
    category,
    series: normalizeSeries(brand, gpu.generation, architecture, category),
    name: display,
    fullName: `${brand} ${rawName}`,
    year: Number(String(gpu.release_date).slice(0, 4)),
    specs: {
      architecture,
      process,
      cores: `${gpu.shading_units} ${coreLabels[brand]}`,
      baseClock: Math.round(gpu.base_clock_mhz),
      boostClock: Math.round(gpu.boost_clock_mhz),
      vram: round1(gpu.memory_size_gb),
      memoryType: gpu.memory_type,
      memoryBus: gpu.memory_bus_bits,
      bandwidth: Math.round(gpu.memory_bandwidth_gb_s),
      cache:
        gpu.l2_cache_mb === null || gpu.l2_cache_mb === undefined || gpu.l2_cache_mb <= 0
          ? '—'
          : gpu.l2_cache_mb < 1
            ? `${Math.round(gpu.l2_cache_mb * 1024)} KB L2`
            : `${formatMb(round1(gpu.l2_cache_mb))} MB L2`,
      fp32: round1(gpu.single_float_performance_gflop_s / 1000),
      tdp: gpu.thermal_design_power_w,
      pcie: gpu.bus_interface ?? '—',
      releaseDate: String(gpu.release_date),
      psu: gpu.suggested_psu_w,
      tensorCores: tensorCoresFor(brand, gpu.tensor_cores),
      technologies: technologiesFor(
        brand,
        display,
        architecture,
        category,
        gpu.ray_tracing_cores,
      ),
    },
  };
});

bulk.sort(
  (a, b) =>
    brandOrder[a.brand] - brandOrder[b.brand] ||
    b.specs.fp32 - a.specs.fp32 ||
    a.name.localeCompare(b.name),
);

const result = [...curated, ...bulk];
writeFileSync(outputPath, JSON.stringify(result, null, 2) + '\n');

console.log('curated', curated.length, 'bulk', bulk.length, 'total', result.length);
console.log(
  'by brand',
  brands.map((brand) => [brand, result.filter((gpu) => gpu.brand === brand).length]),
);
console.log('null tdp', result.filter((gpu) => gpu.specs.tdp === null).length);
console.log('null psu', result.filter((gpu) => gpu.specs.psu === null).length);
console.log('duplicate ids', result.length - new Set(result.map((gpu) => gpu.id)).size);
console.log('duplicate names', result.length - new Set(result.map((gpu) => gpu.name)).size);
console.log('sample bulk', bulk.slice(0, 5).map((gpu) => `${gpu.id}: ${gpu.name} (${gpu.specs.fp32})`));
console.log('intel', result.filter((gpu) => gpu.brand === 'Intel').map((gpu) => gpu.name));
