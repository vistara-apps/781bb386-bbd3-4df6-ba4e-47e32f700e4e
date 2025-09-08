import axios from 'axios'
import type { FarcasterProfile, FarcasterConnection, Contact } from '@/types'

const FARCASTER_HUB_URL = process.env.FARCASTER_HUB_URL || 'https://hub.farcaster.xyz'
const FARCASTER_API_KEY = process.env.FARCASTER_API_KEY

// Create axios instance with default config
const farcasterApi = axios.create({
  baseURL: FARCASTER_HUB_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    ...(FARCASTER_API_KEY && { 'Authorization': `Bearer ${FARCASTER_API_KEY}` })
  }
})

export const farcasterService = {
  /**
   * Get user profile by FID (Farcaster ID)
   */
  async getProfile(fid: number): Promise<FarcasterProfile | null> {
    try {
      const response = await farcasterApi.get(`/v1/userDataByFid?fid=${fid}`)
      
      if (!response.data || !response.data.messages) {
        return null
      }

      // Parse user data from messages
      const userData = this.parseUserDataMessages(response.data.messages)
      
      return {
        fid,
        username: userData.username || `user-${fid}`,
        displayName: userData.displayName || userData.username || `User ${fid}`,
        bio: userData.bio || '',
        pfpUrl: userData.pfpUrl || '',
        followerCount: 0, // Will be fetched separately if needed
        followingCount: 0, // Will be fetched separately if needed
      }
    } catch (error) {
      console.error('Error fetching Farcaster profile:', error)
      return null
    }
  },

  /**
   * Get user's following list
   */
  async getFollowing(fid: number, limit: number = 100): Promise<FarcasterConnection[]> {
    try {
      const response = await farcasterApi.get(`/v1/linksByFid?fid=${fid}&link_type=follow&pageSize=${limit}`)
      
      if (!response.data || !response.data.messages) {
        return []
      }

      const followingFids = response.data.messages
        .map((msg: any) => msg.data?.linkBody?.targetFid)
        .filter((fid: number) => fid)

      // Fetch profiles for each following
      const connections = await Promise.all(
        followingFids.map(async (targetFid: number) => {
          const profile = await this.getProfile(targetFid)
          if (!profile) return null

          return {
            fid: targetFid,
            username: profile.username,
            displayName: profile.displayName,
            pfpUrl: profile.pfpUrl,
            bio: profile.bio,
            isFollowing: true,
            isFollower: false, // Would need separate check
            mutualConnections: 0, // Would need separate calculation
          }
        })
      )

      return connections.filter(Boolean) as FarcasterConnection[]
    } catch (error) {
      console.error('Error fetching following list:', error)
      return []
    }
  },

  /**
   * Get user's followers list
   */
  async getFollowers(fid: number, limit: number = 100): Promise<FarcasterConnection[]> {
    try {
      const response = await farcasterApi.get(`/v1/linksByTargetFid?targetFid=${fid}&link_type=follow&pageSize=${limit}`)
      
      if (!response.data || !response.data.messages) {
        return []
      }

      const followerFids = response.data.messages
        .map((msg: any) => msg.data?.linkBody?.fid)
        .filter((fid: number) => fid)

      // Fetch profiles for each follower
      const connections = await Promise.all(
        followerFids.map(async (followerFid: number) => {
          const profile = await this.getProfile(followerFid)
          if (!profile) return null

          return {
            fid: followerFid,
            username: profile.username,
            displayName: profile.displayName,
            pfpUrl: profile.pfpUrl,
            bio: profile.bio,
            isFollowing: false, // Would need separate check
            isFollower: true,
            mutualConnections: 0, // Would need separate calculation
          }
        })
      )

      return connections.filter(Boolean) as FarcasterConnection[]
    } catch (error) {
      console.error('Error fetching followers list:', error)
      return []
    }
  },

  /**
   * Get user's network (both following and followers)
   */
  async getNetwork(fid: number): Promise<{
    following: FarcasterConnection[]
    followers: FarcasterConnection[]
    mutualConnections: FarcasterConnection[]
  }> {
    try {
      const [following, followers] = await Promise.all([
        this.getFollowing(fid),
        this.getFollowers(fid)
      ])

      // Find mutual connections
      const followingFids = new Set(following.map(f => f.fid))
      const mutualConnections = followers.filter(follower => 
        followingFids.has(follower.fid)
      ).map(connection => ({
        ...connection,
        isFollowing: true,
        isFollower: true
      }))

      return {
        following,
        followers,
        mutualConnections
      }
    } catch (error) {
      console.error('Error fetching network:', error)
      return {
        following: [],
        followers: [],
        mutualConnections: []
      }
    }
  },

  /**
   * Convert Farcaster connections to Contact format
   */
  convertConnectionsToContacts(
    connections: FarcasterConnection[], 
    userId: string
  ): Omit<Contact, 'contactId' | 'createdAt' | 'updatedAt'>[] {
    return connections.map(connection => ({
      userId,
      farcasterUserId: connection.fid.toString(),
      displayName: connection.displayName,
      priorityScore: this.calculateInitialPriorityScore(connection),
      tags: this.generateInitialTags(connection),
      avatar: connection.pfpUrl,
      bio: connection.bio,
      relationshipType: this.determineRelationshipType(connection),
    }))
  },

  /**
   * Calculate initial priority score based on connection data
   */
  calculateInitialPriorityScore(connection: FarcasterConnection): number {
    let score = 50 // Base score

    // Boost for mutual connections
    if (connection.isFollowing && connection.isFollower) {
      score += 20
    } else if (connection.isFollowing || connection.isFollower) {
      score += 10
    }

    // Boost for mutual connections count
    score += Math.min(connection.mutualConnections * 2, 20)

    // Boost for having a bio (indicates active user)
    if (connection.bio && connection.bio.length > 10) {
      score += 5
    }

    // Boost for having a profile picture
    if (connection.pfpUrl) {
      score += 5
    }

    return Math.min(score, 100)
  },

  /**
   * Generate initial tags based on connection data
   */
  generateInitialTags(connection: FarcasterConnection): string[] {
    const tags: string[] = []

    if (connection.isFollowing && connection.isFollower) {
      tags.push('mutual')
    } else if (connection.isFollowing) {
      tags.push('following')
    } else if (connection.isFollower) {
      tags.push('follower')
    }

    if (connection.mutualConnections > 5) {
      tags.push('well-connected')
    }

    // Add tags based on bio keywords (simple keyword matching)
    if (connection.bio) {
      const bio = connection.bio.toLowerCase()
      
      if (bio.includes('founder') || bio.includes('ceo') || bio.includes('entrepreneur')) {
        tags.push('founder')
      }
      if (bio.includes('developer') || bio.includes('engineer') || bio.includes('tech')) {
        tags.push('tech')
      }
      if (bio.includes('designer') || bio.includes('creative')) {
        tags.push('creative')
      }
      if (bio.includes('investor') || bio.includes('vc')) {
        tags.push('investor')
      }
      if (bio.includes('writer') || bio.includes('content')) {
        tags.push('content-creator')
      }
    }

    return tags
  },

  /**
   * Determine relationship type based on connection data
   */
  determineRelationshipType(connection: FarcasterConnection): Contact['relationshipType'] {
    if (connection.isFollowing && connection.isFollower && connection.mutualConnections > 10) {
      return 'close_friend'
    } else if (connection.mutualConnections > 5) {
      return 'colleague'
    } else if (connection.isFollowing || connection.isFollower) {
      return 'acquaintance'
    }
    return 'other'
  },

  /**
   * Parse user data messages from Farcaster Hub response
   */
  parseUserDataMessages(messages: any[]): {
    username?: string
    displayName?: string
    bio?: string
    pfpUrl?: string
  } {
    const userData: any = {}

    messages.forEach(message => {
      if (message.data?.userDataBody) {
        const { type, value } = message.data.userDataBody
        
        switch (type) {
          case 'USER_DATA_TYPE_USERNAME':
            userData.username = value
            break
          case 'USER_DATA_TYPE_DISPLAY':
            userData.displayName = value
            break
          case 'USER_DATA_TYPE_BIO':
            userData.bio = value
            break
          case 'USER_DATA_TYPE_PFP':
            userData.pfpUrl = value
            break
        }
      }
    })

    return userData
  },

  /**
   * Send a direct cast (message) to a user
   */
  async sendDirectCast(fromFid: number, toFid: number, message: string): Promise<boolean> {
    try {
      // This would require proper Farcaster message signing
      // For now, return a placeholder implementation
      console.log(`Sending message from ${fromFid} to ${toFid}: ${message}`)
      
      // In a real implementation, you would:
      // 1. Create a proper Farcaster message
      // 2. Sign it with the user's private key
      // 3. Submit it to the hub
      
      return true
    } catch (error) {
      console.error('Error sending direct cast:', error)
      return false
    }
  },

  /**
   * Validate Farcaster frame request
   */
  async validateFrameRequest(messageBytes: string): Promise<{
    valid: boolean
    fid?: number
    error?: string
  }> {
    try {
      // This would require proper message verification
      // For now, return a basic validation
      
      if (!messageBytes) {
        return { valid: false, error: 'No message bytes provided' }
      }

      // In a real implementation, you would:
      // 1. Decode the message bytes
      // 2. Verify the signature
      // 3. Extract the FID and other data
      
      return { valid: true, fid: 1 } // Placeholder
    } catch (error) {
      console.error('Error validating frame request:', error)
      return { valid: false, error: 'Invalid frame request' }
    }
  },

  /**
   * Get cast (post) by hash
   */
  async getCast(hash: string): Promise<any | null> {
    try {
      const response = await farcasterApi.get(`/v1/castById?fid=1&hash=${hash}`)
      return response.data
    } catch (error) {
      console.error('Error fetching cast:', error)
      return null
    }
  },

  /**
   * Get user's recent casts
   */
  async getUserCasts(fid: number, limit: number = 25): Promise<any[]> {
    try {
      const response = await farcasterApi.get(`/v1/castsByFid?fid=${fid}&pageSize=${limit}`)
      return response.data?.messages || []
    } catch (error) {
      console.error('Error fetching user casts:', error)
      return []
    }
  }
}
