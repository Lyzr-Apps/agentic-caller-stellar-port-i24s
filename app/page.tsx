'use client'

import React, { useState, useEffect, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FiPhone, FiPhoneOff, FiMic, FiMicOff, FiPause,
  FiUpload, FiDownload, FiFile,
  FiUsers, FiFileText,
  FiBarChart2, FiTrendingUp, FiTrendingDown,
  FiAlertTriangle, FiAlertCircle, FiCheckCircle,
  FiSearch, FiChevronRight,
  FiMail, FiMessageSquare, FiClock, FiCalendar,
  FiHome, FiList,
  FiCopy, FiTrash2, FiEye,
  FiArrowUp, FiArrowDown,
  FiX, FiMenu,
  FiActivity, FiZap
} from 'react-icons/fi'

// ==================== CONSTANTS ====================
const MANAGER_AGENT_ID = '699f4bbe491a682589955b32'
const FOLLOWUP_AGENT_ID = '699f4bcfadf5e5d124afc0f6'

const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '220 25% 7%',
  '--foreground': '220 15% 85%',
  '--card': '220 22% 10%',
  '--card-foreground': '220 15% 85%',
  '--popover': '220 20% 13%',
  '--popover-foreground': '220 15% 85%',
  '--primary': '220 80% 55%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 18% 16%',
  '--secondary-foreground': '220 15% 80%',
  '--accent': '160 70% 45%',
  '--accent-foreground': '0 0% 100%',
  '--destructive': '0 75% 55%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '220 15% 20%',
  '--muted-foreground': '220 12% 55%',
  '--border': '220 18% 18%',
  '--input': '220 15% 24%',
  '--ring': '220 80% 55%',
  '--chart-1': '220 80% 60%',
  '--chart-2': '160 70% 50%',
  '--chart-3': '280 60% 60%',
  '--chart-4': '35 85% 55%',
  '--chart-5': '0 75% 55%',
  '--sidebar-background': '220 24% 8%',
  '--sidebar-foreground': '220 15% 85%',
  '--sidebar-border': '220 18% 15%',
  '--sidebar-primary': '220 80% 55%',
  '--sidebar-primary-foreground': '0 0% 100%',
  '--sidebar-accent': '220 15% 15%',
  '--sidebar-accent-foreground': '220 15% 85%',
  '--radius': '0.125rem',
} as any

// ==================== TYPES ====================
interface Lead {
  id: string; name: string; phone: string; email: string; city: string
  tags: string[]; priority: 'Low' | 'Medium' | 'High'; assignedAgent: string
  sheetId: string; lastCallOutcome?: string; status: 'New' | 'Contacted' | 'Follow-up' | 'Closed'
}

interface Sheet {
  id: string; name: string; uploadDate: string; totalLeads: number
  assignedCount: number; unassignedCount: number; status: 'Processing' | 'Active' | 'Archived'
}

interface CallRecord {
  id: string; leadId: string; customerName: string; customerPhone: string
  agentName: string; dateTime: string; duration: number; transcript: string
  outcome: string; sentiment?: string; complianceScore?: number; flagged: boolean
  urgencyLevel?: string; intelligenceCard?: any; followUp?: any
}

interface AgentProfile {
  id: string; name: string; role: 'admin' | 'agent'; avatar: string
  assignedLeads: number; totalCalls: number; avgSentiment: number; avgCompliance: number
}

type ViewType = 'dashboard' | 'sheets' | 'leads' | 'history' | 'analytics' | 'alerts' | 'callDetail'

// ==================== SAMPLE DATA ====================
const SAMPLE_AGENTS: AgentProfile[] = [
  { id: 'a1', name: 'Sarah Johnson', role: 'admin', avatar: 'SJ', assignedLeads: 8, totalCalls: 47, avgSentiment: 78, avgCompliance: 92 },
  { id: 'a2', name: 'Mike Chen', role: 'agent', avatar: 'MC', assignedLeads: 6, totalCalls: 35, avgSentiment: 82, avgCompliance: 88 },
  { id: 'a3', name: 'Lisa Park', role: 'agent', avatar: 'LP', assignedLeads: 5, totalCalls: 29, avgSentiment: 85, avgCompliance: 95 },
]

const SAMPLE_SHEETS: Sheet[] = [
  { id: 's1', name: 'Q1_Leads_2025.csv', uploadDate: '2025-01-15', totalLeads: 12, assignedCount: 10, unassignedCount: 2, status: 'Active' },
  { id: 's2', name: 'Enterprise_Prospects.xlsx', uploadDate: '2025-02-01', totalLeads: 8, assignedCount: 5, unassignedCount: 3, status: 'Active' },
]

const SAMPLE_LEADS: Lead[] = [
  { id: 'l1', name: 'James Wilson', phone: '(555) 234-5678', email: 'jwilson@acme.com', city: 'New York', tags: ['Enterprise', 'Hot'], priority: 'High', assignedAgent: 'a1', sheetId: 's1', lastCallOutcome: 'Interested', status: 'Follow-up' },
  { id: 'l2', name: 'Maria Garcia', phone: '(555) 345-6789', email: 'mgarcia@techcorp.io', city: 'San Francisco', tags: ['SMB'], priority: 'Medium', assignedAgent: 'a2', sheetId: 's1', lastCallOutcome: 'Call Later', status: 'Contacted' },
  { id: 'l3', name: 'Robert Kim', phone: '(555) 456-7890', email: 'rkim@globalinc.com', city: 'Chicago', tags: ['Enterprise', 'Decision Maker'], priority: 'High', assignedAgent: 'a1', sheetId: 's1', lastCallOutcome: 'Picked', status: 'Follow-up' },
  { id: 'l4', name: 'Emily Davis', phone: '(555) 567-8901', email: 'edavis@startupx.co', city: 'Austin', tags: ['Startup'], priority: 'Low', assignedAgent: 'a3', sheetId: 's1', lastCallOutcome: 'No Answer', status: 'New' },
  { id: 'l5', name: 'David Brown', phone: '(555) 678-9012', email: 'dbrown@megacorp.net', city: 'Seattle', tags: ['Enterprise', 'Renewal'], priority: 'High', assignedAgent: 'a2', sheetId: 's1', lastCallOutcome: 'Interested', status: 'Follow-up' },
  { id: 'l6', name: 'Sarah Lee', phone: '(555) 789-0123', email: 'slee@innovate.io', city: 'Boston', tags: ['Mid-Market'], priority: 'Medium', assignedAgent: 'a3', sheetId: 's1', lastCallOutcome: 'Not Interested', status: 'Closed' },
  { id: 'l7', name: 'Tom Anderson', phone: '(555) 890-1234', email: 'tanderson@bigdata.com', city: 'Denver', tags: ['Enterprise'], priority: 'High', assignedAgent: 'a1', sheetId: 's2', lastCallOutcome: 'Picked', status: 'Contacted' },
  { id: 'l8', name: 'Jessica Martinez', phone: '(555) 901-2345', email: 'jmart@cloudify.com', city: 'Miami', tags: ['SMB', 'Upsell'], priority: 'Medium', assignedAgent: 'a2', sheetId: 's2', lastCallOutcome: 'Interested', status: 'Follow-up' },
  { id: 'l9', name: 'Chris Taylor', phone: '(555) 012-3456', email: 'ctaylor@netcom.co', city: 'Portland', tags: ['Startup'], priority: 'Low', assignedAgent: '', sheetId: 's2', status: 'New' },
  { id: 'l10', name: 'Amanda White', phone: '(555) 123-4567', email: 'awhite@datasys.io', city: 'Atlanta', tags: ['Enterprise', 'Hot'], priority: 'High', assignedAgent: 'a3', sheetId: 's2', lastCallOutcome: 'Interested', status: 'Follow-up' },
  { id: 'l11', name: 'Nathan Brooks', phone: '(555) 234-5679', email: 'nbrooks@finserv.com', city: 'Charlotte', tags: ['Financial'], priority: 'Medium', assignedAgent: 'a1', sheetId: 's1', status: 'New' },
  { id: 'l12', name: 'Olivia Chen', phone: '(555) 345-6780', email: 'ochen@healthco.org', city: 'Houston', tags: ['Healthcare'], priority: 'Medium', assignedAgent: '', sheetId: 's1', status: 'New' },
  { id: 'l13', name: 'Ryan Foster', phone: '(555) 456-7891', email: 'rfoster@edtech.io', city: 'Nashville', tags: ['EdTech'], priority: 'Low', assignedAgent: 'a2', sheetId: 's2', status: 'New' },
  { id: 'l14', name: 'Diana Patel', phone: '(555) 567-8902', email: 'dpatel@retailx.com', city: 'Phoenix', tags: ['Retail', 'Enterprise'], priority: 'High', assignedAgent: '', sheetId: 's2', lastCallOutcome: 'Call Later', status: 'Contacted' },
  { id: 'l15', name: 'Kevin Moore', phone: '(555) 678-9013', email: 'kmoore@logisticpro.com', city: 'Dallas', tags: ['Logistics'], priority: 'Medium', assignedAgent: 'a3', sheetId: 's1', lastCallOutcome: 'Picked', status: 'Contacted' },
]

