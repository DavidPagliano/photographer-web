import type { RequestHandler } from "express";
import { packageParamsSchema } from "../schemas/package.schema";
import * as packageService from "../services/package.service";

type PackageParams = { packageId: string };

export const createPackage: RequestHandler = async (req, res, next) => {
    try {
        const created = await packageService.createPackage(req.body);
        res.status(201).json(created);
    } catch (error) {
        next(error);
    }
};

export const listPackages: RequestHandler = async (req, res, next) => {
    try {
        const search =
            typeof req.query.search === "string" ? req.query.search : undefined;
        const eventType =
            typeof req.query.eventType === "string"
                ? req.query.eventType
                : undefined;
        const isEnabled =
            req.query.isEnabled === "true"
                ? true
                : req.query.isEnabled === "false"
                  ? false
                  : undefined;
        const activeOnly = req.query.activeOnly === "true";
        const referenceDate =
            typeof req.query.referenceDate === "string"
                ? req.query.referenceDate
                : undefined;

        const packages = await packageService.listPackages({
            ...(search !== undefined ? { search } : {}),
            ...(eventType !== undefined ? { eventType } : {}),
            ...(isEnabled !== undefined ? { isEnabled } : {}),
            activeOnly,
            ...(referenceDate !== undefined ? { referenceDate } : {})
        });
        res.json({ data: packages });
    } catch (error) {
        next(error);
    }
};

export const getPackage: RequestHandler<PackageParams> = async (
    req,
    res,
    next
) => {
    const parsed = packageParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        res.status(400).json({ message: "Identificador de paquete inválido" });
        return;
    }

    try {
        const pkg = await packageService.getPackageById(parsed.data.packageId);
        res.json(pkg);
    } catch (error) {
        next(error);
    }
};

export const getPackageHistory: RequestHandler<PackageParams> = async (
    req,
    res,
    next
) => {
    const parsed = packageParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        res.status(400).json({ message: "Identificador de paquete inválido" });
        return;
    }

    try {
        const history = await packageService.getPackageHistory(
            parsed.data.packageId
        );
        res.json({ data: history });
    } catch (error) {
        next(error);
    }
};

export const updatePackage: RequestHandler<PackageParams> = async (
    req,
    res,
    next
) => {
    const parsed = packageParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        res.status(400).json({ message: "Identificador de paquete inválido" });
        return;
    }

    try {
        const updated = await packageService.updatePackage(
            parsed.data.packageId,
            req.body
        );
        res.json(updated);
    } catch (error) {
        next(error);
    }
};

export const togglePackageAvailability: RequestHandler<PackageParams> = async (
    req,
    res,
    next
) => {
    const parsed = packageParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        res.status(400).json({ message: "Identificador de paquete inválido" });
        return;
    }

    try {
        const updated = await packageService.togglePackageAvailability(
            parsed.data.packageId,
            req.body
        );
        res.json(updated);
    } catch (error) {
        next(error);
    }
};

export const deletePackage: RequestHandler<PackageParams> = async (
    req,
    res,
    next
) => {
    const parsed = packageParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        res.status(400).json({ message: "Identificador de paquete inválido" });
        return;
    }

    try {
        await packageService.deletePackage(parsed.data.packageId);
        res.status(204).end();
    } catch (error) {
        next(error);
    }
};
