/**
 * Hardcoded follow-up email templates
 * No AI generation - simple, reliable templates
 */

export interface FollowUpTemplate {
  subject: string
  body: string
}

/**
 * Generate follow-up 1 template
 */
export function getFollowUp1Template(originalSubject: string, contactName: string, company?: string): FollowUpTemplate {
  const followUpSubject = `Re: ${originalSubject}`
  
  const body = `Dear ${contactName},

I hope this email finds you well. I wanted to follow up on my previous email regarding opportunities at ${company || 'your company'}.

I understand you're likely very busy, but I wanted to reiterate my strong interest in contributing to your team. My experience in full-stack development and passion for innovation would be a valuable addition to ${company || 'your organization'}.

I've attached my resume again for your convenience and would welcome the opportunity to discuss how I can contribute to your team's success.

Thank you for your time and consideration.

Best regards,
Shreyash Dubey

---
This is a follow-up to my previous email. If you're not the right person to contact, please let me know who would be the appropriate person to reach out to.`

  return {
    subject: followUpSubject,
    body
  }
}

/**
 * Generate follow-up 2 template
 */
export function getFollowUp2Template(originalSubject: string, contactName: string, company?: string): FollowUpTemplate {
  const followUpSubject = `Final Follow-up: ${originalSubject}`
  
  const body = `Dear ${contactName},

I hope you're doing well. This is my final follow-up regarding the opportunities I mentioned in my previous emails about joining ${company || 'your company'}.

I understand that timing and fit are crucial in hiring decisions, and I respect that you may not have an immediate need or the right opportunity at this time.

I wanted to thank you for your time and consideration. If circumstances change in the future and you think there might be a good fit, I would be delighted to hear from you.

I'll also keep ${company || 'your company'} in mind for future opportunities and will continue to follow your company's growth and achievements.

Thank you again for your time.

Best regards,
Shreyash Dubey

---
This is my final follow-up. I won't contact you again unless you reach out to me.`

  return {
    subject: followUpSubject,
    body
  }
}

/**
 * Generate bulk follow-up template
 */
export function getBulkFollowUpTemplate(originalSubject: string, contactName: string, company?: string, stage: 1 | 2 = 1): FollowUpTemplate {
  if (stage === 1) {
    return getFollowUp1Template(originalSubject, contactName, company)
  } else {
    return getFollowUp2Template(originalSubject, contactName, company)
  }
}
