import api from './api';
import type {
  IEvent,
  IPackage,
  IPackageAvailabilityStatus,
  IPackageHistoryEntry,
  PackageFormInput,
  PackageHistoryAction,
} from '../types';

const PACKAGES_STORAGE_KEY = 'dm_photography_packages_v1';

const formatCurrencyARS = (amount: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDisplayDate = (isoDate: string): string => {
  if (!isoDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }
  return isoDate;
};

const createHistoryEntry = (
  action: PackageHistoryAction,
  summary: string,
  previousValue?: string,
  newValue?: string
): IPackageHistoryEntry => ({
  historyId: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  timestamp: new Date().toISOString(),
  action,
  summary,
  ...(previousValue !== undefined ? { previousValue } : {}),
  ...(newValue !== undefined ? { newValue } : {}),
});

const DEFAULT_PACKAGES: IPackage[] = [
  {
    packageId: 'pack-basico-express',
    name: 'Pack Básico · Sesión Express (2 hs)',
    description:
      'Ideal para retratos individuales, sesiones de pareja, producto o eventos íntimos de corta duración.',
    eventType: 'Sesión de Retratos / Editorial',
    basePrice: 130000,
    items: [
      {
        itemId: 'pitem-b1',
        concept: 'Cobertura Fotográfica (2 hs)',
        price: 85000,
      },
      {
        itemId: 'pitem-b2',
        concept: 'Edición Fine-Art (50 fotos digitales)',
        price: 45000,
      },
    ],
    isEnabled: true,
    availableFrom: '',
    availableUntil: '',
    relatedEventTag: 'Disponible todo el año',
    maxNearbyEvents: 0,
    nearbyDaysRadius: 7,
    history: [
      {
        historyId: 'hist-seed-1',
        timestamp: '2026-10-12T14:00:00.000Z',
        action: 'Precio actualizado',
        summary: 'Ajuste de tarifa de temporada para sesión express.',
        previousValue: '$115.000',
        newValue: '$130.000',
      },
      {
        historyId: 'hist-seed-0',
        timestamp: '2026-09-01T10:30:00.000Z',
        action: 'Creado',
        summary: 'Paquete creado (Habilitado) con precio base $115.000.',
        newValue: 'Pack Básico · Sesión Express (2 hs)',
      },
    ],
    createdAt: '2026-09-01T10:30:00.000Z',
    updatedAt: '2026-10-12T14:00:00.000Z',
  },
  {
    packageId: 'pack-estandar-cobertura',
    name: 'Pack Estándar · Cobertura Media (4 hs)',
    description:
      'Cobertura completa para cumpleaños de 15, civiles, bautismos o eventos sociales medianos con galería online.',
    eventType: 'Quinceañera / 15 Años',
    basePrice: 250000,
    items: [
      {
        itemId: 'pitem-e1',
        concept: 'Cobertura Fotográfica (4 hs)',
        price: 150000,
      },
      {
        itemId: 'pitem-e2',
        concept: 'Edición y Revelado Digital (120 fotos)',
        price: 65000,
      },
      {
        itemId: 'pitem-e3',
        concept: 'Galería Online Privada para Invitados',
        price: 35000,
      },
    ],
    isEnabled: true,
    availableFrom: '',
    availableUntil: '',
    relatedEventTag: 'Temporada Eventos Sociales',
    maxNearbyEvents: 3,
    nearbyDaysRadius: 7,
    history: [
      {
        historyId: 'hist-seed-2',
        timestamp: '2026-09-10T11:00:00.000Z',
        action: 'Creado',
        summary:
          'Paquete creado (Habilitado) con límite de hasta 3 eventos cercanos en 7 días.',
        newValue: 'Pack Estándar · Cobertura Media (4 hs) ($250.000)',
      },
    ],
    createdAt: '2026-09-10T11:00:00.000Z',
    updatedAt: '2026-09-10T11:00:00.000Z',
  },
  {
    packageId: 'pack-premium-bodas',
    name: 'Pack Premium · Cobertura Completa + Fotolibro',
    description:
      'Experiencia documental completa de bodas o XV años: preparativos, ceremonia, fiesta, sesión previa y fotolibro artesanal 30x30.',
    eventType: 'Boda / Casamiento',
    basePrice: 500000,
    items: [
      {
        itemId: 'pitem-p1',
        concept: 'Cobertura Fotográfica Completa del Evento',
        price: 240000,
      },
      {
        itemId: 'pitem-p2',
        concept: 'Sesión Pre-Evento / Book Exterior',
        price: 85000,
      },
      {
        itemId: 'pitem-p3',
        concept: 'Fotolibro Impreso 30x30 + Caja Artesanal',
        price: 120000,
      },
      {
        itemId: 'pitem-p4',
        concept: 'Pendrive + Galería Web Alta Resolución (300+ fotos)',
        price: 55000,
      },
    ],
    isEnabled: true,
    availableFrom: '2026-10-01',
    availableUntil: '2027-04-30',
    relatedEventTag: 'Temporada Alta Bodas Primavera-Verano',
    maxNearbyEvents: 2,
    nearbyDaysRadius: 7,
    history: [
      {
        historyId: 'hist-seed-4',
        timestamp: '2026-10-01T09:15:00.000Z',
        action: 'Vigencia actualizada',
        summary:
          'Habilitado para temporada alta de bodas (01/10/2026 a 30/04/2027).',
        previousValue: 'Sin fecha límite',
        newValue: '2026-10-01 → 2027-04-30',
      },
      {
        historyId: 'hist-seed-3',
        timestamp: '2026-08-20T16:00:00.000Z',
        action: 'Creado',
        summary: 'Paquete creado (Habilitado) con precio base $500.000.',
        newValue: 'Pack Premium · Cobertura Completa + Fotolibro',
      },
    ],
    createdAt: '2026-08-20T16:00:00.000Z',
    updatedAt: '2026-10-01T09:15:00.000Z',
  },
  {
    packageId: 'pack-navidad-mini',
    name: 'Mini Sesión Especial · Navidad & Fin de Año',
    description:
      'Sesión temática navideña en estudio con escenografía en tonos arena y entrega rápida antes de las fiestas.',
    eventType: 'Mini Sesión Especial / Temporada',
    basePrice: 95000,
    items: [
      {
        itemId: 'pitem-n1',
        concept: 'Sesión en Estudio Temático (45 min)',
        price: 60000,
      },
      {
        itemId: 'pitem-n2',
        concept: '20 Fotos Editadas + 5 Postales Impresas',
        price: 35000,
      },
    ],
    isEnabled: true,
    availableFrom: '2026-11-15',
    availableUntil: '2026-12-23',
    relatedEventTag: 'Especial Navidad 2026',
    maxNearbyEvents: 0,
    nearbyDaysRadius: 7,
    history: [
      {
        historyId: 'hist-seed-6',
        timestamp: '2026-11-15T08:00:00.000Z',
        action: 'Habilitado',
        summary: 'Activado automáticamente por cercanía a Navidad.',
        previousValue: 'Deshabilitado',
        newValue: 'Habilitado',
      },
      {
        historyId: 'hist-seed-5',
        timestamp: '2026-11-01T12:00:00.000Z',
        action: 'Creado',
        summary:
          'Paquete estacional creado con vigencia 15/11/2026 al 23/12/2026.',
        newValue: 'Mini Sesión Especial · Navidad & Fin de Año ($95.000)',
      },
    ],
    createdAt: '2026-11-01T12:00:00.000Z',
    updatedAt: '2026-11-15T08:00:00.000Z',
  },
];

export const getPackages = (): IPackage[] => {
  try {
    const raw = localStorage.getItem(PACKAGES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PACKAGES_STORAGE_KEY, JSON.stringify(DEFAULT_PACKAGES));
      return DEFAULT_PACKAGES;
    }
    const parsed = JSON.parse(raw) as IPackage[];
    return Array.isArray(parsed) ? parsed : DEFAULT_PACKAGES;
  } catch {
    return DEFAULT_PACKAGES;
  }
};

