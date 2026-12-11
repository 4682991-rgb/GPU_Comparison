import { describe, expect, it } from 'vitest';
import gpuData from './gpus.json';
import type { Gpu } from '../types';

const gpus = gpuData as Gpu[];

const specKeys = [
  'architecture',
  'process',
  'cores',
  'baseClock',
  'boostClock',
  'vram',
  'memoryType',
  'memoryBus',
  'bandwidth',
  'cache',
  'fp32',
  'tdp',
  'pcie',
  'releaseDate',
  'psu',
  'tensorCores',
  'technologies',
] as const;

const TECHNOLOGY_NAMES = ['DLSS', 'DLSS FG', 'FSR', 'FSR FG', 'XeSS', 'RT'];

describe('GPU dataset', () => {
  it('contains unique GPUs across three vendors', () => {
    expect(gpus.length).toBe(409);
    expect(new Set(gpus.map((gpu) => gpu.id)).size).toBe(gpus.length);
    expect(new Set(gpus.map((gpu) => gpu.name)).size).toBe(gpus.length);

    for (const brand of ['NVIDIA', 'AMD', 'Intel']) {
      expect(gpus.some((gpu) => gpu.brand === brand)).toBe(true);
    }

    const categories = new Set(gpus.map((gpu) => gpu.category));
    expect(categories).toEqual(new Set(['consumer', 'workstation', 'datacenter', 'mining']));
  });

  it('has complete, well-formed records', () => {
    for (const gpu of gpus) {
      expect(gpu.id).toMatch(/^[a-z0-9-]+$/);
      expect(gpu.brand).toMatch(/^(NVIDIA|AMD|Intel)$/);
      expect(gpu.category).toMatch(/^(consumer|workstation|datacenter|mining)$/);

      for (const field of ['name', 'fullName', 'series'] as const) {
        expect(gpu[field].length).toBeGreaterThan(0);
      }

      expect(gpu.specs.releaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(gpu.specs.releaseDate))).toBe(false);
      expect(gpu.year).toBe(Number(gpu.specs.releaseDate.slice(0, 4)));

      expect(Object.keys(gpu.specs).sort()).toEqual([...specKeys].sort());

      for (const key of specKeys) {
        if (key === 'tdp' || key === 'psu') {
          expect(gpu.specs[key] === null || typeof gpu.specs[key] === 'number').toBe(true);
        } else if (key === 'tensorCores') {
          expect(gpu.specs.tensorCores === null || typeof gpu.specs.tensorCores === 'number').toBe(
            true,
          );
          if (gpu.brand !== 'NVIDIA') expect(gpu.specs.tensorCores).toBeNull();
        } else if (key === 'technologies') {
          const technologies = gpu.specs.technologies;
          expect(Array.isArray(technologies)).toBe(true);
          expect(technologies.length).toBeLessThanOrEqual(5);
          expect(new Set(technologies).size).toBe(technologies.length);
          for (const technology of technologies) {
            expect(TECHNOLOGY_NAMES).toContain(technology);
          }
        } else {
          expect(gpu.specs[key]).not.toBeNull();
          expect(gpu.specs[key]).not.toBeUndefined();
          expect(gpu.specs[key]).not.toBe('');
        }
      }
    }
  });

  it('keeps numeric specs within plausible ranges', () => {
    for (const { specs } of gpus) {
      expect(specs.baseClock).toBeGreaterThan(100);
      expect(specs.baseClock).toBeLessThanOrEqual(specs.boostClock);
      expect(specs.boostClock).toBeLessThanOrEqual(4000);

      expect(specs.vram).toBeGreaterThan(0);
      expect(specs.vram).toBeLessThanOrEqual(96);

      expect(specs.memoryBus).toBeGreaterThanOrEqual(32);
      expect(specs.memoryBus).toBeLessThanOrEqual(8192);

      expect(specs.bandwidth).toBeGreaterThan(1);
      expect(specs.bandwidth).toBeLessThan(5000);

      expect(specs.fp32).toBeGreaterThan(0.05);
      expect(specs.fp32).toBeLessThan(200);

      if (specs.tdp !== null) {
        expect(specs.tdp).toBeGreaterThanOrEqual(5);
        expect(specs.tdp).toBeLessThanOrEqual(1000);
      }

      if (specs.psu !== null) {
        expect(specs.psu).toBeGreaterThanOrEqual(200);
        expect(specs.psu).toBeLessThanOrEqual(1500);
      }
    }
  });
});
