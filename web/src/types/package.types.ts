export type PackageHistoryAction =
  | 'Creado'
  | 'Editado'
  | 'Habilitado'
  | 'Deshabilitado'
  | 'Vigencia actualizada'
  | 'Precio actualizado';

export interface IPackageItemTemplate {
  itemId: string;
  concept: string;
  price: number;
}

export interface IPackageHistoryEntry {
  historyId: string;
  timestamp: string;
  action: PackageHistoryAction;
  summary: string;
  previousValue?: string;
  newValue?: string;
}

export interface IPackage {
  packageId: string;
  name: string;
  description: string;
  eventType: string;
  basePrice: number;
  items: IPackageItemTemplate[];
  isEnabled: boolean;
  availableFrom: string;
  availableUntil: string;
  relatedEventTag: string;
  maxNearbyEvents: number;
  nearbyDaysRadius: number;
  history: IPackageHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PackageFormInput {
  name: string;
  description: string;
  eventType: string;
  basePrice: number;
  items: IPackageItemTemplate[];
  isEnabled: boolean;
  availableFrom: string;
  availableUntil: string;
  relatedEventTag: string;
  maxNearbyEvents: number;
  nearbyDaysRadius: number;
  historyNote?: string;
}

export type PackageAvailabilityState =
  | 'active'
  | 'disabled_manual'
  | 'scheduled'
  | 'expired'
  | 'paused_nearby_events';

export interface IPackageAvailabilityStatus {
  isEffectivelyActive: boolean;
  state: PackageAvailabilityState;
  label: string;
  reason: string;
  nearbyEventsCount: number;
}

export const PACKAGE_EVENT_CATEGORIES: string[] = [
  'Todos los Eventos',
  'Boda / Casamiento',
  'Quinceañera / 15 Años',
  'Sesión de Retratos / Editorial',
  'Maternidad & Familia',
  'Fotografía de Producto / Marca',
  'Evento Corporativo',
  'Mini Sesión Especial / Temporada',
];

export const createInitialPackageForm = (): PackageFormInput => ({
  name: '',
  description: '',
  eventType: 'Boda / Casamiento',
  basePrice: 0,
  items: [
    {
      itemId: `pitem-${Date.now()}`,
      concept: 'Cobertura Fotográfica',
      price: 150000,
    },
  ],
  isEnabled: true,
  availableFrom: '',
  availableUntil: '',
  relatedEventTag: '',
  maxNearbyEvents: 0,
  nearbyDaysRadius: 7,
  historyNote: '',
});
