import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Create mock Prisma client if database is not available
const createMockPrismaClient = () => {
  return {
    message: {
      findMany: async () => [],
      findUnique: async () => null,
      create: async (data: any) => ({ id: Date.now().toString(), ...data.data }),
      upsert: async (data: any) => ({ id: Date.now().toString(), ...data.create })
    },
    userSettings: {
      findFirst: async () => null,
      upsert: async (data: any) => ({ id: Date.now().toString(), ...data.create })
    },
    messageReadState: {
      upsert: async (data: any) => ({ id: Date.now().toString(), ...data.create })
    },
    community: {
      upsert: async (data: any) => ({ id: Date.now().toString(), ...data.create })
    },
    syncMetadata: {
      upsert: async (data: any) => ({ id: Date.now().toString(), ...data.create })
    }
  } as any
}

export const prisma = globalForPrisma.prisma ?? (() => {
  try {
    return new PrismaClient()
  } catch (error) {
    console.warn('Database not available, using mock client')
    return createMockPrismaClient()
  }
})()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
