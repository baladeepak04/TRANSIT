import { prisma } from "./prisma";
import { VehicleStatus, DriverStatus, TripStatus } from "@prisma/client";

// Central place for every mandatory business rule in the spec.
// Each function throws a BusinessRuleError with a user-facing message on violation.

export class BusinessRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BusinessRuleError";
  }
}

// ---------- TRIP CREATION ----------

export async function createTrip(input: {
  source: string;
  destination: string;
  vehicleId: string;
  driverId: string;
  cargoWeight: number;
  plannedDistance: number;
}) {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: input.vehicleId } });
  const driver = await prisma.driver.findUnique({ where: { id: input.driverId } });

  if (!vehicle) throw new BusinessRuleError("Vehicle not found.");
  if (!driver) throw new BusinessRuleError("Driver not found.");

  // Retired or In Shop vehicles must never appear in dispatch selection
  if (vehicle.status === VehicleStatus.RETIRED) {
    throw new BusinessRuleError("This vehicle is retired and cannot be assigned to trips.");
  }
  if (vehicle.status === VehicleStatus.IN_SHOP) {
    throw new BusinessRuleError("This vehicle is in maintenance and cannot be assigned to trips.");
  }
  if (vehicle.status === VehicleStatus.ON_TRIP) {
    throw new BusinessRuleError("This vehicle is already on a trip.");
  }

  // Drivers with expired licenses or Suspended status cannot be assigned
  if (driver.licenseExpiry < new Date()) {
    throw new BusinessRuleError("This driver's license has expired and cannot be assigned to trips.");
  }
  if (driver.status === DriverStatus.SUSPENDED) {
    throw new BusinessRuleError("This driver is suspended and cannot be assigned to trips.");
  }
  if (driver.status === DriverStatus.ON_TRIP) {
    throw new BusinessRuleError("This driver is already on a trip.");
  }

  // Cargo weight must not exceed vehicle max load capacity
  if (input.cargoWeight > vehicle.maxLoadCapacity) {
    throw new BusinessRuleError(
      `Cargo weight (${input.cargoWeight}kg) exceeds this vehicle's max load capacity (${vehicle.maxLoadCapacity}kg).`
    );
  }

  return prisma.trip.create({
    data: {
      source: input.source,
      destination: input.destination,
      vehicleId: input.vehicleId,
      driverId: input.driverId,
      cargoWeight: input.cargoWeight,
      plannedDistance: input.plannedDistance,
      status: TripStatus.DRAFT,
    },
  });
}

// ---------- TRIP LIFECYCLE ----------

export async function dispatchTrip(tripId: string) {
  return prisma.$transaction(async (tx) => {
    const trip = await tx.trip.findUnique({
      where: { id: tripId },
      include: { vehicle: true, driver: true },
    });
    if (!trip) throw new BusinessRuleError("Trip not found.");
    if (trip.status !== TripStatus.DRAFT) {
      throw new BusinessRuleError("Only draft trips can be dispatched.");
    }
    if (trip.vehicle.status !== VehicleStatus.AVAILABLE) {
      throw new BusinessRuleError("Vehicle is not available for dispatch.");
    }
    if (trip.driver.status !== DriverStatus.AVAILABLE) {
      throw new BusinessRuleError("Driver is not available for dispatch.");
    }
    if (trip.driver.licenseExpiry < new Date()) {
      throw new BusinessRuleError("Driver's license has expired.");
    }

    // Dispatching changes both vehicle and driver status to On Trip
    await tx.vehicle.update({ where: { id: trip.vehicleId }, data: { status: VehicleStatus.ON_TRIP } });
    await tx.driver.update({ where: { id: trip.driverId }, data: { status: DriverStatus.ON_TRIP } });

    return tx.trip.update({
      where: { id: tripId },
      data: { status: TripStatus.DISPATCHED, dispatchedAt: new Date() },
    });
  });
}

export async function completeTrip(tripId: string) {
  return prisma.$transaction(async (tx) => {
    const trip = await tx.trip.findUnique({ where: { id: tripId } });
    if (!trip) throw new BusinessRuleError("Trip not found.");
    if (trip.status !== TripStatus.DISPATCHED) {
      throw new BusinessRuleError("Only dispatched trips can be completed.");
    }

    // Completing a trip restores vehicle and driver to Available
    await tx.vehicle.update({ where: { id: trip.vehicleId }, data: { status: VehicleStatus.AVAILABLE } });
    await tx.driver.update({ where: { id: trip.driverId }, data: { status: DriverStatus.AVAILABLE } });

    return tx.trip.update({
      where: { id: tripId },
      data: { status: TripStatus.COMPLETED, completedAt: new Date() },
    });
  });
}

export async function cancelTrip(tripId: string) {
  return prisma.$transaction(async (tx) => {
    const trip = await tx.trip.findUnique({ where: { id: tripId } });
    if (!trip) throw new BusinessRuleError("Trip not found.");
    if (trip.status === TripStatus.COMPLETED || trip.status === TripStatus.CANCELLED) {
      throw new BusinessRuleError("Completed or cancelled trips cannot be cancelled again.");
    }

    // Cancelling a dispatched trip restores vehicle and driver to Available.
    // A draft trip never changed vehicle/driver status, so nothing to restore there.
    if (trip.status === TripStatus.DISPATCHED) {
      await tx.vehicle.update({ where: { id: trip.vehicleId }, data: { status: VehicleStatus.AVAILABLE } });
      await tx.driver.update({ where: { id: trip.driverId }, data: { status: DriverStatus.AVAILABLE } });
    }

    return tx.trip.update({
      where: { id: tripId },
      data: { status: TripStatus.CANCELLED, cancelledAt: new Date() },
    });
  });
}

