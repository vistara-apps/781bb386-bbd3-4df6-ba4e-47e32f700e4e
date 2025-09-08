'use client'

import React, { useState, useEffect } from 'react'
import { usePrivy } from '@privy-io/react-auth'
import { motion } from 'framer-motion'
import { Network, Users, Sparkles, MessageCircle, Settings, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ContactList } from '@/components/contacts/ContactList'
import { useContacts } from '@/hooks/useContacts'
import { useGroups } from '@/hooks/useGroups'
import { userService } from '@/lib/supabase'
import { farcasterService } from '@/lib/farcaster'
import { aiService } from '@/lib/openai'
import type { Contact, User as AppUser } from '@/types'

export default function HomePage() {
  const { ready, authenticated, user, login, logout } = usePrivy()
  const [appUser, setAppUser] = useState<AppUser | null>(null)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [isPrioritizing, setIsPrioritizing] = useState(false)

  const { contacts, loading: contactsLoading, createContact, refetch: refetchContacts } = useContacts(appUser?.userId || null)
  const { groups, loading: groupsLoading } = useGroups(appUser?.userId || null)

  // Initialize or get user from database
  useEffect(() => {
    if (!authenticated || !user) return

    const initializeUser = async () => {
      try {
        // Try to get existing user by Farcaster profile ID
        let existingUser = null
        if (user.farcaster?.fid) {
          existingUser = await userService.getByFarcasterProfileId(user.farcaster.fid.toString())
        }

        if (existingUser) {
          setAppUser(existingUser)
          await userService.updateLastActive(existingUser.userId)
        } else {
          // Create new user
          const newUser = await userService.create({
            farcasterProfileId: user.farcaster?.fid?.toString() || user.id,
            walletAddress: user.wallet?.address,
            displayName: user.farcaster?.displayName || user.wallet?.address || 'Anonymous User',
            username: user.farcaster?.username,
            bio: user.farcaster?.bio,
            avatar: user.farcaster?.pfp,
          })
          setAppUser(newUser)
        }
      } catch (error) {
        console.error('Error initializing user:', error)
      }
    }

    initializeUser()
  }, [authenticated, user])

  const handleImportContacts = async () => {
    if (!appUser || !user?.farcaster?.fid) return

    setIsImporting(true)
    try {
      // Get user's Farcaster network
      const network = await farcasterService.getNetwork(user.farcaster.fid)
      
      // Convert connections to contacts
      const allConnections = [...network.following, ...network.followers, ...network.mutualConnections]
      const uniqueConnections = allConnections.filter((connection, index, self) => 
        index === self.findIndex(c => c.fid === connection.fid)
      )

      const contactsData = farcasterService.convertConnectionsToContacts(uniqueConnections, appUser.userId)

      // Create contacts in database
      for (const contactData of contactsData) {
        try {
          await createContact(contactData)
        } catch (error) {
          console.error('Error creating contact:', error)
        }
      }

      await refetchContacts()
    } catch (error) {
      console.error('Error importing contacts:', error)
    } finally {
      setIsImporting(false)
    }
  }

  const handlePrioritizeContacts = async (contactIds: string[]) => {
    if (!appUser) return

    setIsPrioritizing(true)
    try {
      const contactsToAnalyze = contacts.filter(c => contactIds.includes(c.contactId))
      
      const analysisResult = await aiService.analyzeContactPriority(
        {
          userId: appUser.userId,
          contactIds,
          analysisType: 'communication_patterns',
        },
        contactsToAnalyze
      )

      // Update priority scores based on AI analysis
      // This would typically be done through the contact service
      console.log('AI Analysis Result:', analysisResult)
      
      await refetchContacts()
    } catch (error) {
      console.error('Error prioritizing contacts:', error)
    } finally {
      setIsPrioritizing(false)
    }
  }

  const handleContactMessage = (contact: Contact) => {
    // This would open a messaging interface
    console.log('Message contact:', contact)
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cf-primary"></div>
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-cf-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Network className="w-8 h-8 text-cf-primary" />
            </div>
            <CardTitle className="text-2xl">Welcome to ConnectFlow</CardTitle>
            <p className="text-cf-text-secondary">
              Smartly organize and engage your network with AI-powered contact prioritization.
            </p>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={login} 
              className="w-full"
              size="lg"
            >
              Connect with Farcaster
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cf-bg">
      {/* Header */}
      <header className="border-b border-cf-text-secondary/10 bg-cf-surface/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-cf-primary rounded-lg flex items-center justify-center">
                <Network className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-cf-text-primary">ConnectFlow</h1>
                <p className="text-sm text-cf-text-secondary">
                  Welcome back, {appUser?.displayName || 'User'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm">
                <Settings className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={logout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contacts Section */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-cf-text-primary">Your Network</h2>
                <div className="flex items-center gap-2">
                  {contacts.length === 0 && (
                    <Button
                      onClick={handleImportContacts}
                      loading={isImporting}
                      variant="accent"
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Import Contacts
                    </Button>
                  )}
                </div>
              </div>

              <ContactList
                contacts={contacts}
                loading={contactsLoading}
                onContactSelect={setSelectedContact}
                onContactMessage={handleContactMessage}
                onPrioritizeContacts={handlePrioritizeContacts}
                selectedContactId={selectedContact?.contactId}
              />
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Network Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-cf-text-secondary">Total Contacts</span>
                  <span className="font-semibold text-cf-text-primary">{contacts.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-cf-text-secondary">Groups</span>
                  <span className="font-semibold text-cf-text-primary">{groups.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-cf-text-secondary">High Priority</span>
                  <span className="font-semibold text-cf-accent">
                    {contacts.filter(c => c.priorityScore >= 80).length}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Selected Contact Details */}
            {selectedContact && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Contact Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                      {selectedContact.avatar ? (
                        <img
                          src={selectedContact.avatar}
                          alt={selectedContact.displayName}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-cf-primary/10 flex items-center justify-center">
                          <Users className="w-6 h-6 text-cf-primary" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-semibold text-cf-text-primary">
                          {selectedContact.displayName}
                        </h3>
                        <p className="text-sm text-cf-text-secondary">
                          Priority Score: {selectedContact.priorityScore}
                        </p>
                      </div>
                    </div>

                    {selectedContact.bio && (
                      <p className="text-sm text-cf-text-secondary">
                        {selectedContact.bio}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1">
                      {selectedContact.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs px-2 py-1 bg-cf-text-secondary/10 text-cf-text-secondary rounded-cf-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <Button
                      onClick={() => handleContactMessage(selectedContact)}
                      className="w-full"
                    >
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Send Message
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
