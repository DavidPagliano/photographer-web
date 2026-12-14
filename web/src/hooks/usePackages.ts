import { useCallback, useMemo, useState } from 'react';
import {
  addPackageHistoryNoteLocal,
  createPackageLocal,
  deletePackageLocal,
  evaluatePackageAvailability,
  getPackages,
  togglePackageEnabledLocal,
  updatePackageLocal,
} from '../services/packageService';
import type { IEvent, IPackage, PackageFormInput } from '../types';

export const usePackages = (bookedEvents: IEvent[] = []) => {
  const [packages, setPackages] = useState<IPackage[]>(() => getPackages());

  const addPackage = useCallback((input: PackageFormInput) => {
    const created = createPackageLocal(input);
    setPackages(getPackages());
    return created;
  }, []);

  const editPackage = useCallback((packageId: string, input: PackageFormInput) => {
    const updated = updatePackageLocal(packageId, input);
    setPackages(updated);
  }, []);

  const togglePackage = useCallback(
    (packageId: string, isEnabled: boolean, reason?: string) => {
      const updated = togglePackageEnabledLocal(packageId, isEnabled, reason);
      setPackages(updated);
    },
    []
  );

  const addHistoryNote = useCallback((packageId: string, note: string) => {
    const updated = addPackageHistoryNoteLocal(packageId, note);
    setPackages(updated);
  }, []);

  const removePackage = useCallback((packageId: string) => {
    const updated = deletePackageLocal(packageId);
    setPackages(updated);
  }, []);

  const availabilityById = useMemo(() => {
    const map: Record<
      string,
      ReturnType<typeof evaluatePackageAvailability>
    > = {};
    packages.forEach((pkg) => {
      map[pkg.packageId] = evaluatePackageAvailability(pkg, bookedEvents);
    });
    return map;
  }, [packages, bookedEvents]);

  const activePackages = useMemo(
    () =>
      packages.filter((pkg) => availabilityById[pkg.packageId]?.isEffectivelyActive),
    [packages, availabilityById]
  );

  return {
    packages,
    activePackages,
    availabilityById,
    packagesCount: packages.length,
    activePackagesCount: activePackages.length,
    addPackage,
    editPackage,
    togglePackage,
    addHistoryNote,
    removePackage,
    evaluateAvailability: (pkg: IPackage, referenceDate?: string) =>
      evaluatePackageAvailability(pkg, bookedEvents, referenceDate),
  };
};
