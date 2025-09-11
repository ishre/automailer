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
  private model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' })
  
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

  async generateFollowUpDraft(contact: ContactData, stage: 1 | 2): Promise<GeneratedDraft> {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your-gemini-api-key-here') {
      throw new Error('GEMINI_API_KEY not configured.')
    }
    const prompt = this.createFollowUpPrompt(contact, stage)
    const result = await this.model.generateContent(prompt)
    const response = await result.response
    const text = response.text()
    const { subject, body } = this.parseAIResponse(text)
    return { subject, body }
  }

  private createFollowUpPrompt(contact: ContactData, stage: 1 | 2): string {
    const company = contact.company || 'your company'
    const role = contact.role || 'a relevant role'
    const tone = stage === 1
      ? 'a gentle, friendly reminder that acknowledges they might be busy'
      : 'a final, courteous check-in that leaves the door open for future conversation'
    const valueAdd = stage === 1
      ? 'briefly add one new piece of value (recent project result, technical achievement, or relevant experience)'
      : 'succinctly restate the potential fit in one sentence highlighting proven results without repeating the original message'

    return `You are helping Shreyash Dubey (final year MTech CS student, Smart India Hackathon winner, ex-DRDO intern) write a follow-up email. The original email showcased his full-stack development expertise and quantified achievements.

Generate a distinct follow-up for stage ${stage}.

CONTACT:
- Name: ${contact.name}
- Company: ${company}
- Role: ${role}

SHREYASH'S KEY ASSETS TO REFERENCE:
- Smart India Hackathon 2023 Winner, Innovation Hackathon 1st Runner Up
- Zoff Foods: 70% checkout optimization, 35% session duration increase
- DRDO: Built cybersecurity systems, 23% efficiency improvement
- TheCyberDelta: 10M+ user engagement, team leadership experience
- Technical: Python, TypeScript, Next.js, React, Node.js, AI/ML, Cybersecurity
- Competitive Programming: LeetCode 1600+ rating

REQUIREMENTS:
1) Keep body under 90 words; be concise and impactful.
2) Use ${tone}.
3) ${valueAdd} - choose metrics/achievements most relevant to the role.
4) Avoid sounding salesy; do not repeat the original email text.
5) Reference genuine interest in their specific company/role.
6) Include a clear, low-friction CTA that shows confidence.
7) Maintain professional tone with subtle confidence from proven track record.
8) For stage 2: Gracefully position for potential future opportunities.

CRITICAL INSTRUCTIONS:
- NO placeholders like [mention X] or [company focus] - write complete, ready-to-send content
- NO academic details like CGPA, university name, or degree specifics
- Write specific but general statements about the company that apply to most tech companies
- Focus on technical impact and results rather than credentials
- Email must be 100% complete and ready to send
- Sound Ethusiastic

FORMAT EXACTLY:
SUBJECT: [subject]
BODY: [full body]
`
  }

  private createPrompt(contact: ContactData): string {
    const company = contact.company || 'your company'
    const role = contact.role || 'a technical role'
    
    return `You are an AI assistant helping Shreyash Dubey, a final year MTech Computer Science student, write professional job application emails.

Generate a personalized job application email with the following requirements:

CONTACT INFORMATION:
- Name: ${contact.name}
- Company: ${company}
- Role: ${role}

CANDIDATE PROFILE (Shreyash Dubey):
- Education: Final year MTech Computer Science student
- Key Achievements: Smart India Hackathon 2023 Winner, Innovation Hackathon 1st Runner Up
- Experience: Full Stack Developer at Zoff Foods (Shark Tank brand) - optimized checkout reducing steps by 70%, DRDO intern - improved system efficiency by 23%
- Technical Skills: Python, TypeScript, Next.js, React, Node.js, PHP, Docker, Kubernetes, AI/ML, Cybersecurity
- Leadership: Built and managed TheCyberDelta.com with 10M+ user engagement
- Competitive Programming: LeetCode 1600+ rating

REQUIREMENTS:
1. Keep the email under 120 words for better engagement
2. Mention the recipient by name and reference their company/role specifically
3. Highlight 2-3 most relevant technical skills based on the role
4. Include 1-2 quantified achievements most relevant to the company/role
5. Show genuine enthusiasm for the specific company and role WITHOUT using placeholder text like [mention specific area]
6. Include a confident call-to-action for job opportunities
7. Maintain a professional yet enthusiastic tone
8. DO NOT include CGPA, minors, or academic details beyond "final year MTech CS student"

CRITICAL INSTRUCTIONS:
- NO placeholders like [mention X] or [company focus area] - write complete, ready-to-send content
- Research and write about the company naturally without brackets or placeholder text
- Make specific but general statements about the company that would apply to most tech companies
- Focus on technical skills and proven results rather than academic achievements

FORMAT YOUR RESPONSE EXACTLY LIKE THIS:
SUBJECT: [Your subject line here]
BODY: [Your complete email body here - include the full email content]

IMPORTANT: 
- The email must be 100% complete and ready to send with ZERO placeholders
- NO brackets [ ], NO incomplete sentences, NO references to job postings or platforms
- Every word must be final - no [Platform], [mention], [company focus], etc.
- Include full email from greeting to professional closing
- Focus on impact and technical expertise over academic credentials`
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
