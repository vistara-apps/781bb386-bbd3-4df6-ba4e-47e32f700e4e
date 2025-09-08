import { NextRequest, NextResponse } from 'next/server'
import { farcasterService } from '@/lib/farcaster'
import { userService, contactService } from '@/lib/supabase'
import { createFrameMetadata } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action') || 'home'

  try {
    switch (action) {
      case 'home':
        return getHomeFrame()
      case 'contacts':
        return getContactsFrame()
      case 'groups':
        return getGroupsFrame()
      default:
        return getHomeFrame()
    }
  } catch (error) {
    console.error('Frame GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { untrustedData, trustedData } = body

    // Validate the frame request
    const validation = await farcasterService.validateFrameRequest(trustedData?.messageBytes || '')
    
    if (!validation.valid) {
      return NextResponse.json({ error: 'Invalid frame request' }, { status: 400 })
    }

    const fid = validation.fid
    const buttonIndex = untrustedData?.buttonIndex || 1

    // Handle different button actions
    switch (buttonIndex) {
      case 1:
        return handleConnectAction(fid!)
      case 2:
        return handleViewContactsAction(fid!)
      case 3:
        return handlePrioritizeAction(fid!)
      case 4:
        return handleGroupsAction(fid!)
      default:
        return getHomeFrame()
    }
  } catch (error) {
    console.error('Frame POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function getHomeFrame() {
  const frameMetadata = createFrameMetadata({
    image: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame/image?type=home`,
    buttons: [
      { label: 'Connect Account', action: 'post' },
      { label: 'View Contacts', action: 'post' },
      { label: 'AI Prioritize', action: 'post' },
      { label: 'Manage Groups', action: 'post' },
    ],
    postUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame`,
  })

  return new NextResponse(
    `<!DOCTYPE html>
    <html>
      <head>
        <title>ConnectFlow - Smart Contact Management</title>
        <meta property="og:title" content="ConnectFlow" />
        <meta property="og:description" content="Smartly organize and engage your network" />
        ${frameMetadata}
      </head>
      <body>
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: system-ui;">
          <h1>ConnectFlow</h1>
          <p>Smartly organize and engage your network</p>
          <p>Use this frame in a Farcaster client to get started!</p>
        </div>
      </body>
    </html>`,
    {
      headers: {
        'Content-Type': 'text/html',
      },
    }
  )
}

async function getContactsFrame(userId?: string) {
  let contactCount = 0
  let highPriorityCount = 0

  if (userId) {
    try {
      const contacts = await contactService.getByUserId(userId)
      contactCount = contacts.length
      highPriorityCount = contacts.filter(c => c.priorityScore >= 80).length
    } catch (error) {
      console.error('Error fetching contacts for frame:', error)
    }
  }

  const frameMetadata = createFrameMetadata({
    image: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame/image?type=contacts&count=${contactCount}&priority=${highPriorityCount}`,
    buttons: [
      { label: 'Import Contacts', action: 'post' },
      { label: 'View All', action: 'post' },
      { label: 'Prioritize', action: 'post' },
      { label: 'Back to Home', action: 'post' },
    ],
    postUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame`,
  })

  return new NextResponse(
    `<!DOCTYPE html>
    <html>
      <head>
        <title>ConnectFlow - Your Contacts</title>
        <meta property="og:title" content="ConnectFlow - Contacts" />
        <meta property="og:description" content="Manage your network contacts" />
        ${frameMetadata}
      </head>
      <body>
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: system-ui;">
          <h1>Your Contacts</h1>
          <p>Total: ${contactCount} | High Priority: ${highPriorityCount}</p>
        </div>
      </body>
    </html>`,
    {
      headers: {
        'Content-Type': 'text/html',
      },
    }
  )
}

async function getGroupsFrame(userId?: string) {
  let groupCount = 0

  if (userId) {
    try {
      const groups = await contactService.getByUserId(userId) // This should be groupService
      groupCount = groups.length
    } catch (error) {
      console.error('Error fetching groups for frame:', error)
    }
  }

  const frameMetadata = createFrameMetadata({
    image: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame/image?type=groups&count=${groupCount}`,
    buttons: [
      { label: 'Create Group', action: 'post' },
      { label: 'View Groups', action: 'post' },
      { label: 'AI Suggest', action: 'post' },
      { label: 'Back to Home', action: 'post' },
    ],
    postUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame`,
  })

  return new NextResponse(
    `<!DOCTYPE html>
    <html>
      <head>
        <title>ConnectFlow - Contact Groups</title>
        <meta property="og:title" content="ConnectFlow - Groups" />
        <meta property="og:description" content="Organize contacts into groups" />
        ${frameMetadata}
      </head>
      <body>
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: system-ui;">
          <h1>Contact Groups</h1>
          <p>Total Groups: ${groupCount}</p>
        </div>
      </body>
    </html>`,
    {
      headers: {
        'Content-Type': 'text/html',
      },
    }
  )
}

async function handleConnectAction(fid: number) {
  try {
    // Get or create user
    let user = await userService.getByFarcasterProfileId(fid.toString())
    
    if (!user) {
      // Fetch profile from Farcaster
      const profile = await farcasterService.getProfile(fid)
      
      if (profile) {
        user = await userService.create({
          farcasterProfileId: fid.toString(),
          displayName: profile.displayName,
          username: profile.username,
          bio: profile.bio,
          avatar: profile.pfpUrl,
        })
      }
    }

    if (user) {
      await userService.updateLastActive(user.userId)
    }

    // Return success frame
    const frameMetadata = createFrameMetadata({
      image: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame/image?type=connected&user=${encodeURIComponent(user?.displayName || 'User')}`,
      buttons: [
        { label: 'Import Contacts', action: 'post' },
        { label: 'View Dashboard', action: 'link', target: `${process.env.NEXT_PUBLIC_BASE_URL}` },
      ],
      postUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame`,
    })

    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head>
          <title>ConnectFlow - Connected!</title>
          ${frameMetadata}
        </head>
        <body>
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: system-ui;">
            <h1>Welcome to ConnectFlow!</h1>
            <p>Account connected successfully</p>
          </div>
        </body>
      </html>`,
      {
        headers: {
          'Content-Type': 'text/html',
        },
      }
    )
  } catch (error) {
    console.error('Error handling connect action:', error)
    return getHomeFrame()
  }
}

async function handleViewContactsAction(fid: number) {
  try {
    const user = await userService.getByFarcasterProfileId(fid.toString())
    return getContactsFrame(user?.userId)
  } catch (error) {
    console.error('Error handling view contacts action:', error)
    return getHomeFrame()
  }
}

async function handlePrioritizeAction(fid: number) {
  try {
    const user = await userService.getByFarcasterProfileId(fid.toString())
    
    if (!user) {
      return getHomeFrame()
    }

    // This would trigger AI prioritization
    // For now, return a placeholder frame
    const frameMetadata = createFrameMetadata({
      image: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame/image?type=prioritizing`,
      buttons: [
        { label: 'View Results', action: 'post' },
        { label: 'Back to Home', action: 'post' },
      ],
      postUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/api/frame`,
    })

    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head>
          <title>ConnectFlow - AI Prioritization</title>
          ${frameMetadata}
        </head>
        <body>
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: system-ui;">
            <h1>AI Prioritization</h1>
            <p>Analyzing your contacts...</p>
          </div>
        </body>
      </html>`,
      {
        headers: {
          'Content-Type': 'text/html',
        },
      }
    )
  } catch (error) {
    console.error('Error handling prioritize action:', error)
    return getHomeFrame()
  }
}

async function handleGroupsAction(fid: number) {
  try {
    const user = await userService.getByFarcasterProfileId(fid.toString())
    return getGroupsFrame(user?.userId)
  } catch (error) {
    console.error('Error handling groups action:', error)
    return getHomeFrame()
  }
}