export const savePackages = (packages: IPackage[]): void => {
  try {
    localStorage.setItem(PACKAGES_STORAGE_KEY, JSON.stringify(packages));
  } catch (err) {
    console.warn('Error al guardar paquetes en localStorage:', err);
  }
};

/**
 * Evalúa si un paquete está efectivamente disponible hoy (o en una fecha dada)
 * considerando:
 * 1) Interruptor manual (isEnabled)
 * 2) Vigencia por rango de fechas (availableFrom / availableUntil)
 * 3) Cantidad de eventos agendados cercanos en los próximos N días (maxNearbyEvents)
 */
export const evaluatePackageAvailability = (
  pkg: IPackage,
  bookedEvents: IEvent[] = [],
  referenceDateIso = new Date().toISOString().slice(0, 10)
): IPackageAvailabilityStatus => {
  const refTime = new Date(`${referenceDateIso}T00:00:00`).getTime();
  const radiusDays = Math.max(1, pkg.nearbyDaysRadius || 7);
  const radiusMs = radiusDays * 24 * 60 * 60 * 1000;

  const nearbyEventsCount = bookedEvents.filter((ev) => {
    if (!ev.eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(ev.eventDate)) return false;
    if (ev.stage === 'Finalizado') return false;
    const evTime = new Date(`${ev.eventDate}T00:00:00`).getTime();
    return Math.abs(evTime - refTime) <= radiusMs;
  }).length;

  if (!pkg.isEnabled) {
    return {
      isEffectivelyActive: false,
      state: 'disabled_manual',
      label: 'Deshabilitado',
      reason: 'Pausado manualmente por el estudio.',
      nearbyEventsCount,
    };
  }

  if (pkg.availableFrom && referenceDateIso < pkg.availableFrom) {
    return {
      isEffectivelyActive: false,
      state: 'scheduled',
      label: 'Programado',
      reason: `Se habilitará el ${formatDisplayDate(pkg.availableFrom)}.`,
      nearbyEventsCount,
    };
  }

  if (pkg.availableUntil && referenceDateIso > pkg.availableUntil) {
    return {
      isEffectivelyActive: false,
      state: 'expired',
      label: 'Fuera de fecha',
      reason: `Vigencia finalizada el ${formatDisplayDate(pkg.availableUntil)}.`,
      nearbyEventsCount,
    };
  }

  if (pkg.maxNearbyEvents > 0 && nearbyEventsCount >= pkg.maxNearbyEvents) {
    return {
      isEffectivelyActive: false,
      state: 'paused_nearby_events',
      label: 'Pausado por agenda',
      reason: `Hay ${nearbyEventsCount} evento(s) en ±${radiusDays} días (límite: ${pkg.maxNearbyEvents}).`,
      nearbyEventsCount,
    };
  }

  const windowInfo =
    pkg.availableFrom || pkg.availableUntil
      ? `Vigente ${pkg.availableFrom ? `desde ${formatDisplayDate(pkg.availableFrom)}` : ''} ${pkg.availableUntil ? `hasta ${formatDisplayDate(pkg.availableUntil)}` : ''}`.trim()
      : 'Disponible sin restricción de fechas.';

  return {
    isEffectivelyActive: true,
    state: 'active',
    label: 'Activo',
    reason: windowInfo,
    nearbyEventsCount,
  };
};

