import { useState, useEffect, useCallback } from 'react'
import { groupService, subscriptions } from '@/lib/supabase'
import type { ContactGroup, UseGroupsReturn } from '@/types'

export function useGroups(userId: string | null): UseGroupsReturn {
  const [groups, setGroups] = useState<ContactGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGroups = useCallback(async () => {
    if (!userId) {
      setGroups([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const fetchedGroups = await groupService.getByUserId(userId)
      setGroups(fetchedGroups)
    } catch (err) {
      console.error('Error fetching groups:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch groups')
    } finally {
      setLoading(false)
    }
  }, [userId])

  const createGroup = useCallback(async (
    groupData: Omit<ContactGroup, 'groupId' | 'createdAt' | 'updatedAt'>
  ): Promise<ContactGroup> => {
    try {
      const newGroup = await groupService.create(groupData)
      setGroups(prev => [newGroup, ...prev])
      return newGroup
    } catch (err) {
      console.error('Error creating group:', err)
      throw err
    }
  }, [])

  const updateGroup = useCallback(async (
    groupId: string, 
    updates: Partial<ContactGroup>
  ): Promise<ContactGroup> => {
    try {
      const updatedGroup = await groupService.update(groupId, updates)
      setGroups(prev => 
        prev.map(group => 
          group.groupId === groupId ? updatedGroup : group
        )
      )
      return updatedGroup
    } catch (err) {
      console.error('Error updating group:', err)
      throw err
    }
  }, [])

  const deleteGroup = useCallback(async (groupId: string): Promise<void> => {
    try {
      await groupService.delete(groupId)
      setGroups(prev => prev.filter(group => group.groupId !== groupId))
    } catch (err) {
      console.error('Error deleting group:', err)
      throw err
    }
  }, [])

  const addContactToGroup = useCallback(async (
    groupId: string, 
    contactId: string
  ): Promise<void> => {
    try {
      const updatedGroup = await groupService.addContact(groupId, contactId)
      setGroups(prev => 
        prev.map(group => 
          group.groupId === groupId ? updatedGroup : group
        )
      )
    } catch (err) {
      console.error('Error adding contact to group:', err)
      throw err
    }
  }, [])

  const removeContactFromGroup = useCallback(async (
    groupId: string, 
    contactId: string
  ): Promise<void> => {
    try {
      const updatedGroup = await groupService.removeContact(groupId, contactId)
      setGroups(prev => 
        prev.map(group => 
          group.groupId === groupId ? updatedGroup : group
        )
      )
    } catch (err) {
      console.error('Error removing contact from group:', err)
      throw err
    }
  }, [])

  // Set up real-time subscription
  useEffect(() => {
    if (!userId) return

    const subscription = subscriptions.subscribeToUserGroups(userId, (payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload
      
      switch (eventType) {
        case 'INSERT':
          if (newRecord) {
            setGroups(prev => [newRecord, ...prev])
          }
          break
        case 'UPDATE':
          if (newRecord) {
            setGroups(prev => 
              prev.map(group => 
                group.groupId === newRecord.groupId ? newRecord : group
              )
            )
          }
          break
        case 'DELETE':
          if (oldRecord) {
            setGroups(prev => 
              prev.filter(group => group.groupId !== oldRecord.groupId)
            )
          }
          break
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [userId])

  // Initial fetch
  useEffect(() => {
    fetchGroups()
  }, [fetchGroups])

  return {
    groups,
    loading,
    error,
    refetch: fetchGroups,
    createGroup,
    updateGroup,
    deleteGroup,
    addContactToGroup,
    removeContactFromGroup,
  }
}

export function useGroupAnalytics(groups: ContactGroup[]) {
  return useState(() => {
    const totalGroups = groups.length
    const totalContactsInGroups = groups.reduce((sum, group) => sum + group.contactIds.length, 0)
    const averageGroupSize = totalGroups > 0 ? Math.round(totalContactsInGroups / totalGroups) : 0
    
    const largestGroup = groups.reduce((largest, group) => 
      group.contactIds.length > (largest?.contactIds.length || 0) ? group : largest
    , null as ContactGroup | null)

    const smallestGroup = groups.reduce((smallest, group) => 
      group.contactIds.length < (smallest?.contactIds.length || Infinity) ? group : smallest
    , null as ContactGroup | null)

    const emptyGroups = groups.filter(group => group.contactIds.length === 0).length
    const activeGroups = groups.filter(group => group.contactIds.length > 0).length

    return {
      totalGroups,
      totalContactsInGroups,
      averageGroupSize,
      largestGroup,
      smallestGroup,
      emptyGroups,
      activeGroups,
    }
  })[0]
}

export function useGroupContacts(
  groupId: string | null, 
  allContacts: any[]
) {
  return useState(() => {
    if (!groupId || !allContacts.length) return []
    
    const group = allContacts.find(g => g.groupId === groupId)
    if (!group) return []

    return allContacts.filter(contact => 
      group.contactIds.includes(contact.contactId)
    )
  })[0]
}
