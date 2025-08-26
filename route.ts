
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await prisma.userSettings.findFirst({
      where: { userId: 'default-user' }
    });

    if (!settings) {
      // Create default settings
      const defaultSettings = await prisma.userSettings.create({
        data: {
          user: {
            connectOrCreate: {
              where: { id: 'default-user' },
              create: {
                id: 'default-user',
                email: 'user@intelligent.com',
                name: 'Default User'
              }
            }
          }
        }
      });
      return NextResponse.json(defaultSettings);
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json(
      { error: 'Failed to get settings' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Only allow specific fields to be updated
    const allowedFields = {
      apiEndpoint: data.apiEndpoint,
      authToken: data.authToken,
      bypassKey: data.bypassKey,
      audioEnabled: data.audioEnabled,
      pushEnabled: data.pushEnabled,
      autoRefreshEnabled: data.autoRefreshEnabled,
      refreshInterval: data.refreshInterval,
    };

    // Remove undefined values
    const updateData = Object.fromEntries(
      Object.entries(allowedFields).filter(([_, value]) => value !== undefined)
    );
    
    const settings = await prisma.userSettings.upsert({
      where: { userId: 'default-user' },
      update: {
        ...updateData,
        updatedAt: new Date()
      },
      create: {
        ...updateData,
        user: {
          connectOrCreate: {
            where: { id: 'default-user' },
            create: {
              id: 'default-user',
              email: 'user@intelligent.com',
              name: 'Default User'
            }
          }
        }
      }
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