// ---------- MAINTENANCE LIFECYCLE ----------

export async function openMaintenance(input: { vehicleId: string; serviceType: string; description?: string }) {
  return prisma.$transaction(async (tx) => {
    const vehicle = await tx.vehicle.findUnique({ where: { id: input.vehicleId } });
    if (!vehicle) throw new BusinessRuleError("Vehicle not found.");
    if (vehicle.status === VehicleStatus.ON_TRIP) {
      throw new BusinessRuleError("Cannot open maintenance while the vehicle is on a trip.");
    }
    if (vehicle.status === VehicleStatus.RETIRED) {
      throw new BusinessRuleError("Cannot open maintenance for a retired vehicle.");
    }

    const log = await tx.maintenanceLog.create({
      data: {
        vehicleId: input.vehicleId,
        serviceType: input.serviceType,
        description: input.description,
        isActive: true,
      },
    });

    // Creating active maintenance changes vehicle status to In Shop
    await tx.vehicle.update({ where: { id: input.vehicleId }, data: { status: VehicleStatus.IN_SHOP } });

    return log;
  });
}

export async function closeMaintenance(maintenanceId: string, cost?: number) {
  return prisma.$transaction(async (tx) => {
    const log = await tx.maintenanceLog.findUnique({ where: { id: maintenanceId }, include: { vehicle: true } });
    if (!log) throw new BusinessRuleError("Maintenance record not found.");
    if (!log.isActive) throw new BusinessRuleError("This maintenance record is already closed.");

    await tx.maintenanceLog.update({
      where: { id: maintenanceId },
      data: { isActive: false, closedAt: new Date(), cost: cost ?? log.cost },
    });

    // Closing maintenance restores vehicle to Available unless retired
    if (log.vehicle.status !== VehicleStatus.RETIRED) {
      await tx.vehicle.update({ where: { id: log.vehicleId }, data: { status: VehicleStatus.AVAILABLE } });
    }

    return tx.maintenanceLog.findUnique({ where: { id: maintenanceId } });
  });
}

// ---------- DASHBOARD / ANALYTICS ----------

export async function getFleetKpis() {
  const [activeVehicles, availableVehicles, inShop, activeTrips, pendingTrips, driversOnDuty, totalVehicles] =
    await Promise.all([
      prisma.vehicle.count({ where: { status: { in: [VehicleStatus.AVAILABLE, VehicleStatus.ON_TRIP] } } }),
      prisma.vehicle.count({ where: { status: VehicleStatus.AVAILABLE } }),
      prisma.vehicle.count({ where: { status: VehicleStatus.IN_SHOP } }),
      prisma.trip.count({ where: { status: TripStatus.DISPATCHED } }),
      prisma.trip.count({ where: { status: TripStatus.DRAFT } }),
      prisma.driver.count({ where: { status: DriverStatus.ON_TRIP } }),
      prisma.vehicle.count({ where: { status: { not: VehicleStatus.RETIRED } } }),
    ]);

  const fleetUtilization = totalVehicles > 0 ? Math.round((activeTrips / totalVehicles) * 100) : 0;

  return {
    activeVehicles,
    availableVehicles,
    vehiclesInMaintenance: inShop,
    activeTrips,
    pendingTrips,
    driversOnDuty,
    fleetUtilizationPct: fleetUtilization,
  };
}

export async function getVehicleCostReport(vehicleId: string) {
  const [fuelLogs, expenses, maintenanceLogs, vehicle, trips] = await Promise.all([
    prisma.fuelLog.findMany({ where: { vehicleId } }),
    prisma.expense.findMany({ where: { vehicleId } }),
    prisma.maintenanceLog.findMany({ where: { vehicleId } }),
    prisma.vehicle.findUnique({ where: { id: vehicleId } }),
    prisma.trip.findMany({ where: { vehicleId, status: TripStatus.COMPLETED } }),
  ]);

  const totalFuelCost = fuelLogs.reduce((sum, f) => sum + f.cost, 0);
  const totalFuelLiters = fuelLogs.reduce((sum, f) => sum + f.liters, 0);
  const totalExpenseCost = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalMaintenanceCost = maintenanceLogs.reduce((sum, m) => sum + (m.cost ?? 0), 0);
  const totalDistance = trips.reduce((sum, t) => sum + t.plannedDistance, 0);

  const totalOperationalCost = totalFuelCost + totalExpenseCost + totalMaintenanceCost;
  const fuelEfficiency = totalFuelLiters > 0 ? totalDistance / totalFuelLiters : 0;

  // Vehicle ROI = (Revenue - (Maintenance + Fuel)) / Acquisition Cost
  // Revenue isn't in the current spec's data model — assumed 0 unless tracked elsewhere.
  const revenue = 0;
  const roi = vehicle && vehicle.acquisitionCost > 0
    ? (revenue - (totalMaintenanceCost + totalFuelCost)) / vehicle.acquisitionCost
    : 0;

  return {
    vehicleId,
    totalFuelCost,
    totalExpenseCost,
    totalMaintenanceCost,
    totalOperationalCost,
    fuelEfficiency, // distance per liter
    roi,
  };
}

export async function getExpiringDocuments(withinDays = 30) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + withinDays);

  const expiringLicenses = await prisma.driver.findMany({
    where: { licenseExpiry: { lte: cutoff }, status: { not: DriverStatus.SUSPENDED } },
    orderBy: { licenseExpiry: "asc" },
  });

  return { expiringLicenses };
}
