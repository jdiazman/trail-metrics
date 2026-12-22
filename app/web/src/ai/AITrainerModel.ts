export interface AITrainerAnalysys {
  summary: string
  progress: {
    distance: number | null
    elevation: number | null
    activities: number | null
  }
  status:
    | 'ON_TRACK'
    | 'BELOW_TARGET'
    | 'ABOVE_TARGET'
    | 'IMPROVING'
    | 'DECLINING'
    | 'HIGH_WORKLOAD'
    | 'INSUFFICIENT_DATA'
  strengths: string[]
  weaknesses: string[]
  recommendations: string[]
  confidence: 'low' | 'medium' | 'high'
}