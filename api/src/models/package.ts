import mongoose, { Schema, Document } from "mongoose";

export type PackageHistoryAction =
    | "Creado"
    | "Editado"
    | "Habilitado"
    | "Deshabilitado"
    | "Vigencia actualizada"
    | "Precio actualizado";

export interface IPackageItemTemplate {
    itemId: string;
    concept: string;
    price: number;
}

export interface IPackageHistoryEntry {
    historyId: string;
    timestamp: Date;
    action: PackageHistoryAction;
    summary: string;
    previousValue?: string;
    newValue?: string;
}

export interface IPackage extends Document {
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
    createdAt: Date;
    updatedAt: Date;
}

const packageItemTemplateSchema: Schema<IPackageItemTemplate> =
    new Schema<IPackageItemTemplate>(
        {
            itemId: { type: String, required: true, trim: true },
            concept: { type: String, required: true, trim: true },
            price: { type: Number, required: true, min: 0 }
        },
        { _id: false }
    );

const packageHistoryEntrySchema: Schema<IPackageHistoryEntry> =
    new Schema<IPackageHistoryEntry>(
        {
            historyId: { type: String, required: true, trim: true },
            timestamp: { type: Date, default: Date.now },
            action: {
                type: String,
                enum: [
                    "Creado",
                    "Editado",
                    "Habilitado",
                    "Deshabilitado",
                    "Vigencia actualizada",
                    "Precio actualizado"
                ],
                required: true
            },
            summary: { type: String, required: true, trim: true },
            previousValue: { type: String },
            newValue: { type: String }
        },
        { _id: false }
    );

const packageSchema: Schema<IPackage> = new Schema<IPackage>(
    {
        packageId: { type: String, unique: true, required: true, trim: true },
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
        eventType: { type: String, required: true, trim: true },
        basePrice: { type: Number, required: true, min: 0 },
        items: { type: [packageItemTemplateSchema], default: [] },
        isEnabled: { type: Boolean, default: true },
        availableFrom: { type: String, default: "", trim: true },
        availableUntil: { type: String, default: "", trim: true },
        relatedEventTag: { type: String, default: "", trim: true },
        maxNearbyEvents: { type: Number, default: 0, min: 0 },
        nearbyDaysRadius: { type: Number, default: 7, min: 1 },
        history: { type: [packageHistoryEntrySchema], default: [] }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

export default mongoose.model<IPackage>("Package", packageSchema);