const buildTranscript = (agentName: string, customerName: string, idx: number) => {
  const templates = [
    `Agent: Hello, this is ${agentName} from TechSolutions. Am I speaking with ${customerName}?\nCustomer: Yes, this is ${customerName}. What's this about?\nAgent: I'm calling regarding our premium support package that we discussed previously. I wanted to follow up on your interest.\nCustomer: Oh right, I remember. I was interested but I had some concerns about the pricing.\nAgent: I completely understand. Let me walk you through our flexible payment options. We now offer monthly billing starting at $299 per month with no long-term commitment required.\nCustomer: That's actually more reasonable than I expected. What's included in that tier?\nAgent: You'll get 24/7 priority support, a dedicated account manager, custom API integrations, and up to 50 user seats. We also include quarterly business reviews.\nCustomer: That sounds comprehensive. My main concern is the onboarding process. We had a bad experience with another vendor.\nAgent: I hear you. We provide a dedicated onboarding specialist for the first 60 days, and our average onboarding time is just 2 weeks. We also have a satisfaction guarantee.\nCustomer: Okay, that actually addresses my biggest concern. Can you send me the proposal in writing?\nAgent: Absolutely! I'll send the detailed proposal to your email within the hour. Would you be available for a 15-minute follow-up call on Thursday?\nCustomer: Thursday afternoon works for me. Let's say 2 PM.\nAgent: Perfect, I'll schedule that. Thank you for your time, ${customerName}.\nCustomer: Thanks, ${agentName}. Talk soon.`,
    `Agent: Good afternoon, this is ${agentName} calling from TechSolutions. May I speak with ${customerName}?\nCustomer: Speaking. Look, I'm quite busy right now.\nAgent: I understand and I'll be brief. I'm reaching out about the service agreement that's coming up for renewal next month.\nCustomer: Right, about that. We've been having issues with the response times lately.\nAgent: I'm sorry to hear that, ${customerName}. Can you tell me more about the specific issues?\nCustomer: Three times last month we submitted critical tickets and didn't hear back for over 4 hours. That's unacceptable.\nAgent: You're absolutely right, and I apologize. I've checked your account and I can see those escalations. We've since added additional support engineers.\nCustomer: That's what you said last quarter too. I'm honestly considering switching providers.\nAgent: I understand your frustration. What if I personally guarantee a 1-hour response time for critical issues?\nCustomer: That would help, but I also want a credit for last month's issues.\nAgent: Let me get that approved for you. I'll process a 20% credit on last month's invoice.\nCustomer: Fine. Send the paperwork and I'll review it. But if we have another bad month, we're done.\nAgent: Understood completely. I'll have everything to you by end of day. Thank you, ${customerName}.`,
    `Agent: Hello, may I speak with ${customerName}? This is ${agentName} from TechSolutions.\nCustomer: This is ${customerName}, but I've told you people before, I'm not interested.\nAgent: I understand, ${customerName}. I apologize if you've been contacted before. I just wanted to let you know about a new product.\nCustomer: I said no. Stop calling me.\nAgent: I completely understand and I respect your decision. I'll remove your number from our call list right away.\nCustomer: Thank you. Goodbye.\nAgent: Thank you for your time, ${customerName}. Have a good day.`,
    `Agent: Hi there, this is ${agentName} from TechSolutions calling for ${customerName}. How are you today?\nCustomer: I'm doing well, ${agentName}. I've actually been expecting your call.\nAgent: Wonderful! I'm calling about the enterprise analytics platform demo you requested.\nCustomer: Absolutely. We've been evaluating several solutions and yours made our shortlist.\nAgent: I'd love to answer any questions. Fire away.\nCustomer: First, does your platform support real-time data streaming from Kafka sources?\nAgent: Yes, we have native Kafka integration with sub-second latency.\nCustomer: Excellent. What's your data retention policy and can we configure it per dataset?\nAgent: Default retention is 13 months, but enterprise plans allow configurable retention from 30 days to unlimited.\nCustomer: That's exactly what we need. Would you like me to arrange a technical deep-dive with our solutions architect?\nAgent: Yes, please. Can we schedule it for next week? I'd like to bring our CTO.\nCustomer: How does Tuesday at 10 AM work for your team?\nAgent: Tuesday at 10 AM is perfect. Send the invite to my email.\nAgent: Done. I'll also include a technical whitepaper. Thank you, ${customerName}.\nCustomer: Looking forward to it. Thanks, ${agentName}.`,
  ]
  return templates[idx % templates.length]
}

const SAMPLE_CALLS: CallRecord[] = [
  { id: 'c1', leadId: 'l1', customerName: 'James Wilson', customerPhone: '(555) 234-5678', agentName: 'Sarah Johnson', dateTime: '2025-02-24T10:30:00', duration: 342, transcript: buildTranscript('Sarah Johnson', 'James Wilson', 0), outcome: 'Interested', sentiment: 'Positive', complianceScore: 95, flagged: false, urgencyLevel: 'Low' },
  { id: 'c2', leadId: 'l2', customerName: 'Maria Garcia', customerPhone: '(555) 345-6789', agentName: 'Mike Chen', dateTime: '2025-02-24T11:15:00', duration: 180, transcript: buildTranscript('Mike Chen', 'Maria Garcia', 1), outcome: 'Call Later', sentiment: 'Negative', complianceScore: 78, flagged: true, urgencyLevel: 'High' },
  { id: 'c3', leadId: 'l3', customerName: 'Robert Kim', customerPhone: '(555) 456-7890', agentName: 'Sarah Johnson', dateTime: '2025-02-24T14:00:00', duration: 420, transcript: buildTranscript('Sarah Johnson', 'Robert Kim', 3), outcome: 'Interested', sentiment: 'Positive', complianceScore: 98, flagged: false, urgencyLevel: 'Low' },
  { id: 'c4', leadId: 'l4', customerName: 'Emily Davis', customerPhone: '(555) 567-8901', agentName: 'Lisa Park', dateTime: '2025-02-23T09:45:00', duration: 45, transcript: buildTranscript('Lisa Park', 'Emily Davis', 2), outcome: 'Not Interested', sentiment: 'Negative', complianceScore: 92, flagged: false, urgencyLevel: 'Low' },
  { id: 'c5', leadId: 'l5', customerName: 'David Brown', customerPhone: '(555) 678-9012', agentName: 'Mike Chen', dateTime: '2025-02-23T13:30:00', duration: 275, transcript: buildTranscript('Mike Chen', 'David Brown', 0), outcome: 'Interested', sentiment: 'Positive', complianceScore: 88, flagged: false, urgencyLevel: 'Low' },
  { id: 'c6', leadId: 'l7', customerName: 'Tom Anderson', customerPhone: '(555) 890-1234', agentName: 'Sarah Johnson', dateTime: '2025-02-23T15:00:00', duration: 198, transcript: buildTranscript('Sarah Johnson', 'Tom Anderson', 1), outcome: 'Call Later', sentiment: 'Neutral', complianceScore: 85, flagged: true, urgencyLevel: 'Medium' },
  { id: 'c7', leadId: 'l8', customerName: 'Jessica Martinez', customerPhone: '(555) 901-2345', agentName: 'Mike Chen', dateTime: '2025-02-22T10:00:00', duration: 310, transcript: buildTranscript('Mike Chen', 'Jessica Martinez', 3), outcome: 'Interested', sentiment: 'Positive', complianceScore: 91, flagged: false, urgencyLevel: 'Low' },
  { id: 'c8', leadId: 'l10', customerName: 'Amanda White', customerPhone: '(555) 123-4567', agentName: 'Lisa Park', dateTime: '2025-02-22T14:30:00', duration: 265, transcript: buildTranscript('Lisa Park', 'Amanda White', 0), outcome: 'Interested', sentiment: 'Positive', complianceScore: 96, flagged: false, urgencyLevel: 'Low' },
  { id: 'c9', leadId: 'l15', customerName: 'Kevin Moore', customerPhone: '(555) 678-9013', agentName: 'Lisa Park', dateTime: '2025-02-21T11:00:00', duration: 155, transcript: buildTranscript('Lisa Park', 'Kevin Moore', 2), outcome: 'Not Interested', sentiment: 'Negative', complianceScore: 90, flagged: true, urgencyLevel: 'High' },
  { id: 'c10', leadId: 'l14', customerName: 'Diana Patel', customerPhone: '(555) 567-8902', agentName: 'Sarah Johnson', dateTime: '2025-02-21T16:00:00', duration: 380, transcript: buildTranscript('Sarah Johnson', 'Diana Patel', 3), outcome: 'Interested', sentiment: 'Positive', complianceScore: 94, flagged: false, urgencyLevel: 'Low' },
]

// ==================== HELPERS ====================
function safeParseResult(result: any): any {
  if (!result) return {}
  if (typeof result === 'string') {
    try { return JSON.parse(result) } catch { return {} }
  }
  return result
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

// ==================== INLINE COMPONENTS ====================

function SentimentBadge({ sentiment }: { sentiment?: string }) {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'positive') return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"><FiTrendingUp className="mr-1 h-3 w-3" />Positive</Badge>
  if (s === 'negative') return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/20"><FiTrendingDown className="mr-1 h-3 w-3" />Negative</Badge>
  return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/20"><FiActivity className="mr-1 h-3 w-3" />Neutral</Badge>
}

