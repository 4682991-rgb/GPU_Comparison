import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'ru' | 'en';

const en = {
  header: {
    compare: 'GPU comparison',
  },
  ticker: {
    label: 'Quick GPU add',
    add: (name: string) => `Add ${name} to comparison`,
  },
  nav: {
    label: 'Primary',
    compare: 'Compare',
    database: 'Catalog',
  },
  app: {
    titleCompare: 'GPU comparison — GPU Compare',
    titleCatalog: 'GPU Database — GPU Compare',
    titleNotFound: 'Page not found — GPU Compare',
    loadingTitle: 'Loading GPU database…',
    loadingText: 'Connecting to the local API.',
    errorTitle: 'API is unavailable',
    errorText: 'Start the API server and try again.',
    retry: 'Retry',
    notFoundTitle: 'Page not found',
    notFoundText: 'The page you are looking for does not exist.',
    back: 'Back to comparison',
  },
  slots: {
    selection: 'GPU selection',
    change: 'Change selection',
    selectCard: 'Select a card',
    searchLabel: 'Search GPUs',
    search: (n: number) => `Search ${n} GPUs`,
    noMatches: (query: string) => `No GPUs match “${query}”`,
    available: (n: number) => `Available GPUs for slot ${n}`,
    clear: (n: number) => `Clear GPU ${n}`,
  },
  table: {
    label: 'GPU comparison table',
    selected: (count: number, max: number) => `${count} / ${max} selected`,
    caption: 'Technical specifications of selected graphics cards',
    specHead: 'Parameter',
    emptyTitle: 'No GPUs selected',
    emptyText: (max: number) => `Pick up to ${max} cards above to build a side-by-side comparison.`,
    best: '(best in comparison)',
  },
  index: {
    label: 'FP32 performance index',
  },
  catalog: {
    title: 'GPU Catalog',
    count: (n: number) => `${n} GPUs`,
    filteredCount: (shown: number, all: number) => `${shown} of ${all} GPUs`,
    searchPlaceholder: 'Search by name, brand or architecture',
    searchLabel: 'Search GPUs',
    clearSearch: 'Clear search',
    filterLabel: 'Filter by brand',
    vramFilterLabel: 'Filter by VRAM size',
    vramFilterTitle: 'Memory size',
    all: 'All',
    vramOver32: 'Over 32GB',
    categories: {
      consumer: 'Consumer',
      workstation: 'Workstation',
      datacenter: 'Data center',
      mining: 'Mining',
    },
    sortLabel: 'Sort by',
    sort: {
      vram_seniority: 'VRAM + flagship',
      brand_power_desc: 'Flagship first',
      release_desc: 'Newest first',
      release_asc: 'Oldest first',
      vram_desc: 'Most VRAM',
      tdp_asc: 'Lowest TDP',
    },
    errorTitle: 'Could not load the GPU database',
    errorText: 'Check that the API server is running.',
    retry: 'Retry',
    caption: 'GPU database with filtering and sorting',
    columns: {
      gpu: 'GPU',
      architecture: 'Architecture',
      vram: 'VRAM',
      memoryBus: 'Memory Bus',
      bandwidth: 'Bandwidth',
      tdp: 'TDP',
      released: 'Released',
      comparison: 'Comparison',
    },
    already: 'Already in the comparison',
    full: 'All five comparison slots are full',
    add: (name: string) => `Add ${name} to comparison`,
    addedAria: (name: string) => `${name} added to comparison`,
    compareAria: (name: string) => `Compare ${name}`,
    added: 'Added',
    compare: 'Compare',
    loading: 'Loading GPUs…',
    noMatchTitle: 'No GPUs match',
    noMatchText: 'Try a different name, brand or filter.',
    showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
    loadingMore: 'Loading…',
    showMore: 'Show more',
  },
  spec: {
    architecture: 'Architecture',
    process: 'Manufacturing Process',
    cores: 'GPU Cores',
    baseClock: 'Base Clock',
    boostClock: 'Boost Clock',
    vram: 'VRAM',
    memoryType: 'Memory Type',
    memoryBus: 'Memory Bus',
    bandwidth: 'Memory Bandwidth',
    cache: 'Cache',
    fp32: 'FP32 Performance',
    tdp: 'TDP',
    pcie: 'PCIe Interface',
    releaseDate: 'Release Date',
    psu: 'Recommended PSU',
    tensorCores: 'Tensor Cores',
    technologies: 'Technologies',
  },
  footer: {
    data: 'Data: TechPowerUp · dbgpu',
  },
  language: {
    label: 'Site language',
    ru: 'Русский',
    en: 'English',
  },
};

type Copy = typeof en;

