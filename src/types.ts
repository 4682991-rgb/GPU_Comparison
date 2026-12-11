export type Brand = 'NVIDIA' | 'AMD' | 'Intel';

export type GpuCategory = 'consumer' | 'workstation' | 'datacenter' | 'mining';

export type GpuTechnology = 'DLSS' | 'DLSS FG' | 'FSR' | 'FSR FG' | 'XeSS' | 'RT';

export type GpuSpecs = {
  architecture: string;
  process: string;
  cores: string;
  baseClock: number;
  boostClock: number;
  vram: number;
  memoryType: string;
  memoryBus: number;
  bandwidth: number;
  cache: string;
  fp32: number;
  tdp: number | null;
  pcie: string;
  releaseDate: string;
  psu: number | null;
  tensorCores: number | null;
  technologies: GpuTechnology[];
};

export type Gpu = {
  id: string;
  brand: Brand;
  category: GpuCategory;
  series: string;
  name: string;
  fullName: string;
  year: number;
  specs: GpuSpecs;
};
