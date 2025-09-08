import OpenAI from 'openai'
import type { Contact, ContactAnalysis, PrioritizationRequest } from '@/types'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface AIAnalysisResult {
  analyses: ContactAnalysis[]
  summary: string
  totalProcessed: number
}

export const aiService = {
  /**
   * Analyze contacts and provide priority scores using AI
   */
  async analyzeContactPriority(request: PrioritizationRequest, contacts: Contact[]): Promise<AIAnalysisResult> {
    try {
      const contactsToAnalyze = contacts.filter(c => request.contactIds.includes(c.contactId))
      
      if (contactsToAnalyze.length === 0) {
        throw new Error('No contacts found for analysis')
      }

      const prompt = this.buildAnalysisPrompt(request, contactsToAnalyze)
      
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert in social network analysis and relationship management. 
            Your task is to analyze contacts and provide priority scores based on various factors.
            Always respond with valid JSON format.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000,
      })

      const response = completion.choices[0]?.message?.content
      if (!response) {
        throw new Error('No response from AI service')
      }

      const result = JSON.parse(response) as AIAnalysisResult
      
      // Validate and normalize the response
      return this.validateAndNormalizeResult(result, contactsToAnalyze)
      
    } catch (error) {
      console.error('AI analysis error:', error)
      throw new Error(`AI analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  },

  /**
   * Generate suggested group names based on contacts
   */
  async suggestGroupNames(contacts: Contact[], context?: string): Promise<string[]> {
    try {
      const contactSummary = contacts.map(c => ({
        name: c.displayName,
        tags: c.tags,
        relationshipType: c.relationshipType,
        bio: c.bio?.substring(0, 100) // Limit bio length
      }))

      const prompt = `
        Based on the following contacts, suggest 5 creative and relevant group names:
        
        Contacts: ${JSON.stringify(contactSummary, null, 2)}
        ${context ? `Additional context: ${context}` : ''}
        
        Consider:
        - Common themes in their tags and relationship types
        - Professional vs personal relationships
        - Shared interests or backgrounds
        - Creative but practical names
        
        Respond with a JSON array of 5 group name suggestions.
        Example: ["Creative Collaborators", "Tech Network", "Close Circle", "Project Team", "Industry Connections"]
      `

      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that suggests creative group names for contact organization.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 200,
      })

      const response = completion.choices[0]?.message?.content
      if (!response) {
        throw new Error('No response from AI service')
      }

      const suggestions = JSON.parse(response) as string[]
      return suggestions.slice(0, 5) // Ensure max 5 suggestions
      
    } catch (error) {
      console.error('Group name suggestion error:', error)
      // Return fallback suggestions
      return ['New Group', 'Important Contacts', 'Work Network', 'Close Friends', 'Collaborators']
    }
  },

  /**
   * Analyze relationship insights for a specific contact
   */
  async analyzeRelationshipInsights(contact: Contact, userContext?: string): Promise<{
    insights: string
    suggestedActions: string[]
    relationshipStrength: number
  }> {
    try {
      const prompt = `
        Analyze this contact and provide relationship insights:
        
        Contact: ${JSON.stringify({
          name: contact.displayName,
          tags: contact.tags,
          relationshipType: contact.relationshipType,
          priorityScore: contact.priorityScore,
          lastInteraction: contact.lastInteraction,
          bio: contact.bio?.substring(0, 200)
        }, null, 2)}
        
        ${userContext ? `User context: ${userContext}` : ''}
        
        Provide:
        1. Key insights about this relationship
        2. 3-5 suggested actions to strengthen the connection
        3. Relationship strength score (0-100)
        
        Respond in JSON format:
        {
          "insights": "string",
          "suggestedActions": ["action1", "action2", ...],
          "relationshipStrength": number
        }
      `

      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are an expert relationship analyst providing actionable insights for professional and personal networking.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.4,
        max_tokens: 500,
      })

      const response = completion.choices[0]?.message?.content
      if (!response) {
        throw new Error('No response from AI service')
      }

      return JSON.parse(response)
      
    } catch (error) {
      console.error('Relationship insights error:', error)
      // Return fallback insights
      return {
        insights: 'This contact appears to be an important connection based on their priority score and tags.',
        suggestedActions: [
          'Send a friendly message to reconnect',
          'Share relevant content they might find interesting',
          'Schedule a catch-up call or meeting'
        ],
        relationshipStrength: contact.priorityScore
      }
    }
  },

  /**
   * Build the analysis prompt based on request type
   */
  buildAnalysisPrompt(request: PrioritizationRequest, contacts: Contact[]): string {
    const basePrompt = `
      Analyze the following contacts and provide priority scores (0-100) based on ${request.analysisType}:
      
      Contacts: ${JSON.stringify(contacts.map(c => ({
        contactId: c.contactId,
        name: c.displayName,
        currentPriorityScore: c.priorityScore,
        tags: c.tags,
        relationshipType: c.relationshipType,
        lastInteraction: c.lastInteraction,
        bio: c.bio?.substring(0, 150) // Limit bio length for token efficiency
      })), null, 2)}
    `

    let specificInstructions = ''
    
    switch (request.analysisType) {
      case 'communication_patterns':
        specificInstructions = `
          Focus on:
          - Frequency and recency of interactions
          - Quality of past communications
          - Response patterns and engagement levels
        `
        break
      case 'engagement_frequency':
        specificInstructions = `
          Focus on:
          - How often they interact with content
          - Mutual engagement levels
          - Active vs passive relationship indicators
        `
        break
      case 'mutual_connections':
        specificInstructions = `
          Focus on:
          - Shared network connections
          - Professional overlap
          - Community involvement
        `
        break
      case 'custom':
        specificInstructions = `
          Focus on: ${request.customCriteria || 'general relationship strength and networking value'}
        `
        break
    }

    return `${basePrompt}
    
    ${specificInstructions}
    
    For each contact, provide:
    - Updated priority score (0-100)
    - Brief reasoning for the score
    - 2-3 suggested tags
    - Relationship insights
    - 2-3 recommended actions
    
    Respond in this JSON format:
    {
      "analyses": [
        {
          "contactId": "string",
          "priorityScore": number,
          "reasoning": "string",
          "suggestedTags": ["tag1", "tag2"],
          "relationshipInsights": "string",
          "recommendedActions": ["action1", "action2"]
        }
      ],
      "summary": "Overall analysis summary",
      "totalProcessed": number
    }`
  },

  /**
   * Validate and normalize AI response
   */
  validateAndNormalizeResult(result: any, contacts: Contact[]): AIAnalysisResult {
    if (!result || typeof result !== 'object') {
      throw new Error('Invalid AI response format')
    }

    const analyses: ContactAnalysis[] = []
    
    if (Array.isArray(result.analyses)) {
      for (const analysis of result.analyses) {
        if (analysis.contactId && typeof analysis.priorityScore === 'number') {
          analyses.push({
            contactId: analysis.contactId,
            priorityScore: Math.max(0, Math.min(100, analysis.priorityScore)), // Clamp to 0-100
            reasoning: analysis.reasoning || 'AI analysis completed',
            suggestedTags: Array.isArray(analysis.suggestedTags) ? analysis.suggestedTags : [],
            relationshipInsights: analysis.relationshipInsights || 'No specific insights available',
            recommendedActions: Array.isArray(analysis.recommendedActions) ? analysis.recommendedActions : []
          })
        }
      }
    }

    return {
      analyses,
      summary: result.summary || 'Contact analysis completed successfully',
      totalProcessed: analyses.length
    }
  }
}
