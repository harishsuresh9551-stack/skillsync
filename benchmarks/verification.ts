
import type { Benchmark } from './types'

// Added after the initial rule changes and used for follow-up fixes. Includes skills outside the built-in vocabulary.
export const verification: Benchmark = {
  skills: [
    { text: 'Used Tableau and PostgreSQL to monitor subscriptions in the Midwest.', skills: ['Tableau', 'PostgreSQL'] },
    { text: 'Preferred qualifications\n- Experience with Figma and Adobe Premiere Pro.\n- Basic understanding of brand strategy.', mode: 'job', skills: ['Figma', 'Adobe Premiere Pro', 'Brand Strategy'] },
    { text: 'Built reporting notebooks in Python with Matplotlib and Pandas.', skills: ['Python', 'Matplotlib', 'Pandas'] },
    { text: 'Managed a remote team and introduced conflict resolution workshops.', skills: ['Conflict Resolution'] },
    { text: 'Coordinated salary reports using Excel and Power Automate.', skills: ['Microsoft Excel', 'Power Automate'] },
    { text: 'Located in Phoenix, AZ. Frequently traveled to regional customer sites.', skills: [] },
    { text: 'No previous experience in Java or Kotlin is expected. Experience with Swift is essential.', mode: 'job', skills: ['Swift'] },
    { text: 'Created dashboards in Google Sheets, with additional data analysis in R.', skills: ['Google Sheets', 'Data Analysis', 'R'] },
    { text: 'Applied adaptive teaching and classroom management techniques in a public school.', skills: ['Classroom Management'] },
    { text: 'Supported Zendesk incidents, triaged requests in Jira, and improved customer support.', skills: ['Zendesk', 'Jira', 'Customer Service'] },
    { text: 'Vaccination training included infection control and electronic health records.', skills: ['Infection Control', 'Electronic Health Records'] },
    { text: 'Coordinated procurement and implemented six sigma methods using Minitab.', skills: ['Procurement', 'Six Sigma', 'Minitab'] },
  ],
  detectors: [
    { text: 'Experience\n- Built a registry used by 400 households.\nEducation\nExample University\nSkills\nLogistics', flagged: [] },
    { text: 'Teaching Experience\n- They was available for 25 students.\nEducation\nExample Institute\nSkills\nLesson Planning', flagged: ['agreement'] },
    { text: 'Education and Training\nUniversity diploma\nProjects\n- Created a checklist.\nCore Skills\nTechnical Writing', flagged: ['experience', 'impact-number'] },
    { text: 'Experience\n- Handled 42 requests per day.\nSkills\nExcel and SQL', flagged: ['education'] },
    { text: 'Work History\n- Reported on a automated assembly line.\nEducation\nExample College\nSkills\nQuality Assurance', flagged: ['article', 'impact-number'] },
    { text: 'Industry Experience\n- Manged invoice intake for 8 vendors.\nEducation\nExample Institute\nSkills\nForecasting', flagged: ['spelling'] },
    { text: 'Experience\n- Prepared the the monthly handover.\nQualifications\nTraining certificate\nEducation\nExample School\nSkills\nPublic speaking', flagged: ['impact-number', 'repeated-word'] },
    { text: 'Education\nExample University\nRelevant Experience\n- Built a test suite covering 90% of implemented paths.\nSkills\n[insert tool names]', flagged: ['placeholders'] },
    { text: 'Skills\nData Analysis\nExperience\n- These reports has helped reduce processing time by 12%.\nEducation\nExample College', flagged: ['agreement'] },
    { text: 'Employment History\n- Saved $1,000 in licensing fees.\nEducation\nExample College', flagged: ['skills'] },
  ],
}
