import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Started BIT Community database seeding...");

  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE "Message", "Announcements", "ChatRoom", "User" RESTART IDENTITY CASCADE;`,
  );

  const adminUser = await prisma.user.create({
    data: {
      name: "ACM Club Admin",
      email: "acm.admin@bitmesra.ac.in",
      ClerkId: "mock_acm_admin",
      branch: "CSE",
      role: "Club_admin",
    },
  });

  const placementAdmin = await prisma.user.create({
    data: {
      name: "Training & Placement Cell",
      email: "tnp@bitmesra.ac.in",
      ClerkId: "mock_tnp_cell",
      branch: "ALL",
      role: "Club_admin",
    },
  });

  const ieeeLead = await prisma.user.create({
    data: {
      name: "IEEE Student Branch",
      email: "ieee@bitmesra.ac.in",
      ClerkId: "mock_ieee_lead",
      branch: "ECE",
      role: "CLUB_LEAD",
    },
  });

  await prisma.chatRoom.createMany({
    data: [
      {
        name: "global",
        description: "Main BIT Mesra campus hangout, events & general chatter",
      },
      {
        name: "k24",
        description: "Batch K24 discussions, timetable, hostels & campus life",
      },
      {
        name: "k23",
        description: "Batch K23 projects, electives & internship updates",
      },
      {
        name: "k25",
        description: "Freshers hub — orientation, clubs & campus tips",
      },
      {
        name: "branch-cse",
        description: "CSE & IT labs, DSA, dev projects and semester resources",
      },
      {
        name: "branch-ece",
        description: "ECE & EEE core subjects, VLSI, embedded & robotics",
      },
      {
        name: "placements-prep",
        description: "OA experiences, resume reviews, CP & interview prep",
      },
      {
        name: "hackathons",
        description: "Find teammates for SIH, Hackathons & weekend builds",
      },
    ],
  });

  await prisma.announcements.createMany({
    data: [
      {
        title: "ACM HackBIT 2026 Registrations Open",
        description:
          "Join BIT Mesra's flagship 36-hour campus hackathon! Form teams of 2-4, pick tracks in AI, Web3, or FinTech, and win prizes worth ₹1,00,000+ along with internship interviews.",
        tag: "HACKATHON",
        eventDate: "July 10, 2026",
        eventTime: "10:00 AM • GP Birla Auditorium",
        authorId: adminUser.id,
      },
      {
        title: "Full-Stack & Cloud Deployment Workshop",
        description:
          "Hands-on evening session covering React Native, Express, PostgreSQL, and Docker deployments. Bring your laptops with Git and Node.js installed.",
        tag: "WORKSHOP",
        eventDate: "July 14, 2026",
        eventTime: "5:30 PM • Lecture Hall 2",
        authorId: ieeeLead.id,
      },
      {
        title: "Summer Internship Drive — Pre-Placement Talk",
        description:
          "Mandatory orientation for K24 pre-final year students covering eligibility criteria, CGPA cutoffs, resume format guidelines, and OA schedules.",
        tag: "PLACEMENT",
        eventDate: "July 18, 2026",
        eventTime: "4:00 PM • CAT Hall",
        authorId: placementAdmin.id,
      },
      {
        title: "Bitotsav Tech & Cultural Volunteer Call",
        description:
          "Applications are open for event coordinators, design team, and stage operations for the upcoming annual fest. Drop by the Student Activity Centre to register.",
        tag: "EVENT",
        eventDate: "July 22, 2026",
        eventTime: "6:00 PM • SAC Room 104",
        authorId: adminUser.id,
      },
    ],
  });

  const globalRoom = await prisma.chatRoom.findUnique({
    where: { name: "global" },
  });

  if (globalRoom) {
    await prisma.message.createMany({
      data: [
        {
          content:
            "Welcome to BIT Community! Drop questions, find teammates, or check campus updates anytime.",
          roomId: globalRoom.id,
          senderId: adminUser.id,
        },
        {
          content:
            "IEEE workshop seats are filling up fast — ping here if anyone needs setup help before Friday!",
          roomId: globalRoom.id,
          senderId: ieeeLead.id,
        },
      ],
    });
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
