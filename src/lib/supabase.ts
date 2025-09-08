import { createClient } from '@supabase/supabase-js'
import type { User, Contact, ContactGroup, PaymentTransaction } from '@/types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database schema types for Supabase
export interface Database {
  public: {
    Tables: {
      users: {
        Row: User
        Insert: Omit<User, 'userId' | 'createdAt'>
        Update: Partial<Omit<User, 'userId'>>
      }
      contacts: {
        Row: Contact
        Insert: Omit<Contact, 'contactId' | 'createdAt' | 'updatedAt'>
        Update: Partial<Omit<Contact, 'contactId'>>
      }
      contact_groups: {
        Row: ContactGroup
        Insert: Omit<ContactGroup, 'groupId' | 'createdAt' | 'updatedAt'>
        Update: Partial<Omit<ContactGroup, 'groupId'>>
      }
      payment_transactions: {
        Row: PaymentTransaction
        Insert: Omit<PaymentTransaction, 'transactionId' | 'createdAt'>
        Update: Partial<Omit<PaymentTransaction, 'transactionId'>>
      }
    }
  }
}

// User operations
export const userService = {
  async create(userData: Database['public']['Tables']['users']['Insert']): Promise<User> {
    const { data, error } = await supabase
      .from('users')
      .insert({
        ...userData,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async getById(userId: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('userId', userId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async getByFarcasterProfileId(farcasterProfileId: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('farcasterProfileId', farcasterProfileId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async update(userId: string, updates: Database['public']['Tables']['users']['Update']): Promise<User> {
    const { data, error } = await supabase
      .from('users')
      .update({
        ...updates,
        lastActiveAt: new Date().toISOString(),
      })
      .eq('userId', userId)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async updateLastActive(userId: string): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({ lastActiveAt: new Date().toISOString() })
      .eq('userId', userId)

    if (error) throw error
  },
}

// Contact operations
export const contactService = {
  async create(contactData: Database['public']['Tables']['contacts']['Insert']): Promise<Contact> {
    const now = new Date().toISOString()
    const { data, error } = await supabase
      .from('contacts')
      .insert({
        ...contactData,
        createdAt: now,
        updatedAt: now,
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async getByUserId(userId: string): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('userId', userId)
      .order('priorityScore', { ascending: false })

    if (error) throw error
    return data || []
  },

  async getById(contactId: string): Promise<Contact | null> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('contactId', contactId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async update(contactId: string, updates: Database['public']['Tables']['contacts']['Update']): Promise<Contact> {
    const { data, error } = await supabase
      .from('contacts')
      .update({
        ...updates,
        updatedAt: new Date().toISOString(),
      })
      .eq('contactId', contactId)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(contactId: string): Promise<void> {
    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('contactId', contactId)

    if (error) throw error
  },

  async updatePriorityScores(contactUpdates: Array<{ contactId: string; priorityScore: number }>): Promise<void> {
    const { error } = await supabase
      .from('contacts')
      .upsert(
        contactUpdates.map(update => ({
          contactId: update.contactId,
          priorityScore: update.priorityScore,
          updatedAt: new Date().toISOString(),
        }))
      )

    if (error) throw error
  },

  async searchContacts(userId: string, searchTerm: string, limit: number = 50): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('userId', userId)
      .ilike('displayName', `%${searchTerm}%`)
      .order('priorityScore', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data || []
  },
}

// Contact Group operations
export const groupService = {
  async create(groupData: Database['public']['Tables']['contact_groups']['Insert']): Promise<ContactGroup> {
    const now = new Date().toISOString()
    const { data, error } = await supabase
      .from('contact_groups')
      .insert({
        ...groupData,
        createdAt: now,
        updatedAt: now,
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async getByUserId(userId: string): Promise<ContactGroup[]> {
    const { data, error } = await supabase
      .from('contact_groups')
      .select('*')
      .eq('userId', userId)
      .order('createdAt', { ascending: false })

    if (error) throw error
    return data || []
  },

  async getById(groupId: string): Promise<ContactGroup | null> {
    const { data, error } = await supabase
      .from('contact_groups')
      .select('*')
      .eq('groupId', groupId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async update(groupId: string, updates: Database['public']['Tables']['contact_groups']['Update']): Promise<ContactGroup> {
    const { data, error } = await supabase
      .from('contact_groups')
      .update({
        ...updates,
        updatedAt: new Date().toISOString(),
      })
      .eq('groupId', groupId)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(groupId: string): Promise<void> {
    const { error } = await supabase
      .from('contact_groups')
      .delete()
      .eq('groupId', groupId)

    if (error) throw error
  },

  async addContact(groupId: string, contactId: string): Promise<ContactGroup> {
    // First get the current group
    const group = await this.getById(groupId)
    if (!group) throw new Error('Group not found')

    // Add contact to the contactIds array if not already present
    const updatedContactIds = group.contactIds.includes(contactId)
      ? group.contactIds
      : [...group.contactIds, contactId]

    return this.update(groupId, { contactIds: updatedContactIds })
  },

  async removeContact(groupId: string, contactId: string): Promise<ContactGroup> {
    // First get the current group
    const group = await this.getById(groupId)
    if (!group) throw new Error('Group not found')

    // Remove contact from the contactIds array
    const updatedContactIds = group.contactIds.filter(id => id !== contactId)

    return this.update(groupId, { contactIds: updatedContactIds })
  },
}

// Payment Transaction operations
export const paymentService = {
  async create(transactionData: Database['public']['Tables']['payment_transactions']['Insert']): Promise<PaymentTransaction> {
    const { data, error } = await supabase
      .from('payment_transactions')
      .insert({
        ...transactionData,
        createdAt: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async getByUserId(userId: string): Promise<PaymentTransaction[]> {
    const { data, error } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('userId', userId)
      .order('createdAt', { ascending: false })

    if (error) throw error
    return data || []
  },

  async updateStatus(transactionId: string, status: PaymentTransaction['status']): Promise<PaymentTransaction> {
    const { data, error } = await supabase
      .from('payment_transactions')
      .update({ status })
      .eq('transactionId', transactionId)
      .select()
      .single()

    if (error) throw error
    return data
  },
}

// Real-time subscriptions
export const subscriptions = {
  subscribeToUserContacts(userId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`contacts:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'contacts',
          filter: `userId=eq.${userId}`,
        },
        callback
      )
      .subscribe()
  },

  subscribeToUserGroups(userId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`groups:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'contact_groups',
          filter: `userId=eq.${userId}`,
        },
        callback
      )
      .subscribe()
  },
}