function OutcomeBadge({ outcome }: { outcome?: string }) {
  const o = (outcome ?? '').toLowerCase()
  if (o === 'interested') return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20">Interested</Badge>
  if (o === 'not interested') return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/20">Not Interested</Badge>
  if (o === 'call later') return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 hover:bg-amber-500/20">Call Later</Badge>
  if (o === 'no answer') return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30 hover:bg-gray-500/20">No Answer</Badge>
  if (o === 'picked') return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/20">Picked</Badge>
  return <Badge className="bg-secondary text-secondary-foreground hover:bg-secondary">{outcome ?? 'N/A'}</Badge>
}

function PriorityBadge({ priority }: { priority?: string }) {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high' || p === 'critical') return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/20">{priority}</Badge>
  if (p === 'medium') return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 hover:bg-amber-500/20">{priority}</Badge>
  return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20">{priority ?? 'Low'}</Badge>
}

function UrgencyBadge({ level }: { level?: string }) {
  const l = (level ?? '').toLowerCase()
  if (l === 'critical') return <Badge className="bg-red-600 text-white border-red-700 hover:bg-red-600">Critical</Badge>
  if (l === 'high') return <Badge className="bg-orange-500 text-white border-orange-600 hover:bg-orange-500">High</Badge>
  if (l === 'medium') return <Badge className="bg-amber-500 text-black border-amber-600 hover:bg-amber-500">Medium</Badge>
  return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/20">Low</Badge>
}

function StatusBadge({ status }: { status?: string }) {
  const s = (status ?? '').toLowerCase()
  if (s === 'active') return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20">Active</Badge>
  if (s === 'processing') return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 hover:bg-amber-500/20">Processing</Badge>
  if (s === 'archived') return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30 hover:bg-gray-500/20">Archived</Badge>
  return <Badge className="bg-secondary text-secondary-foreground hover:bg-secondary">{status ?? 'Unknown'}</Badge>
}

function StatCard({ icon, label, value, trend, trendUp }: { icon: React.ReactNode; label: string; value: string | number; trend?: string; trendUp?: boolean }) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="p-2 rounded-md bg-primary/10 text-primary">{icon}</div>
          {trend && (
            <span className={`flex items-center text-xs font-medium ${trendUp ? 'text-emerald-400' : 'text-red-400'}`}>
              {trendUp ? <FiArrowUp className="h-3 w-3 mr-0.5" /> : <FiArrowDown className="h-3 w-3 mr-0.5" />}
              {trend}
            </span>
          )}
        </div>
        <div className="mt-3">
          <p className="text-2xl font-semibold text-foreground leading-tight">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function WaveformVisualizer({ active, tick }: { active: boolean; tick: number }) {
  return (
    <div className="flex items-center justify-center gap-0.5 h-8">
      {Array.from({ length: 24 }).map((_, i) => {
        const h = active ? 6 + Math.abs(Math.sin((i + tick) * 0.6)) * 18 : 4
        return <div key={i} className={`w-1 rounded-full transition-all duration-100 ${active ? 'bg-emerald-400' : 'bg-muted'}`} style={{ height: `${h}px` }} />
      })}
    </div>
  )
}

function FollowUpView({ data }: { data: any }) {
  const [copiedField, setCopiedField] = useState('')
  const handleCopy = async (text: string, field: string) => {
    await copyToClipboard(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(''), 2000)
  }

  return (
    <div className="space-y-3 mt-3">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-foreground">Follow-up Suggestions</p>
        <PriorityBadge priority={data?.priority} />
        <Badge className="bg-primary/20 text-primary border-primary/30 hover:bg-primary/20">{data?.follow_up_type ?? 'N/A'}</Badge>
      </div>

      {data?.reasoning && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Reasoning</p>
          <p className="text-sm text-foreground">{data.reasoning}</p>
        </div>
      )}

      {data?.email_draft && (data.email_draft?.subject || data.email_draft?.body) && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground flex items-center gap-1"><FiMail className="h-3 w-3" />Email Draft</p>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => handleCopy(`Subject: ${data.email_draft?.subject ?? ''}\n\n${data.email_draft?.body ?? ''}`, 'email')}>
              {copiedField === 'email' ? <FiCheckCircle className="h-3 w-3 text-emerald-400" /> : <FiCopy className="h-3 w-3" />}
            </Button>
          </div>
          <p className="text-sm font-medium text-foreground mb-1">{data.email_draft?.subject ?? ''}</p>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.email_draft?.body ?? ''}</p>
        </div>
      )}

      {data?.sms_text && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground flex items-center gap-1"><FiMessageSquare className="h-3 w-3" />SMS Text</p>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => handleCopy(data.sms_text, 'sms')}>
              {copiedField === 'sms' ? <FiCheckCircle className="h-3 w-3 text-emerald-400" /> : <FiCopy className="h-3 w-3" />}
            </Button>
          </div>
          <p className="text-sm text-foreground">{data.sms_text}</p>
        </div>
      )}

      {data?.callback_reminder && (data.callback_reminder?.proposed_time || data.callback_reminder?.notes) && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2"><FiCalendar className="h-3 w-3" />Callback Reminder</p>
          <p className="text-sm text-foreground">Time: {data.callback_reminder?.proposed_time ?? 'N/A'}</p>
          {data.callback_reminder?.notes && <p className="text-sm text-muted-foreground mt-1">{data.callback_reminder.notes}</p>}
        </div>
      )}
    </div>
  )
}

