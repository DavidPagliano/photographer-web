import { Router } from "express";
import * as packageController from "../controllers/package.controller";
import { validateBody } from "../middlewares/validate";
import {
    createPackageSchema,
    togglePackageAvailabilitySchema,
    updatePackageSchema
} from "../schemas/package.schema";

const router = Router();

router.post("/", validateBody(createPackageSchema), packageController.createPackage);
router.get("/", packageController.listPackages);
router.get("/:packageId", packageController.getPackage);
router.get("/:packageId/history", packageController.getPackageHistory);
router.put(
    "/:packageId",
    validateBody(updatePackageSchema),
    packageController.updatePackage
);
router.patch(
    "/:packageId/availability",
    validateBody(togglePackageAvailabilitySchema),
    packageController.togglePackageAvailability
);
router.delete("/:packageId", packageController.deletePackage);

export default router;