export const createPackageLocal = (input: PackageFormInput): IPackage => {
  const current = getPackages();
  const slug =
    input.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'paquete';

  const packageId = `pack-${slug}-${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();
  const normalizedItems = (input.items || []).map((it, idx) => ({
    itemId: it.itemId || `pitem-${Date.now()}-${idx}`,
    concept: it.concept.trim(),
    price: Number(it.price) || 0,
  }));

  const basePrice =
    Number(input.basePrice) > 0
      ? Number(input.basePrice)
      : normalizedItems.reduce((sum, it) => sum + it.price, 0);

  const validityText =
    input.availableFrom || input.availableUntil
      ? ` · Vigencia: ${formatDisplayDate(input.availableFrom) || 'sin inicio'} a ${formatDisplayDate(input.availableUntil) || 'sin fin'}`
      : '';
  const tagText = input.relatedEventTag.trim()
    ? ` · Evento/Temporada: ${input.relatedEventTag.trim()}`
    : '';

  const newPkg: IPackage = {
    packageId,
    name: input.name.trim(),
    description: input.description.trim(),
    eventType: input.eventType,
    basePrice,
    items: normalizedItems,
    isEnabled: input.isEnabled,
    availableFrom: input.availableFrom || '',
    availableUntil: input.availableUntil || '',
    relatedEventTag: input.relatedEventTag.trim(),
    maxNearbyEvents: Number(input.maxNearbyEvents) || 0,
    nearbyDaysRadius: Math.max(1, Number(input.nearbyDaysRadius) || 7),
    history: [
      createHistoryEntry(
        'Creado',
        input.historyNote?.trim() ||
          `Paquete creado (${input.isEnabled ? 'Habilitado' : 'Deshabilitado'}) con precio ${formatCurrencyARS(basePrice)}${validityText}${tagText}.`,
        undefined,
        `${input.name.trim()} (${formatCurrencyARS(basePrice)})`
      ),
    ],
    createdAt: now,
    updatedAt: now,
  };

  const nextList = [newPkg, ...current];
  savePackages(nextList);

  api.post('/packages', { ...input, packageId, basePrice }).catch(() => {});
  return newPkg;
};

export const updatePackageLocal = (
  packageId: string,
  input: PackageFormInput
): IPackage[] => {
  const current = getPackages();
  const now = new Date().toISOString();
  const customNote = input.historyNote?.trim();

  const updated = current.map((pkg) => {
    if (pkg.packageId !== packageId) return pkg;

    const newEntries: IPackageHistoryEntry[] = [];
    const normalizedItems = (input.items || []).map((it, idx) => ({
      itemId: it.itemId || `pitem-${Date.now()}-${idx}`,
      concept: it.concept.trim(),
      price: Number(it.price) || 0,
    }));

    const nextPrice =
      Number(input.basePrice) > 0
        ? Number(input.basePrice)
        : normalizedItems.reduce((sum, it) => sum + it.price, 0);

    if (nextPrice !== pkg.basePrice) {
      newEntries.push(
        createHistoryEntry(
          'Precio actualizado',
          customNote ||
            `Precio actualizado de ${formatCurrencyARS(pkg.basePrice)} a ${formatCurrencyARS(nextPrice)}.`,
          formatCurrencyARS(pkg.basePrice),
          formatCurrencyARS(nextPrice)
        )
      );
    }

    if (input.isEnabled !== pkg.isEnabled) {
      newEntries.push(
        createHistoryEntry(
          input.isEnabled ? 'Habilitado' : 'Deshabilitado',
          customNote ||
            (input.isEnabled
              ? 'Paquete habilitado para reservas.'
              : 'Paquete deshabilitado.'),
          pkg.isEnabled ? 'Habilitado' : 'Deshabilitado',
          input.isEnabled ? 'Habilitado' : 'Deshabilitado'
        )
      );
    }

    const datesChanged =
      input.availableFrom !== pkg.availableFrom ||
      input.availableUntil !== pkg.availableUntil ||
      input.relatedEventTag.trim() !== pkg.relatedEventTag ||
      Number(input.maxNearbyEvents) !== pkg.maxNearbyEvents ||
      Number(input.nearbyDaysRadius) !== pkg.nearbyDaysRadius;

    if (datesChanged) {
      const prevWin = `${formatDisplayDate(pkg.availableFrom) || 'Sin inicio'} → ${formatDisplayDate(pkg.availableUntil) || 'Sin fin'}${pkg.relatedEventTag ? ` (${pkg.relatedEventTag})` : ''}`;
      const nextWin = `${formatDisplayDate(input.availableFrom) || 'Sin inicio'} → ${formatDisplayDate(input.availableUntil) || 'Sin fin'}${input.relatedEventTag.trim() ? ` (${input.relatedEventTag.trim()})` : ''}`;
      newEntries.push(
        createHistoryEntry(
          'Vigencia actualizada',
          customNote ||
            'Se actualizaron las fechas de vigencia o reglas por eventos cercanos.',
          prevWin,
          nextWin
        )
      );
    }

    const detailChanges: string[] = [];
    if (input.name.trim() !== pkg.name) {
      detailChanges.push(`nombre ("${pkg.name}" → "${input.name.trim()}")`);
    }
    if (input.description.trim() !== pkg.description) {
      detailChanges.push('descripción');
    }
    if (input.eventType !== pkg.eventType) {
      detailChanges.push(`categoría ("${pkg.eventType}" → "${input.eventType}")`);
    }
    if (JSON.stringify(normalizedItems) !== JSON.stringify(pkg.items)) {
      detailChanges.push(`ítems (${normalizedItems.length})`);
    }

    if (detailChanges.length > 0 || (newEntries.length === 0 && customNote)) {
      newEntries.push(
        createHistoryEntry(
          'Editado',
          customNote || `Cambios realizados: ${detailChanges.join(', ')}.`
        )
      );
    }

    return {
      ...pkg,
      name: input.name.trim(),
      description: input.description.trim(),
      eventType: input.eventType,
      basePrice: nextPrice,
      items: normalizedItems,
      isEnabled: input.isEnabled,
      availableFrom: input.availableFrom || '',
      availableUntil: input.availableUntil || '',
      relatedEventTag: input.relatedEventTag.trim(),
      maxNearbyEvents: Number(input.maxNearbyEvents) || 0,
      nearbyDaysRadius: Math.max(1, Number(input.nearbyDaysRadius) || 7),
      history: [...newEntries, ...pkg.history],
      updatedAt: now,
    };
  });

  savePackages(updated);
  api.put(`/packages/${encodeURIComponent(packageId)}`, input).catch(() => {});
  return updated;
};

export const togglePackageEnabledLocal = (
  packageId: string,
  isEnabled: boolean,
  reason?: string
): IPackage[] => {
  const current = getPackages();
  const now = new Date().toISOString();

  const updated = current.map((pkg) => {
    if (pkg.packageId !== packageId) return pkg;

    const entry = createHistoryEntry(
      isEnabled ? 'Habilitado' : 'Deshabilitado',
      reason?.trim() ||
        (isEnabled
          ? 'Paquete habilitado para reservas y solicitudes de presupuesto.'
          : 'Paquete deshabilitado por fecha o disponibilidad de agenda.'),
      pkg.isEnabled ? 'Habilitado' : 'Deshabilitado',
      isEnabled ? 'Habilitado' : 'Deshabilitado'
    );

    return {
      ...pkg,
      isEnabled,
      history: [entry, ...pkg.history],
      updatedAt: now,
    };
  });

  savePackages(updated);
  api
    .patch(`/packages/${encodeURIComponent(packageId)}/availability`, {
      isEnabled,
      reason,
    })
    .catch(() => {});
  return updated;
};

export const addPackageHistoryNoteLocal = (
  packageId: string,
  note: string
): IPackage[] => {
  const trimmed = note.trim();
  if (!trimmed) return getPackages();

  const current = getPackages();
  const now = new Date().toISOString();

  const updated = current.map((pkg) => {
    if (pkg.packageId !== packageId) return pkg;
    const entry = createHistoryEntry('Editado', trimmed);
    return {
      ...pkg,
      history: [entry, ...pkg.history],
      updatedAt: now,
    };
  });

  savePackages(updated);
  api
    .put(`/packages/${encodeURIComponent(packageId)}`, { historyNote: trimmed })
    .catch(() => {});
  return updated;
};

export const deletePackageLocal = (packageId: string): IPackage[] => {
  const updated = getPackages().filter((pkg) => pkg.packageId !== packageId);
  savePackages(updated);
  api.delete(`/packages/${encodeURIComponent(packageId)}`).catch(() => {});
  return updated;
};
