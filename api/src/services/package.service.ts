import Package, {
    type IPackage,
    type IPackageHistoryEntry,
    type IPackageItemTemplate
} from "../models/package";
import type {
    CreatePackageInput,
    TogglePackageAvailabilityInput,
    UpdatePackageInput
} from "../schemas/package.schema";

export class PackageNotFoundError extends Error {
    constructor(packageId: string) {
        super(`No se encontró el paquete '${packageId}'`);
        this.name = "PackageNotFoundError";
    }
}

export class PackageConflictError extends Error {
    constructor(message = "Ya existe un paquete con ese identificador") {
        super(message);
        this.name = "PackageConflictError";
    }
}

const buildHistoryEntry = (
    action: IPackageHistoryEntry["action"],
    summary: string,
    previousValue?: string,
    newValue?: string
): IPackageHistoryEntry => {
    const entry: IPackageHistoryEntry = {
        historyId: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date(),
        action,
        summary
    };
    if (previousValue !== undefined) entry.previousValue = previousValue;
    if (newValue !== undefined) entry.newValue = newValue;
    return entry;
};

const normalizeItems = (
    items: Array<{ itemId?: string | undefined; concept: string; price: number }>
): IPackageItemTemplate[] =>
    items.map((item, idx) => ({
        itemId:
            item.itemId?.trim() ||
            `pitem-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        concept: item.concept.trim(),
        price: Number(item.price)
    }));

const formatCurrencyARS = (amount: number): string =>
    new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        maximumFractionDigits: 0
    }).format(amount || 0);

const isWithinDateWindow = (
    availableFrom: string,
    availableUntil: string,
    referenceDate = new Date().toISOString().slice(0, 10)
): boolean => {
    if (availableFrom && referenceDate < availableFrom) return false;
    if (availableUntil && referenceDate > availableUntil) return false;
    return true;
};

export interface ListPackagesFilter {
    search?: string;
    eventType?: string;
    isEnabled?: boolean;
    activeOnly?: boolean;
    referenceDate?: string;
}

export const listPackages = async (
    filters: ListPackagesFilter = {}
): Promise<IPackage[]> => {
    const query: Record<string, unknown> = {};

    if (filters.eventType) {
        query.eventType = filters.eventType;
    }

    if (typeof filters.isEnabled === "boolean") {
        query.isEnabled = filters.isEnabled;
    }

    if (filters.search?.trim()) {
        const regex = new RegExp(
            filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            "i"
        );
        query.$or = [
            { name: regex },
            { description: regex },
            { eventType: regex },
            { relatedEventTag: regex },
            { "items.concept": regex }
        ];
    }

    const packages = await Package.find(query).sort({ createdAt: -1 });

    if (filters.activeOnly) {
        const refDate =
            filters.referenceDate || new Date().toISOString().slice(0, 10);
        return packages.filter(
            (pkg) =>
                pkg.isEnabled &&
                isWithinDateWindow(pkg.availableFrom, pkg.availableUntil, refDate)
        );
    }

    return packages;
};

export const getPackageById = async (packageId: string): Promise<IPackage> => {
    const pkg = await Package.findOne({ packageId });
    if (!pkg) {
        throw new PackageNotFoundError(packageId);
    }
    return pkg;
};

export const getPackageHistory = async (
    packageId: string
): Promise<IPackageHistoryEntry[]> => {
    const pkg = await getPackageById(packageId);
    return [...pkg.history].sort(
        (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
};

export const createPackage = async (
    input: CreatePackageInput
): Promise<IPackage> => {
    const slug =
        input.name
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") || "paquete";

    const packageId =
        input.packageId?.trim() ||
        `pack-${slug}-${Date.now().toString().slice(-4)}`;

    const existing = await Package.findOne({ packageId });
    if (existing) {
        throw new PackageConflictError(
            `Ya existe un paquete con el identificador '${packageId}'`
        );
    }

    const items = normalizeItems(input.items || []);
    const computedPrice = items.reduce((sum, it) => sum + it.price, 0);
    const basePrice =
        input.basePrice !== undefined ? Number(input.basePrice) : computedPrice;

    const validityText =
        input.availableFrom || input.availableUntil
            ? ` · Vigencia: ${input.availableFrom || "sin inicio"} a ${input.availableUntil || "sin fin"}`
            : "";
    const tagText = input.relatedEventTag
        ? ` · Temporada/Evento: ${input.relatedEventTag}`
        : "";

    const initialHistory: IPackageHistoryEntry[] = [
        buildHistoryEntry(
            "Creado",
            input.historyNote?.trim() ||
                `Paquete creado (${input.isEnabled ? "Habilitado" : "Deshabilitado"}) con precio base ${formatCurrencyARS(basePrice)}${validityText}${tagText}.`,
            undefined,
            `${input.name} (${formatCurrencyARS(basePrice)})`
        )
    ];

    return await Package.create({
        packageId,
        name: input.name,
        description: input.description,
        eventType: input.eventType,
        basePrice,
        items,
        isEnabled: input.isEnabled,
        availableFrom: input.availableFrom,
        availableUntil: input.availableUntil,
        relatedEventTag: input.relatedEventTag,
        maxNearbyEvents: input.maxNearbyEvents,
        nearbyDaysRadius: input.nearbyDaysRadius,
        history: initialHistory
    });
};

export const updatePackage = async (
    packageId: string,
    input: UpdatePackageInput
): Promise<IPackage> => {
    const pkg = await getPackageById(packageId);

    const historyEntries: IPackageHistoryEntry[] = [];
    const customNote = input.historyNote?.trim();

    if (input.basePrice !== undefined && input.basePrice !== pkg.basePrice) {
        historyEntries.push(
            buildHistoryEntry(
                "Precio actualizado",
                customNote ||
                    `Precio modificado de ${formatCurrencyARS(pkg.basePrice)} a ${formatCurrencyARS(input.basePrice)}.`,
                formatCurrencyARS(pkg.basePrice),
                formatCurrencyARS(input.basePrice)
            )
        );
        pkg.basePrice = Number(input.basePrice);
    }

    if (input.isEnabled !== undefined && input.isEnabled !== pkg.isEnabled) {
        historyEntries.push(
            buildHistoryEntry(
                input.isEnabled ? "Habilitado" : "Deshabilitado",
                customNote ||
                    (input.isEnabled
                        ? "Paquete habilitado para reservas y presupuestos."
                        : "Paquete deshabilitado."),
                pkg.isEnabled ? "Habilitado" : "Deshabilitado",
                input.isEnabled ? "Habilitado" : "Deshabilitado"
            )
        );
        pkg.isEnabled = input.isEnabled;
    }

    const datesChanged =
        (input.availableFrom !== undefined &&
            input.availableFrom !== pkg.availableFrom) ||
        (input.availableUntil !== undefined &&
            input.availableUntil !== pkg.availableUntil) ||
        (input.relatedEventTag !== undefined &&
            input.relatedEventTag !== pkg.relatedEventTag) ||
        (input.maxNearbyEvents !== undefined &&
            input.maxNearbyEvents !== pkg.maxNearbyEvents);

    if (datesChanged) {
        const prevWindow = `${pkg.availableFrom || "Sin inicio"} → ${pkg.availableUntil || "Sin fin"}${pkg.relatedEventTag ? ` (${pkg.relatedEventTag})` : ""}`;
        const nextFrom = input.availableFrom ?? pkg.availableFrom;
        const nextUntil = input.availableUntil ?? pkg.availableUntil;
        const nextTag = input.relatedEventTag ?? pkg.relatedEventTag;
        const nextWindow = `${nextFrom || "Sin inicio"} → ${nextUntil || "Sin fin"}${nextTag ? ` (${nextTag})` : ""}`;

        historyEntries.push(
            buildHistoryEntry(
                "Vigencia actualizada",
                customNote ||
                    `Se actualizó la vigencia o reglas por fecha/eventos cercanos.`,
                prevWindow,
                nextWindow
            )
        );

        pkg.availableFrom = nextFrom;
        pkg.availableUntil = nextUntil;
        pkg.relatedEventTag = nextTag;
        if (input.maxNearbyEvents !== undefined) {
            pkg.maxNearbyEvents = input.maxNearbyEvents;
        }
        if (input.nearbyDaysRadius !== undefined) {
            pkg.nearbyDaysRadius = input.nearbyDaysRadius;
        }
    }

    const detailsChanged: string[] = [];
    if (input.name !== undefined && input.name !== pkg.name) {
        detailsChanged.push(`nombre ("${pkg.name}" → "${input.name}")`);
        pkg.name = input.name;
    }
    if (
        input.description !== undefined &&
        input.description !== pkg.description
    ) {
        detailsChanged.push("descripción");
        pkg.description = input.description;
    }
    if (input.eventType !== undefined && input.eventType !== pkg.eventType) {
        detailsChanged.push(
            `tipo de evento ("${pkg.eventType}" → "${input.eventType}")`
        );
        pkg.eventType = input.eventType;
    }
    if (input.items !== undefined) {
        pkg.items = normalizeItems(input.items);
        detailsChanged.push(`ítems del paquete (${pkg.items.length} ítems)`);
    }

    if (detailsChanged.length > 0 || (historyEntries.length === 0 && customNote)) {
        historyEntries.push(
            buildHistoryEntry(
                "Editado",
                customNote || `Actualizado: ${detailsChanged.join(", ")}.`
            )
        );
    }

    if (historyEntries.length > 0) {
        pkg.history.unshift(...historyEntries);
    }

    return await pkg.save();
};

export const togglePackageAvailability = async (
    packageId: string,
    input: TogglePackageAvailabilityInput
): Promise<IPackage> => {
    const pkg = await getPackageById(packageId);

    const prevState = pkg.isEnabled ? "Habilitado" : "Deshabilitado";
    const nextState = input.isEnabled ? "Habilitado" : "Deshabilitado";

    pkg.isEnabled = input.isEnabled;
    if (input.availableFrom !== undefined) {
        pkg.availableFrom = input.availableFrom;
    }
    if (input.availableUntil !== undefined) {
        pkg.availableUntil = input.availableUntil;
    }
    if (input.relatedEventTag !== undefined) {
        pkg.relatedEventTag = input.relatedEventTag;
    }

    pkg.history.unshift(
        buildHistoryEntry(
            input.isEnabled ? "Habilitado" : "Deshabilitado",
            input.reason?.trim() ||
                (input.isEnabled
                    ? "Paquete habilitado manualmente."
                    : "Paquete deshabilitado manualmente."),
            prevState,
            nextState
        )
    );

    return await pkg.save();
};

export const deletePackage = async (packageId: string): Promise<void> => {
    const deleted = await Package.findOneAndDelete({ packageId });
    if (!deleted) {
        throw new PackageNotFoundError(packageId);
    }
};
