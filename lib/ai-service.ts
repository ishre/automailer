import { GoogleGenerativeAI } from '@google/generative-ai'

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

export interface ContactData {
  id: string
  name: string
  email: string
  company?: string
  role?: string
}

export interface GeneratedDraft {
  subject: string
  body: string
}

export class AIService {
  private model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
  
  constructor() {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your-gemini-api-key-here') {
      console.warn('⚠️ GEMINI_API_KEY not properly configured')
    }
  }

  async generateEmailDraft(contact: ContactData): Promise<GeneratedDraft> {
    try {
      console.log('🤖 Generating draft for:', contact.name)
      
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your-gemini-api-key-here') {
        console.error('❌ GEMINI_API_KEY not configured')
        throw new Error('GEMINI_API_KEY not configured. Please set your API key in .env.local file. Get your key from https://aistudio.google.com/')
      }
      
      const prompt = this.createPrompt(contact)
      console.log('📝 Prompt created, calling Gemini API...')
      
      const result = await this.model.generateContent(prompt)
      const response = await result.response
      const text = response.text()

      console.log('✅ AI response received:', text.substring(0, 200) + '...')

      // Parse the AI response to extract subject and body
      const { subject, body } = this.parseAIResponse(text)
      
      console.log('📋 Parsed draft:', { subject, bodyLength: body.length })
      
      return { subject, body }
    } catch (error) {
      console.error('❌ Error generating email draft:', error)
      throw new Error(`Failed to generate email draft: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private createPrompt(contact: ContactData): string {
    const company = contact.company || 'your company'
    const role = contact.role || 'a technical role'
    
    return `You are an AI assistant helping a final year MTech CSE student write professional job application emails. 

Generate a personalized job application email with the following requirements:

CONTACT INFORMATION:
- Name: ${contact.name}
- Company: ${company}
- Role: ${role}

REQUIREMENTS:
1. Keep the email under 120 words for better engagement
2. Mention the recipient by name and reference their company/role
3. Highlight relevant technical skills: React, Node.js, Python, Next.js, TypeScript
4. Show enthusiasm for the specific company and role
5. Include a clear call-to-action for job opportunities
6. Maintain a professional yet enthusiastic tone
7. Mention being a final year MTech CSE student

FORMAT YOUR RESPONSE EXACTLY LIKE THIS:
SUBJECT: [Your subject line here]
BODY: [Your complete email body here - include the full email content]

IMPORTANT: 
- The BODY section must contain the COMPLETE email content
- Do not truncate or cut off the email body
- Include the full email from greeting to closing
- Make sure the email is complete and professional

Make the email feel personal and genuine, not generic. Show that you've researched their company and are genuinely interested in their specific role.`
  }

  private parseAIResponse(text: string): { subject: string; body: string } {
    console.log('🔍 Parsing AI response:')
    console.log('Raw text:', JSON.stringify(text))
    console.log('Text length:', text.length)
    
    // Check if this looks like a truncated response
    if (text.includes('Dear [Hiring Manager Name],') && text.length < 100) {
      console.log('⚠️ Detected truncated response - likely API key issue')
      throw new Error('AI response appears truncated. Please check your GEMINI_API_KEY configuration.')
    }
    
    // Extract subject and body from AI response
    const subjectMatch = text.match(/SUBJECT:\s*(.+?)(?:\n|$)/i)
    const bodyMatch = text.match(/BODY:\s*([\s\S]+)/i)
    
    console.log('Subject match:', subjectMatch)
    console.log('Body match:', bodyMatch ? `Found body (${bodyMatch[1].length} chars)` : 'No body match')
    
    const subject = subjectMatch?.[1]?.trim() || 'Job Application - Final Year MTech CSE Student'
    let body = bodyMatch?.[1]?.trim() || ''
    
    // If no BODY: marker found, try to extract everything after SUBJECT:
    if (!bodyMatch && subjectMatch) {
      console.log('No BODY marker found, trying alternative extraction...')
      const afterSubject = text.split(/SUBJECT:\s*.+?\n/i)[1]
      if (afterSubject) {
        body = afterSubject.trim()
        console.log('Extracted from after subject:', body.substring(0, 100) + '...')
      }
    }
    
    // If still no body, try to find everything after the first line break after SUBJECT:
    if (!body || body.length < 50) {
      console.log('Trying to extract body after subject line...')
      const lines = text.split('\n')
      const subjectLineIndex = lines.findIndex(line => line.toLowerCase().includes('subject:'))
      if (subjectLineIndex !== -1 && subjectLineIndex + 1 < lines.length) {
        const bodyLines = lines.slice(subjectLineIndex + 1)
        body = bodyLines.join('\n').trim()
        console.log('Extracted body from lines:', body.substring(0, 100) + '...')
      }
    }
    
    // Check if body is too short (likely truncated)
    if (!body || body.length < 50) {
      console.log('⚠️ Body too short, likely truncated response')
      throw new Error('AI response appears incomplete. Please check your GEMINI_API_KEY configuration.')
    }
    
    console.log('📋 Final parsed result:')
    console.log('  Subject:', subject)
    console.log('  Body length:', body.length)
    console.log('  Body preview:', body.substring(0, 300) + '...')
    
    return { subject, body }
  }

  async generateBulkDrafts(contacts: ContactData[]): Promise<{ [contactId: string]: GeneratedDraft | Error }> {
    const results: { [contactId: string]: GeneratedDraft | Error } = {}
    
    // Process contacts in batches to avoid rate limiting
    const batchSize = 3
    for (let i = 0; i < contacts.length; i += batchSize) {
      const batch = contacts.slice(i, i + batchSize)
      
      const batchPromises = batch.map(async (contact) => {
        try {
          const draft = await this.generateEmailDraft(contact)
          return { contactId: contact.id, result: draft }
        } catch (error) {
          return { contactId: contact.id, result: error as Error }
        }
      })
      
      const batchResults = await Promise.all(batchPromises)
      
      batchResults.forEach(({ contactId, result }) => {
        results[contactId] = result
      })
      
      // Add a small delay between batches to be respectful to the API
      if (i + batchSize < contacts.length) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    
    return results
  }
}

export const aiService = new AIService()
