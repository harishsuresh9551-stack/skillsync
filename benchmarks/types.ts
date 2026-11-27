
export interface SkillExample {
  text: string
  skills: string[]
  mode?: 'resume' | 'job'
}
export interface DetectorExample {
  text: string
  flagged: string[]
}
export interface Benchmark {
  skills: SkillExample[]
  detectors: DetectorExample[]
}
export const evaluatedDetectors = [
  'experience', 'education', 'skills', 'impact-number', 'spelling',
  'repeated-word', 'agreement', 'article', 'placeholders',
] as const
