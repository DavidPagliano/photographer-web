import { z } from "zod";

export const packageItemTemplateSchema = z.object({
    itemId: z.string().trim().min(1).optional(),
    concept: z.string().trim().min(1, "El concepto del ítem es obligatorio"),
    price: z.coerce.number().min(0, "El precio no puede ser negativo")
});

export const createPackageSchema = z.object({
    packageId: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1, "El nombre del paquete es obligatorio"),
    description: z.string().trim().default(""),
    eventType: z.string().trim().min(1, "El tipo de evento es obligatorio"),
    basePrice: z.coerce.number().min(0).optional(),
    items: z.array(packageItemTemplateSchema).default([]),
    isEnabled: z.boolean().default(true),
    availableFrom: z.string().trim().default(""),
    availableUntil: z.string().trim().default(""),
    relatedEventTag: z.string().trim().default(""),
    maxNearbyEvents: z.coerce.number().int().min(0).default(0),
    nearbyDaysRadius: z.coerce.number().int().min(1).default(7),
    historyNote: z.string().trim().optional()
});

export const updatePackageSchema = z.object({
    name: z.string().trim().min(1).optional(),
    description: z.string().trim().optional(),
    eventType: z.string().trim().min(1).optional(),
    basePrice: z.coerce.number().min(0).optional(),
    items: z.array(packageItemTemplateSchema).optional(),
    isEnabled: z.boolean().optional(),
    availableFrom: z.string().trim().optional(),
    availableUntil: z.string().trim().optional(),
    relatedEventTag: z.string().trim().optional(),
    maxNearbyEvents: z.coerce.number().int().min(0).optional(),
    nearbyDaysRadius: z.coerce.number().int().min(1).optional(),
    historyNote: z.string().trim().optional()
});

export const togglePackageAvailabilitySchema = z.object({
    isEnabled: z.boolean(),
    availableFrom: z.string().trim().optional(),
    availableUntil: z.string().trim().optional(),
    relatedEventTag: z.string().trim().optional(),
    reason: z.string().trim().optional()
});

export const packageParamsSchema = z.object({
    packageId: z.string().trim().min(1)
});

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
export type TogglePackageAvailabilityInput = z.infer<
    typeof togglePackageAvailabilitySchema
>;
