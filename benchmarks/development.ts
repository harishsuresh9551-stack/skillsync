
import type { Benchmark } from './types'

export const development: Benchmark = {
  skills: [
    { text: 'Built reporting pipelines using Postgres, AWS, and Python.', skills: ['PostgreSQL', 'AWS', 'Python'] },
    { text: 'Developed JavaScript and CSS components in Vue.js.', skills: ['JavaScript', 'CSS', 'Vue'] },
    { text: 'No experience with Kubernetes. Deployed Docker containers.', skills: ['Docker'] },
    { text: 'Go to the classroom and bring the forms.', skills: [] },
    { text: 'Patient care, EHR and BLS.', skills: ['Patient Care', 'Electronic Health Records', 'Basic Life Support'] },
    { text: 'Experience with user research and Figma required. Jira is not required.', skills: ['User Research', 'Figma'], mode: 'job' },
    { text: 'Skills: R, Python, SQL and PowerBI.', skills: ['R', 'Python', 'SQL', 'Power BI'] },
    { text: 'Launched email marketing and SEO campaigns after market research.', skills: ['Email Marketing', 'Search Engine Optimization', 'Market Research'] },
    { text: 'Maintained CI/CD with K8s and Jenkins. Scrum is a plus.', skills: ['CI/CD', 'Kubernetes', 'Jenkins', 'Scrum'], mode: 'job' },
    { text: 'Processed payroll and accounts payable in QuickBooks.', skills: ['Payroll', 'Accounts Payable', 'QuickBooks'] },
  ],
  detectors: [
    { text: 'Experience\n- Built reports for 12 teams.\nSkills\nExcel\nEducation\nExample University', flagged: [] },
    { text: 'Experience\n- Created draft reports.\nEducation\nExample College', flagged: ['skills', 'impact-number'] },
    { text: 'Education\nExample College\nSkills\nSQL\nPlaceholder text', flagged: ['experience', 'placeholders'] },
    { text: 'Work History\n- they was very good at reporting.\n- Implemented a a process.\n- recieved 28 tickets.', flagged: ['education', 'skills', 'spelling', 'agreement', 'repeated-word'] },
    { text: 'Technical Skills\nData Modeling\nEducation\nExample University\nProjects\n- Built an unique dashboard.', flagged: ['experience', 'article', 'impact-number'] },
    { text: 'Experience\n- Reduced processing time by 30%.\nEducation\nExample University\nSkills\nSQL', flagged: [] },
    { text: 'Professional experience\n- Shipped a checklist for 3 clients.\nAcademic Background\nB.A. History\nCore Competencies\nCommunication', flagged: [] },
    { text: 'Career History\n- Presented a analysis of demand.\n- Tracked expenses.', flagged: ['skills', 'education', 'article', 'impact-number'] },
  ],
}
