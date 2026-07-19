import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database...")

  const amnesiaEmail = "piskindomek@gmail.com"

  const existingAmnesia = await prisma.user.findUnique({
    where: { email: amnesiaEmail },
  })

  if (!existingAmnesia) {
    const passwordHash = await bcrypt.hash("Amnesia123!", 12)

    await prisma.user.create({
      data: {
        email: amnesiaEmail,
        name: "Amnesia",
        passwordHash,
        role: "ADMIN",
        isVerified: true,
        isActive: true,
        userSettings: {
          create: {
            theme: "system",
            emailNotifications: true,
            locale: "en",
          },
        },
      },
    })

    console.log(`User created: ${amnesiaEmail}`)
  } else {
    console.log("Amnesia user already exists")
  }

  const adminUser = await prisma.user.findUnique({
    where: { email: "admin@example.com" },
  })

  if (adminUser) {
    await prisma.auditLog.deleteMany({ where: { userId: adminUser.id } })
    await prisma.session.deleteMany({ where: { userId: adminUser.id } })
    await prisma.account.deleteMany({ where: { userId: adminUser.id } })
    await prisma.passwordResetToken.deleteMany({ where: { userId: adminUser.id } })
    await prisma.emailVerificationToken.deleteMany({ where: { userId: adminUser.id } })
    await prisma.loginAttempt.deleteMany({ where: { userId: adminUser.id } })
    await prisma.userSetting.deleteMany({ where: { userId: adminUser.id } })
    await prisma.user.delete({ where: { email: "admin@example.com" } })
    console.log("Removed admin@example.com")
  }

  const existingStaff = await prisma.page.findUnique({ where: { slug: "staff" } })
  if (!existingStaff) {
    const initialContent = JSON.stringify({
      groups: [
        {
          name: "Admin",
          color: "#3b82f6",
          members: [
            { name: "amnesia", contact: "Discord: piskindomek\nEmail: piskindomek@gmail.com" },
          ],
        },
      ],
    })
    await prisma.page.create({
      data: { title: "Персонал", slug: "staff", content: initialContent, order: 1, allowedRoles: ["ADMIN"] },
    })
    console.log("Created page: Персонал")
  } else {
    // Update existing staff page content to structured format if needed
    try {
      JSON.parse(existingStaff.content || "{}")
    } catch {
      const initialContent = JSON.stringify({
        groups: [
          {
            name: "Admin",
            color: "#3b82f6",
            members: [
            { name: "amnesia", discord: "piskindomek", telegram: "@piskindomek" },
            ],
          },
        ],
      })
      await prisma.page.update({ where: { slug: "staff" }, data: { content: initialContent } })
      console.log("Updated staff page content")
    }
  }

  const existingHelp = await prisma.page.findUnique({ where: { slug: "help" } })
  if (!existingHelp) {
    const helpContent = JSON.stringify({
      groups: [
        {
          name: "Guides",
          color: "#22c55e",
          cards: [
            { title: "Getting Started", description: "Welcome to ZenithDLC! This guide will help you get set up." },
          ],
        },
      ],
    })
    await prisma.page.create({
      data: { title: "Помощь", slug: "help", content: helpContent, order: 2 },
    })
    console.log("Created page: Помощь")
  } else {
    try {
      JSON.parse(existingHelp.content || "{}")
    } catch {
      const helpContent = JSON.stringify({
        groups: [
          {
            name: "Guides",
            color: "#22c55e",
            cards: [
              { title: "Getting Started", description: "Welcome to ZenithDLC! This guide will help you get set up." },
            ],
          },
        ],
      })
      await prisma.page.update({ where: { slug: "help" }, data: { content: helpContent } })
      console.log("Updated help page content")
    }
  }

  const dashboardItems = [
    { title: "Profile", href: "/profile", icon: "User", order: 0, allowedRoles: [], hasSeparator: false },
    { title: "Users", href: "/users", icon: "Users", order: 1, allowedRoles: ["ADMIN"], hasSeparator: true },
    { title: "Pages", href: "/pages", icon: "FileText", order: 2, allowedRoles: ["ADMIN"], hasSeparator: false },
    { title: "Orchestra", href: "/orchestra", icon: "Music", order: 3, allowedRoles: ["ADMIN"], hasSeparator: false },
    { title: "Audit Logs", href: "/logs", icon: "FileText", order: 4, allowedRoles: ["ADMIN"], hasSeparator: false },
  ]

  for (const item of dashboardItems) {
    const existing = await prisma.dashboardItem.findUnique({ where: { href: item.href } })
    if (!existing) {
      await prisma.dashboardItem.create({ data: item })
      console.log(`Created dashboard item: ${item.title}`)
    }
  }

  console.log("Seeding complete.")
}

main()
  .catch((e) => {
    console.error("Seed error:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
