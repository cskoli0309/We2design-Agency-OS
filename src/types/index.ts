export type UserRole = 'Admin' | 'Manager' | 'Team'
export type Department = 'Design' | 'PM' | 'Content' | 'Social' | 'Founder' | 'Other'
export type ClientStatus = 'Active' | 'Inactive'
export type AcquisitionSource = 'Referral' | 'Instagram' | 'Website' | 'Ads' | 'Other'
export type WorkType = 'Website' | 'Logo' | 'Social Posts' | 'Carousels' | 'Branding' | 'Other'
export type DeliveryModel = 'Internal' | 'Outsourced' | 'Hybrid'
export type ProjectStatus = 'Lead' | 'In Discussion' | 'Active' | 'On Hold' | 'Completed' | 'Cancelled'
export type Priority = 'Low' | 'Medium' | 'High'
export type PaymentModel = 'Upfront' | '50-50' | 'Milestones' | 'Monthly Retainer' | 'Custom'
export type PaymentStatus = 'Unpaid' | 'Partial' | 'Paid'
export type TaskStatus = 'To Do' | 'Doing' | 'Blocked' | 'Done'
export type TaskType = 'Design' | 'Content' | 'Review' | 'Dev' | 'Client Approval' | 'Other'
export type VendorRole = 'Website Developer' | 'Agency' | 'Freelancer'
export type RateType = 'Fixed' | 'Hourly'

// ─── Extend NextAuth ───
declare module 'next-auth' {
  interface User {
    role: string
    id: string
    department: string
  }
  interface Session {
    user: {
      id: string
      name: string
      email: string
      role: string
      department: string
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: string
    id: string
    department: string
  }
}
