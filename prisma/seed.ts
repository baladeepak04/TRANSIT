import { PrismaClient, RoleName, VehicleStatus, DriverStatus, TripStatus, ExpenseCategory } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL as string });
const prisma = new PrismaClient({ adapter });

 

async function main() {
  console.log("Seeding roles...");
  const roleNames: RoleName[] = ["FLEET_MANAGER", "DISPATCHER", "SAFETY_OFFICER", "FINANCIAL_ANALYST"];
  const roles: Record<string, string> = {};
  for (const name of roleNames) {
    const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    roles[name] = role.id;
  }

  console.log("Seeding demo users (password for all: Password123!)...");
  const passwordHash = await bcrypt.hash("Password123!", 10);
  const demoUsers = [
    { name: "Ravi Kumar", email: "fleet.manager@transitops.demo", roleId: roles.FLEET_MANAGER },
    { name: "Anita Sharma", email: "dispatcher@transitops.demo", roleId: roles.DISPATCHER },
    { name: "Suresh Nair", email: "safety.officer@transitops.demo", roleId: roles.SAFETY_OFFICER },
    { name: "Priya Menon", email: "analyst@transitops.demo", roleId: roles.FINANCIAL_ANALYST },
  ];
  for (const u of demoUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  console.log("Seeding vehicles...");
  const vehicleData = [
    { regNumber: "TN-01-AB-1234", name: "Tata Ace Gold", type: "Mini Truck", maxLoadCapacity: 750, odometer: 24500, acquisitionCost: 650000, region: "South", status: VehicleStatus.AVAILABLE },
    { regNumber: "TN-02-CD-5678", name: "Ashok Leyland Dost", type: "LCV", maxLoadCapacity: 1500, odometer: 51200, acquisitionCost: 950000, region: "South", status: VehicleStatus.AVAILABLE },
    { regNumber: "KA-03-EF-9012", name: "Eicher Pro 2049", type: "Truck", maxLoadCapacity: 4000, odometer: 88000, acquisitionCost: 1850000, region: "West", status: VehicleStatus.IN_SHOP },
    { regNumber: "KA-04-GH-3456", name: "Mahindra Bolero Pickup", type: "Pickup", maxLoadCapacity: 1000, odometer: 15300, acquisitionCost: 720000, region: "West", status: VehicleStatus.AVAILABLE },
    { regNumber: "MH-05-IJ-7890", name: "Tata 1613 Trailer", type: "Trailer", maxLoadCapacity: 9000, odometer: 132000, acquisitionCost: 3200000, region: "North", status: VehicleStatus.RETIRED },
    { regNumber: "MH-06-KL-2345", name: "Bharatbenz 1617", type: "Truck", maxLoadCapacity: 5000, odometer: 42000, acquisitionCost: 2100000, region: "North", status: VehicleStatus.ON_TRIP },
  ];
  const vehicles = [];
  for (const v of vehicleData) {
    vehicles.push(await prisma.vehicle.upsert({ where: { regNumber: v.regNumber }, update: {}, create: v }));
  }

  console.log("Seeding drivers...");
  const now = new Date();
  const in10Days = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
  const in400Days = new Date(now.getTime() + 400 * 24 * 60 * 60 * 1000);
  const past30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const driverData = [
    { name: "Muthu Vel", licenseNumber: "TN0120230001", licenseCategory: "HMV", licenseExpiry: in400Days, contactNumber: "9840012345", safetyScore: 92, status: DriverStatus.AVAILABLE },
    { name: "Karthik Raja", licenseNumber: "TN0120230002", licenseCategory: "LMV", licenseExpiry: in10Days, contactNumber: "9840012346", safetyScore: 85, status: DriverStatus.AVAILABLE },
    { name: "Arun Prasad", licenseNumber: "KA0120230003", licenseCategory: "HMV", licenseExpiry: past30Days, contactNumber: "9840012347", safetyScore: 78, status: DriverStatus.OFF_DUTY },
    { name: "Vignesh Iyer", licenseNumber: "KA0120230004", licenseCategory: "HMV", licenseExpiry: in400Days, contactNumber: "9840012348", safetyScore: 65, status: DriverStatus.SUSPENDED },
    { name: "Bala Subramaniam", licenseNumber: "MH0120230005", licenseCategory: "HMV", licenseExpiry: in400Days, contactNumber: "9840012349", safetyScore: 95, status: DriverStatus.ON_TRIP },
  ];
  const drivers = [];
  for (const d of driverData) {
    drivers.push(await prisma.driver.upsert({ where: { licenseNumber: d.licenseNumber }, update: {}, create: d }));
  }

  console.log("Seeding a completed trip, a dispatched trip, and a draft trip...");
  const completedTrip = await prisma.trip.create({
    data: {
      source: "Chennai",
      destination: "Bengaluru",
      vehicleId: vehicles[0].id,
      driverId: drivers[0].id,
      cargoWeight: 600,
      plannedDistance: 350,
      status: TripStatus.COMPLETED,
      dispatchedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      completedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
    },
  });

  const dispatchedTrip = await prisma.trip.create({
    data: {
      source: "Mumbai",
      destination: "Pune",
      vehicleId: vehicles[5].id, // ON_TRIP vehicle
      driverId: drivers[4].id, // ON_TRIP driver
      cargoWeight: 3000,
      plannedDistance: 150,
      status: TripStatus.DISPATCHED,
      dispatchedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.trip.create({
    data: {
      source: "Coimbatore",
      destination: "Madurai",
      vehicleId: vehicles[3].id,
      driverId: drivers[1].id,
      cargoWeight: 400,
      plannedDistance: 210,
      status: TripStatus.DRAFT,
    },
  });

  console.log("Seeding maintenance log (active, matching the IN_SHOP vehicle)...");
  await prisma.maintenanceLog.create({
    data: {
      vehicleId: vehicles[2].id,
      serviceType: "Full Service",
      description: "Engine overhaul and brake replacement",
      isActive: true,
    },
  });

  console.log("Seeding fuel logs and expenses...");
  await prisma.fuelLog.createMany({
    data: [
      { vehicleId: vehicles[0].id, tripId: completedTrip.id, liters: 45, cost: 4500, date: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
      { vehicleId: vehicles[5].id, tripId: dispatchedTrip.id, liters: 90, cost: 9200, date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000) },
      { vehicleId: vehicles[1].id, liters: 30, cost: 3100, date: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000) },
    ],
  });

  await prisma.expense.createMany({
    data: [
      { vehicleId: vehicles[0].id, tripId: completedTrip.id, category: ExpenseCategory.TOLL, amount: 850, date: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
      { vehicleId: vehicles[2].id, category: ExpenseCategory.MAINTENANCE, amount: 42000, note: "Engine overhaul", date: now },
      { vehicleId: vehicles[3].id, category: ExpenseCategory.REPAIR, amount: 3200, note: "Tyre puncture repair", date: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) },
    ],
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