const ru: Copy = {
  header: {
    compare: 'Сравнение видеокарт',
  },
  ticker: {
    label: 'Быстрое добавление видеокарт',
    add: (name: string) => `Добавить ${name} к сравнению`,
  },
  nav: {
    label: 'Основная навигация',
    compare: 'Сравнение',
    database: 'Каталог',
  },
  app: {
    titleCompare: 'Сравнение видеокарт — GPU Compare',
    titleCatalog: 'База видеокарт — GPU Compare',
    titleNotFound: 'Страница не найдена — GPU Compare',
    loadingTitle: 'Загрузка базы видеокарт…',
    loadingText: 'Подключение к локальному API.',
    errorTitle: 'API недоступен',
    errorText: 'Запустите API-сервер и повторите попытку.',
    retry: 'Повторить',
    notFoundTitle: 'Страница не найдена',
    notFoundText: 'Такой страницы не существует.',
    back: 'Вернуться к сравнению',
  },
  slots: {
    selection: 'Выбор видеокарт',
    change: 'Изменить выбор',
    selectCard: 'Выбрать карту',
    searchLabel: 'Поиск GPU',
    search: (n: number) => `Поиск среди ${n} GPU`,
    noMatches: (query: string) => `Ничего не найдено по «${query}»`,
    available: (n: number) => `Доступные GPU для слота ${n}`,
    clear: (n: number) => `Убрать GPU ${n}`,
  },
  table: {
    label: 'Таблица сравнения видеокарт',
    selected: (count: number, max: number) => `${count} / ${max} выбрано`,
    caption: 'Технические характеристики выбранных видеокарт',
    specHead: 'Параметры',
    emptyTitle: 'Видеокарты не выбраны',
    emptyText: (max: number) => `Выберите до ${max} карт выше, чтобы сравнить их.`,
    best: '(лучшее в сравнении)',
  },
  index: {
    label: 'Индекс производительности FP32',
  },
  catalog: {
    title: 'Каталог видеокарт',
    count: (n: number) => `${n} GPU`,
    filteredCount: (shown: number, all: number) => `${shown} из ${all} GPU`,
    searchPlaceholder: 'Поиск по названию, бренду или архитектуре',
    searchLabel: 'Поиск GPU',
    clearSearch: 'Очистить поиск',
    filterLabel: 'Фильтр по бренду',
    vramFilterLabel: 'Фильтр по объёму VRAM',
    vramFilterTitle: 'Объем памяти',
    all: 'Все',
    vramOver32: 'более 32GB',
    categories: {
      consumer: 'Потребительская',
      workstation: 'Рабочая',
      datacenter: 'Дата-центр',
      mining: 'Майнинг',
    },
    sortLabel: 'Сортировка',
    sort: {
      vram_seniority: 'Объём + старшинство',
      brand_power_desc: 'По старшинству',
      release_desc: 'Сначала новые',
      release_asc: 'Сначала старые',
      vram_desc: 'Больше VRAM',
      tdp_asc: 'Меньше TDP',
    },
    errorTitle: 'Не удалось загрузить базу видеокарт',
    errorText: 'Проверьте, что API-сервер запущен.',
    retry: 'Повторить',
    caption: 'База видеокарт с фильтрацией и сортировкой',
    columns: {
      gpu: 'Видеокарта',
      architecture: 'Архитектура',
      vram: 'Видеопамять',
      memoryBus: 'Шина памяти',
      bandwidth: 'Пропускная способность',
      tdp: 'TDP',
      released: 'Дата выхода',
      comparison: 'Сравнение',
    },
    already: 'Уже в сравнении',
    full: 'Все пять слотов заняты',
    add: (name: string) => `Добавить ${name} в сравнение`,
    addedAria: (name: string) => `${name} уже в сравнении`,
    compareAria: (name: string) => `Сравнить ${name}`,
    added: 'Добавлено',
    compare: 'Сравнить',
    loading: 'Загрузка GPU…',
    noMatchTitle: 'Ничего не найдено',
    noMatchText: 'Попробуйте другое название, бренд или фильтр.',
    showing: (shown: number, total: number) => `Показано ${shown} из ${total}`,
    loadingMore: 'Загрузка…',
    showMore: 'Показать ещё',
  },
  spec: {
    architecture: 'Архитектура',
    process: 'Техпроцесс',
    cores: 'Ядра GPU',
    baseClock: 'Базовая частота',
    boostClock: 'Турбочастота',
    vram: 'Видеопамять',
    memoryType: 'Тип памяти',
    memoryBus: 'Шина памяти',
    bandwidth: 'Пропускная способность',
    cache: 'Кэш',
    fp32: 'Производительность FP32',
    tdp: 'TDP',
    pcie: 'Интерфейс PCIe',
    releaseDate: 'Дата выхода',
    psu: 'Рекомендуемый БП',
    tensorCores: 'Тензорные ядра',
    technologies: 'Технологии',
  },
  footer: {
    data: 'Данные: TechPowerUp · dbgpu',
  },
  language: {
    label: 'Язык сайта',
    ru: 'Русский',
    en: 'English',
  },
};

const copy: Record<Lang, Copy> = { en, ru };

const STORAGE_KEY = 'gpu-compare-lang';

function initialLang(): Lang {
  if (typeof window === 'undefined') return 'en';

  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'ru' || param === 'en') return param;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'ru' || stored === 'en') return stored;
  } catch {
    // ignore storage access errors
  }

  return navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

type LanguageValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  c: Copy;
};

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage access errors
    }
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState(null, '', url.toString().replace(/%2C/g, ','));
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, c: copy[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageValue {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return value;
}