function IntelligenceCardView({ data, onGenerateFollowUp, followUpData, followUpLoading }: {
  data: any; onGenerateFollowUp: () => void; followUpData?: any; followUpLoading?: boolean
}) {
  const ca = data?.call_analysis
  const sent = data?.sentiment
  const comp = data?.compliance
  const esc = data?.escalation

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Sentiment</p>
          <SentimentBadge sentiment={sent?.overall_sentiment} />
          {typeof sent?.confidence_score === 'number' && (
            <p className="text-xs text-muted-foreground mt-1">Confidence: {sent.confidence_score > 1 ? sent.confidence_score : Math.round(sent.confidence_score * 100)}%</p>
          )}
        </div>
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Outcome</p>
          <OutcomeBadge outcome={ca?.call_outcome} />
        </div>
      </div>

      {ca?.intent && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Intent</p>
          <p className="text-sm text-foreground">{ca.intent}</p>
        </div>
      )}

      {Array.isArray(ca?.discussion_points) && ca.discussion_points.length > 0 && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-2">Discussion Points</p>
          <ul className="space-y-1">
            {ca.discussion_points.map((p: string, i: number) => (
              <li key={i} className="text-sm text-foreground flex items-start gap-2">
                <FiChevronRight className="h-3 w-3 mt-1 text-primary shrink-0" />
                <span>{typeof p === 'string' ? p : JSON.stringify(p)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {Array.isArray(ca?.objections) && ca.objections.length > 0 && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-2">Objections</p>
          <ul className="space-y-1">
            {ca.objections.map((o: string, i: number) => (
              <li key={i} className="text-sm text-foreground flex items-start gap-2">
                <FiAlertCircle className="h-3 w-3 mt-1 text-amber-400 shrink-0" />
                <span>{typeof o === 'string' ? o : JSON.stringify(o)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Follow-up Required</p>
          <p className="text-sm font-medium text-foreground">{ca?.follow_up_required ?? 'N/A'}</p>
        </div>
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Suggested Action</p>
          <p className="text-sm text-foreground">{ca?.suggested_next_action ?? 'N/A'}</p>
        </div>
      </div>

      {comp && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">Compliance Score</p>
            <span className="text-sm font-semibold text-foreground">{typeof comp.quality_score === 'number' ? `${comp.quality_score}%` : 'N/A'}</span>
          </div>
          {typeof comp.quality_score === 'number' && <Progress value={comp.quality_score} className="h-2" />}
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span>Script: {comp.script_adherence ?? 'N/A'}</span>
            <span>Disclosures: {comp.mandatory_disclosures_met ? 'Met' : 'Not Met'}</span>
            <span>Prohibited: {comp.prohibited_language_detected ? 'Yes' : 'No'}</span>
          </div>
          {Array.isArray(comp.violations) && comp.violations.length > 0 && (
            <div className="mt-2 space-y-1">
              <p className="text-xs text-red-400 font-medium">Violations:</p>
              {comp.violations.map((v: any, i: number) => (
                <div key={i} className="text-xs text-red-300 flex items-start gap-1">
                  <FiAlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                  <span>{v?.type ?? 'Unknown'}: {v?.description ?? ''} ({v?.severity ?? ''})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {esc && (
        <div className={`p-3 rounded-md border ${esc.requires_escalation ? 'bg-red-500/10 border-red-500/30' : 'bg-secondary/50 border-border'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">Escalation</p>
            <UrgencyBadge level={esc.urgency_level} />
          </div>
          <p className="text-sm text-foreground">{esc.requires_escalation ? 'Escalation Required' : 'No Escalation Needed'}</p>
          {esc.recommended_action && <p className="text-xs text-muted-foreground mt-1">{esc.recommended_action}</p>}
          {Array.isArray(esc.flags) && esc.flags.length > 0 && (
            <div className="mt-2 space-y-1">
              {esc.flags.map((f: any, i: number) => (
                <div key={i} className="text-xs text-amber-300 flex items-start gap-1">
                  <FiAlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                  <span>{f?.flag_type ?? ''}: {f?.reason ?? ''}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {Array.isArray(sent?.sentiment_shifts) && sent.sentiment_shifts.length > 0 && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-2">Sentiment Shifts</p>
          <div className="space-y-2">
            {sent.sentiment_shifts.map((sh: any, i: number) => (
              <div key={i} className="flex items-center justify-between text-xs gap-2">
                <span className="text-foreground truncate flex-1">{sh?.segment ?? ''}</span>
                <SentimentBadge sentiment={sh?.sentiment} />
                {typeof sh?.confidence === 'number' && <span className="text-muted-foreground">{sh.confidence > 1 ? sh.confidence : Math.round(sh.confidence * 100)}%</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {ca?.summary && (
        <div className="p-3 rounded-md bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground mb-1">Summary</p>
          <div className="text-sm text-foreground">{renderMarkdown(ca.summary)}</div>
        </div>
      )}

      <Separator className="bg-border" />

      <Button onClick={onGenerateFollowUp} disabled={followUpLoading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
        {followUpLoading ? (
          <><FiClock className="mr-2 h-4 w-4 animate-spin" />Generating Follow-up...</>
        ) : (
          <><FiMail className="mr-2 h-4 w-4" />Generate Follow-up Suggestions</>
        )}
      </Button>

      {followUpData && <FollowUpView data={followUpData} />}
    </div>
  )
}

// ==================== SVG Charts ====================
function DonutChart({ data, colors, size = 110 }: { data: { label: string; value: number }[]; colors: string[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  if (total === 0) return <div className="text-xs text-muted-foreground text-center py-4">No data</div>
  const r = size / 2 - 8
  const cx = size / 2
  const cy = size / 2
  let cumAngle = -90
  const segments = data.map((d, i) => {
    const angle = (d.value / total) * 360
    const startRad = (cumAngle * Math.PI) / 180
    cumAngle += angle
    const endRad = (cumAngle * Math.PI) / 180
    const x1 = cx + r * Math.cos(startRad)
    const y1 = cy + r * Math.sin(startRad)
    const x2 = cx + r * Math.cos(endRad)
    const y2 = cy + r * Math.sin(endRad)
    const large = angle > 180 ? 1 : 0
    return <path key={i} d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`} fill={colors[i % colors.length]} opacity={0.85} />
  })
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {segments}
        <circle cx={cx} cy={cy} r={r * 0.55} fill="hsl(220, 22%, 10%)" />
      </svg>
      <div className="space-y-1">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: colors[i % colors.length] }} />
            <span className="text-muted-foreground">{d.label}</span>
            <span className="text-foreground font-medium">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function SimpleBarChart({ data, color = '#4f8ff7' }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div className="flex items-end gap-1.5 h-32">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center flex-1 gap-1">
          <span className="text-[10px] text-muted-foreground">{d.value}</span>
          <div className="w-full rounded-t-sm" style={{ height: `${(d.value / max) * 90}px`, backgroundColor: color, minHeight: '2px' }} />
          <span className="text-[10px] text-muted-foreground truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

// ==================== ERROR BOUNDARY ====================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== MAIN PAGE ====================
export default function Page() {
  // View & role
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [userRole, setUserRole] = useState<'admin' | 'agent'>('admin')
  const [currentAgentId, setCurrentAgentId] = useState('a2')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showSampleData, setShowSampleData] = useState(true)

  // Data
  const [leads, setLeads] = useState<Lead[]>(SAMPLE_LEADS)
  const [sheets, setSheets] = useState<Sheet[]>(SAMPLE_SHEETS)
  const [calls, setCalls] = useState<CallRecord[]>(SAMPLE_CALLS)
  const [agents] = useState<AgentProfile[]>(SAMPLE_AGENTS)

  // Call overlay
  const [callOverlayOpen, setCallOverlayOpen] = useState(false)
  const [callingLead, setCallingLead] = useState<Lead | null>(null)
  const [callActive, setCallActive] = useState(false)
  const [callTimer, setCallTimer] = useState(0)
  const [callMuted, setCallMuted] = useState(false)
  const [callHeld, setCallHeld] = useState(false)
  const [callEnded, setCallEnded] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<any>(null)
  const [analysisError, setAnalysisError] = useState('')
  const [followUpLoading, setFollowUpLoading] = useState(false)
  const [followUpData, setFollowUpData] = useState<any>(null)
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [waveformTick, setWaveformTick] = useState(0)
  const waveformRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Detail view
  const [selectedCallId, setSelectedCallId] = useState('')
  const [detailFollowUpLoading, setDetailFollowUpLoading] = useState(false)
  const [detailFollowUpData, setDetailFollowUpData] = useState<any>(null)
  const [detailAnalyzing, setDetailAnalyzing] = useState(false)

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [filterSheet, setFilterSheet] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [filterOutcome, setFilterOutcome] = useState('all')
  const [filterAgent, setFilterAgent] = useState('all')
  const [filterFlagged, setFilterFlagged] = useState(false)
  const [selectedLeads, setSelectedLeads] = useState<string[]>([])
  const [bulkAssignAgent, setBulkAssignAgent] = useState('')

  // AI agent tracking
  const [activeAgentId, setActiveAgentId] = useState('')

  // Call timer effect
  useEffect(() => {
    if (callActive && !callHeld) {
      callTimerRef.current = setInterval(() => setCallTimer(t => t + 1), 1000)
    } else if (callTimerRef.current) {
      clearInterval(callTimerRef.current)
      callTimerRef.current = null
    }
    return () => { if (callTimerRef.current) clearInterval(callTimerRef.current) }
  }, [callActive, callHeld])

  // Waveform anim
  useEffect(() => {
    if (callActive && !callHeld) {
      waveformRef.current = setInterval(() => setWaveformTick(t => t + 1), 120)
    } else if (waveformRef.current) {
      clearInterval(waveformRef.current)
      waveformRef.current = null
    }
    return () => { if (waveformRef.current) clearInterval(waveformRef.current) }
  }, [callActive, callHeld])

  const startCall = (lead: Lead) => {
    setCallingLead(lead)
    setCallOverlayOpen(true)
    setCallActive(true)
    setCallTimer(0)
    setCallMuted(false)
    setCallHeld(false)
    setCallEnded(false)
    setAnalyzing(false)
    setAnalysisResult(null)
    setAnalysisError('')
    setFollowUpData(null)
    setFollowUpLoading(false)
  }

  const endCall = async () => {
    setCallActive(false)
    setCallEnded(true)
    if (callTimerRef.current) { clearInterval(callTimerRef.current); callTimerRef.current = null }
    if (waveformRef.current) { clearInterval(waveformRef.current); waveformRef.current = null }
    if (!callingLead) return

    const agentProfile = agents.find(a => a.id === callingLead.assignedAgent) ?? agents[0]
    const tIdx = Math.floor(Math.random() * 4)
    const transcript = buildTranscript(agentProfile?.name ?? 'Agent', callingLead.name, tIdx)

    setAnalyzing(true)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(
        `Analyze this call transcript and provide a complete intelligence card:\n\n${transcript}`,
        MANAGER_AGENT_ID
      )
      setActiveAgentId('')
      if (result.success) {
        const data = safeParseResult(result?.response?.result)
        setAnalysisResult(data)
        const newCall: CallRecord = {
          id: `c-${generateId()}`,
          leadId: callingLead.id,
          customerName: callingLead.name,
          customerPhone: callingLead.phone,
          agentName: agentProfile?.name ?? 'Unknown',
          dateTime: new Date().toISOString(),
          duration: callTimer,
          transcript,
          outcome: data?.call_analysis?.call_outcome ?? 'Picked',
          sentiment: data?.sentiment?.overall_sentiment,
          complianceScore: typeof data?.compliance?.quality_score === 'number' ? data.compliance.quality_score : undefined,
          flagged: data?.escalation?.requires_escalation === true,
          urgencyLevel: data?.escalation?.urgency_level,
          intelligenceCard: data,
        }
        setCalls(prev => [newCall, ...prev])
        setLeads(prev => prev.map(l => l.id === callingLead.id ? { ...l, lastCallOutcome: newCall.outcome, status: 'Contacted' as const } : l))
      } else {
        setAnalysisError(result?.error ?? 'Failed to analyze call')
      }
    } catch (err: any) {
      setAnalysisError(err?.message ?? 'Analysis failed')
    } finally {
      setAnalyzing(false)
      setActiveAgentId('')
    }
  }

  const handleOverlayFollowUp = async () => {
    if (!analysisResult || !callingLead) return
    setFollowUpLoading(true)
    setActiveAgentId(FOLLOWUP_AGENT_ID)
    try {
      const msg = `Based on this call intelligence data, generate follow-up suggestions for customer ${callingLead.name}:\n\n${JSON.stringify(analysisResult)}`
      const result = await callAIAgent(msg, FOLLOWUP_AGENT_ID)
      if (result.success) setFollowUpData(safeParseResult(result?.response?.result))
    } catch { /* silent */ } finally {
      setFollowUpLoading(false)
      setActiveAgentId('')
    }
  }

  const handleDetailFollowUp = async (call: CallRecord) => {
    if (!call?.intelligenceCard) return
    setDetailFollowUpLoading(true)
    setActiveAgentId(FOLLOWUP_AGENT_ID)
    try {
      const msg = `Based on this call intelligence data, generate follow-up suggestions for customer ${call.customerName}:\n\n${JSON.stringify(call.intelligenceCard)}`
      const result = await callAIAgent(msg, FOLLOWUP_AGENT_ID)
      if (result.success) {
        const fu = safeParseResult(result?.response?.result)
        setDetailFollowUpData(fu)
        setCalls(prev => prev.map(c => c.id === call.id ? { ...c, followUp: fu } : c))
      }
    } catch { /* silent */ } finally {
      setDetailFollowUpLoading(false)
      setActiveAgentId('')
    }
  }

  const handleAnalyzeExisting = async (call: CallRecord) => {
    setDetailAnalyzing(true)
    setActiveAgentId(MANAGER_AGENT_ID)
    try {
      const result = await callAIAgent(
        `Analyze this call transcript and provide a complete intelligence card:\n\n${call.transcript}`,
        MANAGER_AGENT_ID
      )
      if (result.success) {
        const data = safeParseResult(result?.response?.result)
        setCalls(prev => prev.map(c => c.id === call.id ? {
          ...c, intelligenceCard: data,
          sentiment: data?.sentiment?.overall_sentiment,
          complianceScore: typeof data?.compliance?.quality_score === 'number' ? data.compliance.quality_score : c.complianceScore,
          outcome: data?.call_analysis?.call_outcome ?? c.outcome,
          flagged: data?.escalation?.requires_escalation === true,
          urgencyLevel: data?.escalation?.urgency_level,
        } : c))
      }
    } catch { /* silent */ } finally {
      setDetailAnalyzing(false)
      setActiveAgentId('')
    }
  }

  const viewCallDetail = (callId: string) => {
    setSelectedCallId(callId)
    setDetailFollowUpData(null)
    setDetailFollowUpLoading(false)
    setDetailAnalyzing(false)
    setCurrentView('callDetail')
  }

  const handleBulkAssign = () => {
    if (!bulkAssignAgent || selectedLeads.length === 0) return
    setLeads(prev => prev.map(l => selectedLeads.includes(l.id) ? { ...l, assignedAgent: bulkAssignAgent } : l))
    setSelectedLeads([])
    setBulkAssignAgent('')
  }

  const exportCSV = () => {
    const headers = 'Date,Customer,Agent,Duration,Outcome,Sentiment,Compliance,Flagged\n'
    const rows = calls.map(c => `${c.dateTime},${c.customerName},${c.agentName},${formatDuration(c.duration)},${c.outcome},${c.sentiment ?? ''},${c.complianceScore ?? ''},${c.flagged}`).join('\n')
    const blob = new Blob([headers + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'call_history.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // Derived data
  const currentAgent = agents.find(a => a.id === currentAgentId)
  const selectedCall = calls.find(c => c.id === selectedCallId)
  const flaggedCalls = calls.filter(c => c.flagged)

  const filteredLeads = leads.filter(l => {
    if (userRole === 'agent' && l.assignedAgent !== currentAgentId) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      if (!l.name.toLowerCase().includes(q) && !l.email.toLowerCase().includes(q) && !l.phone.includes(searchQuery)) return false
    }
    if (filterSheet !== 'all' && l.sheetId !== filterSheet) return false
    if (filterPriority !== 'all' && l.priority !== filterPriority) return false
    return true
  })

  const filteredCalls = calls.filter(c => {
    if (userRole === 'agent') {
      const agName = agents.find(a => a.id === currentAgentId)?.name ?? ''
      if (c.agentName !== agName) return false
    }
    if (filterOutcome !== 'all' && c.outcome !== filterOutcome) return false
    if (filterAgent !== 'all' && c.agentName !== filterAgent) return false
    if (filterFlagged && !c.flagged) return false
    return true
  })

  // Nav items
  const navItems: { key: ViewType; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <FiHome className="h-4 w-4" /> },
    { key: 'sheets', label: 'Sheets', icon: <FiFileText className="h-4 w-4" />, adminOnly: true },
    { key: 'leads', label: 'Leads', icon: <FiUsers className="h-4 w-4" /> },
    { key: 'history', label: 'Call History', icon: <FiList className="h-4 w-4" /> },
    { key: 'analytics', label: 'Analytics', icon: <FiBarChart2 className="h-4 w-4" />, adminOnly: true },
    { key: 'alerts', label: 'Alerts', icon: <FiAlertTriangle className="h-4 w-4" />, adminOnly: true },
  ]

  const viewTitles: Record<ViewType, string> = {
    dashboard: 'Dashboard', sheets: 'Sheet Management', leads: 'Leads',
    history: 'Call History', analytics: 'Analytics', alerts: 'Alerts & Escalations', callDetail: 'Call Detail',
  }

  // ============================== RENDER VIEWS ==============================

  const renderDashboard = () => {
    if (userRole === 'admin') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatCard icon={<FiPhone className="h-5 w-5" />} label="Total Calls" value={showSampleData ? calls.length : 0} trend="12%" trendUp />
            <StatCard icon={<FiActivity className="h-5 w-5" />} label="Active Calls" value={callActive ? 1 : 0} />
            <StatCard icon={<FiTrendingUp className="h-5 w-5" />} label="Avg Sentiment" value={showSampleData ? '81%' : '--'} trend="5%" trendUp />
            <StatCard icon={<FiClock className="h-5 w-5" />} label="Pending Follow-ups" value={showSampleData ? leads.filter(l => l.status === 'Follow-up').length : 0} trend="3" trendUp={false} />
            <StatCard icon={<FiAlertTriangle className="h-5 w-5" />} label="Flagged Calls" value={showSampleData ? flaggedCalls.length : 0} trend={flaggedCalls.length > 2 ? '2' : '0'} trendUp={false} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="bg-card border-border lg:col-span-2">
              <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Recent Calls</CardTitle></CardHeader>
              <CardContent className="px-4 pb-4">
                <ScrollArea className="h-[320px]">
                  <div className="space-y-2">
                    {(showSampleData ? calls.slice(0, 10) : []).map(c => (
                      <div key={c.id} className="flex items-center justify-between p-2.5 rounded-md bg-secondary/30 border border-border cursor-pointer hover:bg-secondary/50 transition-colors" onClick={() => viewCallDetail(c.id)}>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium shrink-0">{c.customerName.split(' ').map(n => n[0]).join('')}</div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{c.customerName}</p>
                            <p className="text-xs text-muted-foreground">{c.agentName} -- {formatDuration(c.duration)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <OutcomeBadge outcome={c.outcome} />
                          {c.flagged && <FiAlertTriangle className="h-3.5 w-3.5 text-red-400" />}
                        </div>
                      </div>
                    ))}
                    {!showSampleData && calls.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No calls yet. Start by calling a lead.</p>}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground flex items-center gap-2"><FiAlertTriangle className="h-4 w-4 text-red-400" />Alert Feed</CardTitle></CardHeader>
              <CardContent className="px-4 pb-4">
                <ScrollArea className="h-[320px]">
                  <div className="space-y-2">
                    {(showSampleData ? flaggedCalls : []).map(c => (
                      <div key={c.id} className="p-2.5 rounded-md bg-red-500/5 border border-red-500/20 cursor-pointer hover:bg-red-500/10 transition-colors" onClick={() => viewCallDetail(c.id)}>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium text-foreground">{c.customerName}</p>
                          <UrgencyBadge level={c.urgencyLevel} />
                        </div>
                        <p className="text-xs text-muted-foreground">{c.agentName} -- {new Date(c.dateTime).toLocaleDateString()}</p>
                        <p className="text-xs text-red-300 mt-1">{c.intelligenceCard?.escalation?.recommended_action ?? 'Review required'}</p>
                      </div>
                    ))}
                    {!showSampleData && flaggedCalls.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No alerts</p>}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      )
    }

    // Agent dashboard
    const myLeads = leads.filter(l => l.assignedAgent === currentAgentId)
    const myName = currentAgent?.name ?? ''
    const myCalls = calls.filter(c => c.agentName === myName)
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard icon={<FiUsers className="h-5 w-5" />} label="Assigned Leads" value={showSampleData ? myLeads.length : 0} />
          <StatCard icon={<FiPhone className="h-5 w-5" />} label="My Calls" value={showSampleData ? myCalls.length : 0} trend="8%" trendUp />
          <StatCard icon={<FiClock className="h-5 w-5" />} label="Pending Follow-ups" value={showSampleData ? myLeads.filter(l => l.status === 'Follow-up').length : 0} />
          <StatCard icon={<FiTrendingUp className="h-5 w-5" />} label="Avg Sentiment" value={showSampleData ? `${currentAgent?.avgSentiment ?? 0}%` : '--'} trend="3%" trendUp />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">My Recent Calls</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">
              <ScrollArea className="h-[280px]">
                <div className="space-y-2">
                  {(showSampleData ? myCalls.slice(0, 8) : []).map(c => (
                    <div key={c.id} className="flex items-center justify-between p-2.5 rounded-md bg-secondary/30 border border-border cursor-pointer hover:bg-secondary/50 transition-colors" onClick={() => viewCallDetail(c.id)}>
                      <div className="min-w-0"><p className="text-sm font-medium text-foreground">{c.customerName}</p><p className="text-xs text-muted-foreground">{formatDuration(c.duration)}</p></div>
                      <OutcomeBadge outcome={c.outcome} />
                    </div>
                  ))}
                  {(!showSampleData || myCalls.length === 0) && <p className="text-sm text-muted-foreground text-center py-8">No calls yet</p>}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Upcoming Follow-ups</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">
              <ScrollArea className="h-[280px]">
                <div className="space-y-2">
                  {(showSampleData ? myLeads.filter(l => l.status === 'Follow-up') : []).map(l => (
                    <div key={l.id} className="flex items-center justify-between p-2.5 rounded-md bg-secondary/30 border border-border">
                      <div className="min-w-0"><p className="text-sm font-medium text-foreground">{l.name}</p><p className="text-xs text-muted-foreground">{l.phone}</p></div>
                      <div className="flex items-center gap-2">
                        <PriorityBadge priority={l.priority} />
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-emerald-400 hover:bg-emerald-500/10" onClick={() => startCall(l)}><FiPhone className="h-3.5 w-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                  {!showSampleData && <p className="text-sm text-muted-foreground text-center py-8">No follow-ups pending</p>}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const renderSheets = () => (
    <div className="space-y-4">
      <Card className="bg-card border-border border-dashed">
        <CardContent className="p-6 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3"><FiUpload className="h-6 w-6 text-primary" /></div>
          <p className="text-sm font-medium text-foreground mb-1">Upload Lead Sheet</p>
          <p className="text-xs text-muted-foreground mb-3">Accepts .csv and .xlsx files</p>
          <Input type="file" accept=".csv,.xlsx" className="max-w-xs bg-input border-border text-foreground" onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) {
              const ns: Sheet = { id: `s-${generateId()}`, name: file.name, uploadDate: new Date().toISOString().split('T')[0], totalLeads: 0, assignedCount: 0, unassignedCount: 0, status: 'Processing' }
              setSheets(prev => [ns, ...prev])
              setTimeout(() => setSheets(prev => prev.map(s => s.id === ns.id ? { ...s, status: 'Active', totalLeads: 5, unassignedCount: 5 } : s)), 2000)
            }
          }} />
        </CardContent>
      </Card>
      <Card className="bg-card border-border">
        <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Uploaded Sheets</CardTitle></CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-6 gap-2 p-2 text-xs font-medium text-muted-foreground border-b border-border"><span>Name</span><span>Upload Date</span><span>Total Leads</span><span>Assigned</span><span>Status</span><span>Actions</span></div>
              {(showSampleData ? sheets : []).map(s => (
                <div key={s.id} className="grid grid-cols-6 gap-2 p-2 text-sm text-foreground items-center border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <span className="flex items-center gap-1.5 truncate"><FiFile className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{s.name}</span>
                  <span className="text-muted-foreground text-xs">{s.uploadDate}</span>
                  <span>{s.totalLeads}</span>
                  <span>{s.assignedCount}/{s.totalLeads}</span>
                  <StatusBadge status={s.status} />
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { setFilterSheet(s.id); setCurrentView('leads') }}><FiEye className="h-3 w-3" /></Button>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-400 hover:text-red-300" onClick={() => setSheets(prev => prev.filter(x => x.id !== s.id))}><FiTrash2 className="h-3 w-3" /></Button>
                  </div>
                </div>
              ))}
              {!showSampleData && sheets.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No sheets uploaded yet</p>}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const renderLeads = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." className="pl-9 bg-input border-border text-foreground" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        <Select value={filterSheet} onValueChange={setFilterSheet}>
          <SelectTrigger className="w-36 bg-input border-border text-foreground"><SelectValue placeholder="Sheet" /></SelectTrigger>
          <SelectContent>{[<SelectItem key="all" value="all">All Sheets</SelectItem>, ...sheets.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)]}</SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-32 bg-input border-border text-foreground"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Priority</SelectItem><SelectItem value="High">High</SelectItem><SelectItem value="Medium">Medium</SelectItem><SelectItem value="Low">Low</SelectItem></SelectContent>
        </Select>
        {userRole === 'admin' && selectedLeads.length > 0 && (
          <div className="flex items-center gap-2">
            <Select value={bulkAssignAgent} onValueChange={setBulkAssignAgent}>
              <SelectTrigger className="w-40 bg-input border-border text-foreground"><SelectValue placeholder="Assign to..." /></SelectTrigger>
              <SelectContent>{agents.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
            </Select>
            <Button size="sm" onClick={handleBulkAssign} disabled={!bulkAssignAgent} className="bg-primary text-primary-foreground hover:bg-primary/90">Assign ({selectedLeads.length})</Button>
          </div>
        )}
      </div>
      <Card className="bg-card border-border">
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-260px)]">
            <div className="min-w-[900px]">
              <div className="grid grid-cols-[32px_1fr_110px_160px_80px_80px_100px_90px_60px] gap-2 p-2.5 text-xs font-medium text-muted-foreground border-b border-border sticky top-0 bg-card z-10">
                <span>{userRole === 'admin' ? '' : ''}</span><span>Name</span><span>Phone</span><span>Email</span><span>City</span><span>Priority</span><span>Agent</span><span>Outcome</span><span></span>
              </div>
              {filteredLeads.map(l => (
                <div key={l.id} className="grid grid-cols-[32px_1fr_110px_160px_80px_80px_100px_90px_60px] gap-2 p-2.5 text-sm items-center border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <span>{userRole === 'admin' ? <Checkbox checked={selectedLeads.includes(l.id)} onCheckedChange={(c: boolean | 'indeterminate') => { if (typeof c === 'boolean') setSelectedLeads(prev => c ? [...prev, l.id] : prev.filter(x => x !== l.id)) }} /> : null}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{l.name}</p>
                    <div className="flex gap-1 mt-0.5 flex-wrap">{l.tags.map(t => <Badge key={t} variant="outline" className="text-[10px] h-4 px-1 border-border text-muted-foreground">{t}</Badge>)}</div>
                  </div>
                  <span className="text-xs text-muted-foreground">{l.phone}</span>
                  <span className="text-xs text-muted-foreground truncate">{l.email}</span>
                  <span className="text-xs text-muted-foreground">{l.city}</span>
                  <PriorityBadge priority={l.priority} />
                  <span className="text-xs text-muted-foreground truncate">{agents.find(a => a.id === l.assignedAgent)?.name ?? 'Unassigned'}</span>
                  <OutcomeBadge outcome={l.lastCallOutcome} />
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-emerald-400 hover:bg-emerald-500/10" onClick={() => startCall(l)}><FiPhone className="h-3.5 w-3.5" /></Button>
                </div>
              ))}
              {filteredLeads.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No leads found</p>}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )

  const renderHistory = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filterAgent} onValueChange={setFilterAgent}>
          <SelectTrigger className="w-40 bg-input border-border text-foreground"><SelectValue placeholder="Agent" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Agents</SelectItem>{agents.map(a => <SelectItem key={a.id} value={a.name}>{a.name}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={filterOutcome} onValueChange={setFilterOutcome}>
          <SelectTrigger className="w-36 bg-input border-border text-foreground"><SelectValue placeholder="Outcome" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Outcomes</SelectItem><SelectItem value="Interested">Interested</SelectItem><SelectItem value="Not Interested">Not Interested</SelectItem><SelectItem value="Call Later">Call Later</SelectItem><SelectItem value="No Answer">No Answer</SelectItem><SelectItem value="Picked">Picked</SelectItem></SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Switch checked={filterFlagged} onCheckedChange={setFilterFlagged} id="flagged-f" />
          <Label htmlFor="flagged-f" className="text-xs text-muted-foreground">Flagged Only</Label>
        </div>
        <div className="flex-1" />
        <Button variant="outline" size="sm" className="border-border text-foreground hover:bg-secondary" onClick={exportCSV}><FiDownload className="h-3.5 w-3.5 mr-1.5" />Export CSV</Button>
      </div>
      <Card className="bg-card border-border">
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-240px)]">
            <div className="min-w-[800px]">
              <div className="grid grid-cols-[130px_110px_100px_60px_90px_90px_70px_30px_50px] gap-2 p-2.5 text-xs font-medium text-muted-foreground border-b border-border sticky top-0 bg-card z-10">
                <span>Date/Time</span><span>Customer</span><span>Agent</span><span>Dur.</span><span>Outcome</span><span>Sentiment</span><span>Compl.</span><span></span><span></span>
              </div>
              {filteredCalls.map(c => (
                <div key={c.id} className="grid grid-cols-[130px_110px_100px_60px_90px_90px_70px_30px_50px] gap-2 p-2.5 text-sm items-center border-b border-border/50 hover:bg-secondary/30 transition-colors cursor-pointer" onClick={() => viewCallDetail(c.id)}>
                  <span className="text-xs text-muted-foreground">{new Date(c.dateTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="text-sm font-medium text-foreground truncate">{c.customerName}</span>
                  <span className="text-xs text-muted-foreground truncate">{c.agentName}</span>
                  <span className="text-xs text-muted-foreground">{formatDuration(c.duration)}</span>
                  <OutcomeBadge outcome={c.outcome} />
                  <SentimentBadge sentiment={c.sentiment} />
                  <span className="text-xs text-muted-foreground">{typeof c.complianceScore === 'number' ? `${c.complianceScore}%` : 'N/A'}</span>
                  <span>{c.flagged && <FiAlertTriangle className="h-3.5 w-3.5 text-red-400" />}</span>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={(e) => { e.stopPropagation(); viewCallDetail(c.id) }}><FiEye className="h-3 w-3" /></Button>
                </div>
              ))}
              {filteredCalls.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No calls match filters</p>}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )

  const renderCallDetail = () => {
    if (!selectedCall) return <p className="text-sm text-muted-foreground p-4">Call not found. <Button variant="link" className="text-primary p-0 h-auto" onClick={() => setCurrentView('history')}>Go to history</Button></p>
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => setCurrentView('history')}><FiChevronRight className="h-4 w-4 rotate-180 mr-1" />Back</Button>
          <Separator orientation="vertical" className="h-4 bg-border" />
          <p className="text-sm font-medium text-foreground">{selectedCall.customerName}</p>
          <p className="text-xs text-muted-foreground">{new Date(selectedCall.dateTime).toLocaleString()}</p>
          {selectedCall.flagged && <Badge className="bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/20"><FiAlertTriangle className="mr-1 h-3 w-3" />Flagged</Badge>}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-md bg-card border border-border"><p className="text-xs text-muted-foreground">Duration</p><p className="text-lg font-semibold text-foreground">{formatDuration(selectedCall.duration)}</p></div>
          <div className="p-3 rounded-md bg-card border border-border"><p className="text-xs text-muted-foreground">Agent</p><p className="text-sm font-medium text-foreground">{selectedCall.agentName}</p></div>
          <div className="p-3 rounded-md bg-card border border-border"><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm text-foreground">{selectedCall.customerPhone}</p></div>
          <div className="p-3 rounded-md bg-card border border-border"><p className="text-xs text-muted-foreground">Compliance</p><p className="text-lg font-semibold text-foreground">{typeof selectedCall.complianceScore === 'number' ? `${selectedCall.complianceScore}%` : 'N/A'}</p></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground flex items-center gap-2"><FiFileText className="h-4 w-4 text-primary" />Transcript</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">
              <ScrollArea className="h-[460px]">
                <div className="space-y-2 text-sm">
                  {selectedCall.transcript.split('\n').map((line, i) => {
                    const isAgent = line.startsWith('Agent:')
                    const isCustomer = line.startsWith('Customer:')
                    if (!line.trim()) return <div key={i} className="h-1" />
                    return (
                      <div key={i} className={`p-2 rounded-md ${isAgent ? 'bg-primary/5 border-l-2 border-primary' : isCustomer ? 'bg-secondary/50 border-l-2 border-muted-foreground' : ''}`}>
                        {isAgent && <span className="text-xs font-medium text-primary block mb-0.5">Agent</span>}
                        {isCustomer && <span className="text-xs font-medium text-muted-foreground block mb-0.5">Customer</span>}
                        <p className="text-foreground text-sm">{line.replace(/^(Agent|Customer):\s*/, '')}</p>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground flex items-center gap-2"><FiZap className="h-4 w-4 text-primary" />Intelligence Card</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">
              <ScrollArea className="h-[460px]">
                {detailAnalyzing ? (
                  <div className="space-y-3 py-4">
                    <div className="flex items-center justify-center gap-2"><FiActivity className="h-4 w-4 text-primary animate-pulse" /><p className="text-sm text-foreground font-medium">Analyzing...</p></div>
                    <Skeleton className="h-4 w-full bg-muted" /><Skeleton className="h-4 w-3/4 bg-muted" /><Skeleton className="h-8 w-full bg-muted" /><Skeleton className="h-4 w-2/3 bg-muted" />
                  </div>
                ) : selectedCall.intelligenceCard ? (
                  <IntelligenceCardView
                    data={selectedCall.intelligenceCard}
                    onGenerateFollowUp={() => handleDetailFollowUp(selectedCall)}
                    followUpData={selectedCall.followUp ?? detailFollowUpData}
                    followUpLoading={detailFollowUpLoading}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <FiZap className="h-8 w-8 text-muted-foreground mb-3" />
                    <p className="text-sm text-muted-foreground mb-3">No AI analysis available</p>
                    <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => handleAnalyzeExisting(selectedCall)}>
                      <FiActivity className="mr-1.5 h-3.5 w-3.5" />Analyze Now
                    </Button>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const renderAnalytics = () => {
    const outcomeData = [
      { label: 'Interested', value: calls.filter(c => c.outcome === 'Interested').length },
      { label: 'Not Interested', value: calls.filter(c => c.outcome === 'Not Interested').length },
      { label: 'Call Later', value: calls.filter(c => c.outcome === 'Call Later').length },
      { label: 'No Answer', value: calls.filter(c => c.outcome === 'No Answer').length },
      { label: 'Picked', value: calls.filter(c => c.outcome === 'Picked').length },
    ]
    const sentimentData = [
      { label: 'Positive', value: calls.filter(c => c.sentiment === 'Positive').length },
      { label: 'Neutral', value: calls.filter(c => c.sentiment === 'Neutral').length },
      { label: 'Negative', value: calls.filter(c => c.sentiment === 'Negative').length },
    ]
    const dailyCalls = [{ label: 'Mon', value: 8 }, { label: 'Tue', value: 12 }, { label: 'Wed', value: 6 }, { label: 'Thu', value: 15 }, { label: 'Fri', value: 10 }, { label: 'Sat', value: 3 }, { label: 'Sun', value: 1 }]
    const complianceData = [
      { label: '90-100', value: calls.filter(c => (c.complianceScore ?? 0) >= 90).length },
      { label: '80-89', value: calls.filter(c => (c.complianceScore ?? 0) >= 80 && (c.complianceScore ?? 0) < 90).length },
      { label: '70-79', value: calls.filter(c => (c.complianceScore ?? 0) >= 70 && (c.complianceScore ?? 0) < 80).length },
      { label: '<70', value: calls.filter(c => typeof c.complianceScore === 'number' && c.complianceScore < 70).length },
    ]

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Calls per Day</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">{showSampleData ? <SimpleBarChart data={dailyCalls} color="#4f8ff7" /> : <p className="text-sm text-muted-foreground text-center py-8">No data</p>}</CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Outcome Distribution</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">{showSampleData ? <DonutChart data={outcomeData} colors={['#34d399', '#f87171', '#fbbf24', '#9ca3af', '#60a5fa']} /> : <p className="text-sm text-muted-foreground text-center py-8">No data</p>}</CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Sentiment Distribution</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">{showSampleData ? <DonutChart data={sentimentData} colors={['#34d399', '#60a5fa', '#f87171']} /> : <p className="text-sm text-muted-foreground text-center py-8">No data</p>}</CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Compliance Scores</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">{showSampleData ? <SimpleBarChart data={complianceData} color="#2dd4bf" /> : <p className="text-sm text-muted-foreground text-center py-8">No data</p>}</CardContent>
          </Card>
        </div>
        <Card className="bg-card border-border">
          <CardHeader className="py-3 px-4"><CardTitle className="text-sm font-medium text-foreground">Top Performers</CardTitle></CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-1">
              <div className="grid grid-cols-5 gap-2 text-xs font-medium text-muted-foreground p-2 border-b border-border"><span>Agent</span><span>Total Calls</span><span>Avg Sentiment</span><span>Avg Compliance</span><span>Leads</span></div>
              {(showSampleData ? [...agents].sort((a, b) => b.avgCompliance - a.avgCompliance) : []).map(a => (
                <div key={a.id} className="grid grid-cols-5 gap-2 text-sm items-center p-2 rounded-md hover:bg-secondary/30 transition-colors">
                  <div className="flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">{a.avatar}</div><span className="text-foreground font-medium">{a.name}</span></div>
                  <span className="text-muted-foreground">{a.totalCalls}</span>
                  <span className="text-muted-foreground">{a.avgSentiment}%</span>
                  <div className="flex items-center gap-2"><Progress value={a.avgCompliance} className="h-1.5 flex-1" /><span className="text-xs text-muted-foreground w-8">{a.avgCompliance}%</span></div>
                  <span className="text-muted-foreground">{a.assignedLeads}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="flex justify-end"><Button variant="outline" size="sm" className="border-border text-foreground hover:bg-secondary" onClick={exportCSV}><FiDownload className="h-3.5 w-3.5 mr-1.5" />Export Report</Button></div>
      </div>
    )
  }

  const renderAlerts = () => {
    const urgencyOrder: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }
    const sorted = [...flaggedCalls].sort((a, b) => (urgencyOrder[a.urgencyLevel ?? 'Low'] ?? 3) - (urgencyOrder[b.urgencyLevel ?? 'Low'] ?? 3))
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{showSampleData ? sorted.length : 0} active alerts</p>
        {(showSampleData ? sorted : []).map(c => (
          <Card key={c.id} className={`border ${c.urgencyLevel === 'Critical' ? 'border-red-500/40 bg-red-500/5' : c.urgencyLevel === 'High' ? 'border-orange-500/40 bg-orange-500/5' : 'border-border bg-card'}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <FiAlertTriangle className={`h-5 w-5 ${c.urgencyLevel === 'Critical' ? 'text-red-400' : c.urgencyLevel === 'High' ? 'text-orange-400' : 'text-amber-400'}`} />
                  <div><p className="text-sm font-medium text-foreground">{c.customerName}</p><p className="text-xs text-muted-foreground">{c.agentName} -- {new Date(c.dateTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p></div>
                </div>
                <UrgencyBadge level={c.urgencyLevel} />
              </div>
              <p className="text-sm text-muted-foreground mb-3">{c.intelligenceCard?.escalation?.recommended_action ?? 'Call requires supervisor review'}</p>
              {Array.isArray(c.intelligenceCard?.escalation?.flags) && c.intelligenceCard.escalation.flags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">{c.intelligenceCard.escalation.flags.map((f: any, i: number) => <Badge key={i} variant="outline" className="text-xs border-border text-muted-foreground">{f?.flag_type ?? 'Flag'}</Badge>)}</div>
              )}
              <Button size="sm" variant="outline" className="border-border text-foreground hover:bg-secondary" onClick={() => viewCallDetail(c.id)}><FiEye className="h-3.5 w-3.5 mr-1.5" />Review Call</Button>
            </CardContent>
          </Card>
        ))}
        {!showSampleData && flaggedCalls.length === 0 && (
          <Card className="bg-card border-border"><CardContent className="py-12 text-center"><FiCheckCircle className="h-8 w-8 text-emerald-400 mx-auto mb-3" /><p className="text-sm text-foreground font-medium">No active alerts</p><p className="text-xs text-muted-foreground mt-1">All calls are within normal parameters</p></CardContent></Card>
        )}
      </div>
    )
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return renderDashboard()
      case 'sheets': return renderSheets()
      case 'leads': return renderLeads()
      case 'history': return renderHistory()
      case 'analytics': return renderAnalytics()
      case 'alerts': return renderAlerts()
      case 'callDetail': return renderCallDetail()
      default: return renderDashboard()
    }
  }

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans flex">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'w-56' : 'w-0 overflow-hidden'} transition-all duration-300 border-r border-border flex flex-col shrink-0`} style={{ backgroundColor: 'hsl(220, 24%, 8%)' }}>
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center"><FiPhone className="h-4 w-4 text-primary-foreground" /></div>
              <div><p className="text-sm font-semibold text-foreground leading-tight">CallDesk AI</p><p className="text-[10px] text-muted-foreground">Intelligent Calling</p></div>
            </div>
          </div>
          <div className="p-3 border-b border-border">
            <Label className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 block">Role</Label>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${userRole === 'agent' ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>Agent</span>
              <Switch checked={userRole === 'admin'} onCheckedChange={c => setUserRole(c ? 'admin' : 'agent')} />
              <span className={`text-xs ${userRole === 'admin' ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>Admin</span>
            </div>
            {userRole === 'agent' && (
              <Select value={currentAgentId} onValueChange={setCurrentAgentId}>
                <SelectTrigger className="mt-2 h-8 bg-input border-border text-foreground text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{agents.filter(a => a.role === 'agent').map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
              </Select>
            )}
          </div>
          <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
            {navItems.filter(item => !item.adminOnly || userRole === 'admin').map(item => (
              <button key={item.key} onClick={() => setCurrentView(item.key)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${currentView === item.key ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}>
                {item.icon}
                {item.label}
                {item.key === 'alerts' && showSampleData && flaggedCalls.length > 0 && (
                  <span className="ml-auto text-[10px] font-medium bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center">{flaggedCalls.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="p-3 border-t border-border">
            <Label className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 block">AI Agents</Label>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === MANAGER_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                <span className="text-muted-foreground truncate">Call Intelligence</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === FOLLOWUP_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                <span className="text-muted-foreground truncate">Auto Follow-up</span>
              </div>
            </div>
            <Separator className="bg-border my-2" />
            <div className="text-[10px] text-muted-foreground space-y-0.5">
              <p>Call Analysis Agent</p>
              <p>Sentiment Agent</p>
              <p>Compliance Agent</p>
              <p>Supervisor Alert Agent</p>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 flex flex-col min-w-0">
          <header className="h-12 border-b border-border flex items-center justify-between px-4 shrink-0 bg-card/50">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-muted-foreground hover:text-foreground transition-colors"><FiMenu className="h-4 w-4" /></button>
              <h1 className="text-sm font-semibold text-foreground">{viewTitles[currentView]}</h1>
              {activeAgentId && (
                <Badge className="bg-primary/20 text-primary border-primary/30 hover:bg-primary/20 text-[10px]">
                  <FiActivity className="mr-1 h-3 w-3 animate-pulse" />
                  {activeAgentId === MANAGER_AGENT_ID ? 'Analyzing...' : 'Generating...'}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">{userRole === 'admin' ? 'A' : (currentAgent?.avatar ?? 'U')}</div>
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-4">{renderView()}</div>
        </main>

        {/* Call Overlay */}
        <Dialog open={callOverlayOpen} onOpenChange={v => { if (!v && !callActive) setCallOverlayOpen(false) }}>
          <DialogContent className="sm:max-w-lg bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle className="text-foreground flex items-center gap-2">
                {callActive ? <FiPhone className="h-4 w-4 text-emerald-400" /> : callEnded ? <FiPhoneOff className="h-4 w-4 text-red-400" /> : null}
                {callActive ? 'Call In Progress' : callEnded ? 'Call Ended' : 'Preparing Call'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {callingLead && (
                <div className="flex items-center gap-3 p-3 rounded-md bg-secondary/50 border border-border">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">{callingLead.name.split(' ').map(n => n[0]).join('')}</div>
                  <div><p className="text-sm font-medium text-foreground">{callingLead.name}</p><p className="text-xs text-muted-foreground">{callingLead.phone} -- {callingLead.city}</p></div>
                  <div className="ml-auto"><PriorityBadge priority={callingLead.priority} /></div>
                </div>
              )}
              {(callActive || callEnded) && (
                <div className="text-center space-y-2">
                  <p className="text-3xl font-semibold text-foreground tabular-nums">{formatDuration(callTimer)}</p>
                  <WaveformVisualizer active={callActive && !callHeld} tick={waveformTick} />
                  {callHeld && <p className="text-xs text-amber-400">Call On Hold</p>}
                </div>
              )}
              {callActive && (
                <div className="flex items-center justify-center gap-3">
                  <Button variant={callMuted ? 'default' : 'outline'} size="sm" className={callMuted ? 'bg-amber-500 text-black hover:bg-amber-500/90' : 'border-border text-foreground hover:bg-secondary'} onClick={() => setCallMuted(!callMuted)}>
                    {callMuted ? <FiMicOff className="h-4 w-4 mr-1.5" /> : <FiMic className="h-4 w-4 mr-1.5" />}{callMuted ? 'Unmute' : 'Mute'}
                  </Button>
                  <Button variant={callHeld ? 'default' : 'outline'} size="sm" className={callHeld ? 'bg-amber-500 text-black hover:bg-amber-500/90' : 'border-border text-foreground hover:bg-secondary'} onClick={() => setCallHeld(!callHeld)}>
                    <FiPause className="h-4 w-4 mr-1.5" />{callHeld ? 'Resume' : 'Hold'}
                  </Button>
                  <Button size="sm" className="bg-red-500 text-white hover:bg-red-600" onClick={endCall}><FiPhoneOff className="h-4 w-4 mr-1.5" />End Call</Button>
                </div>
              )}
              {analyzing && (
                <div className="space-y-3 py-4">
                  <div className="flex items-center justify-center gap-2"><FiActivity className="h-4 w-4 text-primary animate-pulse" /><p className="text-sm text-foreground font-medium">Processing AI Analysis...</p></div>
                  <Skeleton className="h-4 w-full bg-muted" /><Skeleton className="h-4 w-3/4 bg-muted" /><Skeleton className="h-4 w-5/6 bg-muted" /><Skeleton className="h-8 w-full bg-muted" /><Skeleton className="h-4 w-2/3 bg-muted" />
                  <p className="text-xs text-muted-foreground text-center">Orchestrating 4 sub-agents: Call Analysis, Sentiment, Compliance, Escalation</p>
                </div>
              )}
              {analysisError && <div className="p-3 rounded-md bg-red-500/10 border border-red-500/30"><p className="text-sm text-red-400">{analysisError}</p></div>}
              {analysisResult && !analyzing && (
                <ScrollArea className="h-[350px]">
                  <IntelligenceCardView data={analysisResult} onGenerateFollowUp={handleOverlayFollowUp} followUpData={followUpData} followUpLoading={followUpLoading} />
                </ScrollArea>
              )}
              {callEnded && !analyzing && (
                <div className="flex justify-end gap-2">
                  {analysisResult && (
                    <Button variant="outline" size="sm" className="border-border text-foreground hover:bg-secondary" onClick={() => { const rc = calls[0]; if (rc) viewCallDetail(rc.id); setCallOverlayOpen(false) }}>
                      <FiEye className="h-3.5 w-3.5 mr-1.5" />View Detail
                    </Button>
                  )}
                  <Button size="sm" className="bg-secondary text-foreground hover:bg-secondary/80" onClick={() => setCallOverlayOpen(false)}><FiX className="h-3.5 w-3.5 mr-1.5" />Close</Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
