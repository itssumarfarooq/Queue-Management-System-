// @ts-ignore
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Cleanup existing data
  await prisma.auditLog.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.token.deleteMany();
  await prisma.counter.deleteMany(); // Cascade delete handles implicit m-n, but being safe
  await prisma.service.deleteMany();
  await prisma.staffUser.deleteMany();
  await prisma.branch.deleteMany();

  // Real-world data for Pakistani Cities and NADRA Centers
  const cityData = [
    {
      name: 'Islamabad',
      branches: [
        { name: 'NADRA Mega Center Blue Area', address: 'Blue Area, Jinnah Avenue' },
        { name: 'NADRA Center G-10', address: 'G-10 Markaz' },
        { name: 'NADRA Center Tarlai', address: 'Lehtrar Road, Tarlai Kalan' },
        { name: 'NADRA Executive Center G-8', address: 'G-8 Markaz' },
        { name: 'NADRA Center Bhara Kahu', address: 'Murree Road, Bhara Kahu' }
      ]
    },
    {
      name: 'Lahore',
      branches: [
        { name: 'NADRA Mega Center Shimla Pahari', address: 'Egerton Road' },
        { name: 'NADRA Mega Center DHA', address: 'DHA Phase 4' },
        { name: 'NADRA Center Township', address: 'Peco Road, Township' },
        { name: 'NADRA Executive Center Abbots Road', address: 'Abbots Road' },
        { name: 'NADRA Center Samanabad', address: 'Main Blvd, Samanabad' }
      ]
    },
    {
      name: 'Karachi',
      branches: [
        { name: 'NADRA Mega Center North Nazimabad', address: 'Euro Twin Tower' },
        { name: 'NADRA Mega Center DHA', address: 'DHA Phase 5' },
        { name: 'NADRA Mega Center Siemens Chowrangi', address: 'Siemens Chowrangi' },
        { name: 'NADRA Center Saddar', address: 'Saddar' },
        { name: 'NADRA Center Awami Markaz', address: 'Shahrah-e-Faisal' },
        { name: 'NADRA Executive Center Clifton', address: 'Clifton Block 8' }
      ]
    },
    {
      name: 'Rawalpindi',
      branches: [
        { name: 'NADRA Mega Center Rehmanabad', address: 'Murree Road, Rehmanabad' },
        { name: 'NADRA Center Chandni Chowk', address: 'Chandni Chowk, Murree Road' },
        { name: 'NADRA Office Adiala Road', address: 'Adiala Road' }
      ]
    },
    {
      name: 'Bahawalpur',
      branches: [
        { name: 'NADRA Executive Registration Center', address: 'Model Town A' },
        { name: 'NADRA Mega Center', address: 'Near GPO, Mall Road' },
        { name: 'NADRA NRC Ahmedpur East', address: 'Ahmedpur East' },
        { name: 'NADRA NRC Yazman', address: 'Yazman Mandi' },
        { name: 'NADRA NRC Hasilpur', address: 'Hasilpur' }
      ]
    },
    {
      name: 'Multan',
      branches: [
        { name: 'NADRA Executive Registration Center', address: 'Bosan Road' },
        { name: 'NADRA Mega Center', address: 'Abdali Road' },
        { name: 'NADRA Center Mumtazabad', address: 'Vehari Road' }
      ]
    },
    {
      name: 'Faisalabad',
      branches: [
        { name: 'NADRA Mega Center', address: 'Susan Road, Madina Town' },
        { name: 'NADRA Center Jhang Road', address: 'Jhang Road' },
        { name: 'NADRA Center Samanabad', address: 'Samanabad' }
      ]
    },
    {
      name: 'Peshawar',
      branches: [
        { name: 'NADRA Mega Center', address: 'Tehkal Payan, University Road' },
        { name: 'NADRA Center Hayatabad', address: 'Phase 5, Hayatabad' },
        { name: 'NADRA Executive Center', address: 'Saddar Road' }
      ]
    },
    {
      name: 'Quetta',
      branches: [
        { name: 'NADRA Mega Center', address: 'Sariab Road' },
        { name: 'NADRA Center Zarghoon Road', address: 'Zarghoon Road' }
      ]
    },
    {
      name: 'Gujranwala',
      branches: [
        { name: 'NADRA Mega Center', address: 'G.T. Road' },
        { name: 'NADRA Executive Center', address: 'Satellite Town' }
      ]
    },
    {
      name: 'Sialkot',
      branches: [
        { name: 'NADRA Executive Center', address: 'Paris Road' },
        { name: 'NADRA Center Daska', address: 'Daska Road' }
      ]
    },
    {
      name: 'Hyderabad',
      branches: [
        { name: 'NADRA Mega Center', address: 'Auto Bhan Road' },
        { name: 'NADRA Center Latifabad', address: 'Latifabad Unit 7' }
      ]
    },
    {
      name: 'Sukkur',
      branches: [
        { name: 'NADRA Registration Center', address: 'Shikarpur Road' }
      ]
    },
    {
      name: 'Sargodha',
      branches: [
        { name: 'NADRA Executive Center', address: 'University Road' }
      ]
    },
    {
      name: 'Muzaffarabad',
      branches: [
        { name: 'NADRA Registration Center', address: 'Bank Road' }
      ]
    },
    {
      name: 'Gilgit',
      branches: [
        { name: 'NADRA Registration Center', address: 'Jutial' }
      ]
    }
  ];

  for (const city of cityData) {
    for (const branchInfo of city.branches) {
      // Create Branch
      const branch = await prisma.branch.create({
        data: {
          name: branchInfo.name,
          city: city.name,
          address: branchInfo.address,
        },
      });

      // Standard Services
      const s1 = await prisma.service.create({
        data: { branchId: branch.id, name: 'CNIC Renewal', avgHandleMinutes: 12 }
      });
      const s2 = await prisma.service.create({
        data: { branchId: branch.id, name: 'New Registration (CRC/NICOP)', avgHandleMinutes: 18 }
      });
      const s3 = await prisma.service.create({
        data: { branchId: branch.id, name: 'Family Cert (FRC)', avgHandleMinutes: 8 }
      });
      const s4 = await prisma.service.create({
        data: { branchId: branch.id, name: 'Biometric Verification', avgHandleMinutes: 5 }
      });

      // Counters (Simulate 3 counters)
      await prisma.counter.create({
        data: { branchId: branch.id, name: 'Counter 1 (General)', services: { connect: [{ id: s1.id }, { id: s4.id }] } }
      });
      await prisma.counter.create({
        data: { branchId: branch.id, name: 'Counter 2 (New Reg)', services: { connect: [{ id: s2.id }] } }
      });
      await prisma.counter.create({
        data: { branchId: branch.id, name: 'Counter 3 (Express)', services: { connect: [{ id: s3.id }, { id: s1.id }] } }
      });
    }
  }

  // Create Default Users (Assigned to the first branch in Islamabad)
  const defaultBranch = await prisma.branch.findFirst({ where: { city: 'Islamabad' } });
  
  if (defaultBranch) {
    await prisma.staffUser.create({
      data: {
        branchId: defaultBranch.id,
        name: 'Admin User',
        username: 'admin',
        passwordHash: 'admin123',
        role: 'ADMIN',
      },
    });

    await prisma.staffUser.create({
      data: {
        branchId: defaultBranch.id,
        name: 'Ali Khan',
        username: 'staff',
        passwordHash: 'staff123',
        role: 'STAFF',
      },
    });
  }

  console.log('✅ Seed completed successfully with major Pakistani cities!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => await prisma.$disconnect());
