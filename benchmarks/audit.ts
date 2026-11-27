
import type { Benchmark } from './types'

// Written before the final-audit fixes. This small synthetic split is not external validation.
export const audit: Benchmark = {
  skills: [
    { text: 'Maintained dashboards in PowerBI and loaded data from MS Excel.', skills: ['Power BI', 'Microsoft Excel'] },
    { text: 'TypeScript is required; familiarity with AWS is a plus. No Ruby or PHP experience is necessary.', mode: 'job', skills: ['TypeScript', 'AWS'] },
    { text: 'Built express services and documented an Express.js integration with PostgreSQL.', skills: ['Express.js', 'PostgreSQL'] },
    { text: 'Denver, CO · R&D assistant. Coordinated shipping and invoicing.', skills: [] },
    { text: 'Experience in user research and design systems. No familiarity with Jira.', skills: ['User Research', 'Design Systems'] },
    { text: 'Preferred: six months with Apache Spark, Redis or Airflow.', mode: 'job', skills: ['Apache Spark', 'Redis', 'Airflow'] },
    { text: 'Coordinated account management and lead generation in HubSpot.', skills: ['Account Management', 'Lead Generation', 'HubSpot'] },
    { text: 'Built inventory models using SQL and Pandas without Tableau.', skills: ['SQL', 'Pandas'] },
    { text: 'No need to know Kubernetes, Docker, or Ansible. Golang experience is essential.', mode: 'job', skills: ['Go'] },
    { text: 'Helped write clinical documentation and coordinated medication administration and infection control.', skills: ['Clinical Documentation', 'Medication Administration', 'Infection Control'] },
    { text: 'Updated files in styles.ts and site.js; developed an application in Vue.js.', skills: ['Vue'] },
    { text: 'Used IBM SPSS and R for statistical analysis.', skills: ['SPSS', 'R', 'Statistical Analysis'] },
    { text: 'Implemented A/B testing and delivered a conversion rate optimization plan.', skills: ['A/B Testing', 'Conversion Rate Optimization'] },
    { text: 'No experience with PostgreSQL, but maintained MySQL and Linux systems.', skills: ['MySQL', 'Linux'] },
    { text: 'Selected for an internal investigation. Go ahead with the assessment.', skills: [] },
  ],
  detectors: [
    { text: 'Experience: Coordinator\n- Managed 14 vendors.\nSkills: Procurement\nEducation: Diploma, Example College', flagged: [] },
    { text: 'Work Experience\n- Drafted an outline to improve onboarding.\nEducation\nExample College\nSkills\nStaff training', flagged: ['impact-number'] },
    { text: 'Core competencies\nBookkeeping\nAcademic qualifications\nExample Institute\nProfessional experience\n- Processed a a refund for a customer.', flagged: ['impact-number', 'repeated-word'] },
    { text: 'Career history\n- Coordinated a team of 6.\nEducation\nExample College\n[insert title]', flagged: ['skills', 'placeholders'] },
    { text: 'Skills\nSQL\nSummary\nI analyzed 40 samples and reported the outcome.', flagged: ['experience', 'education'] },
    { text: 'Education and training\nExample Academy\nExperience\n- They has led 8 interviews.\nSkills\nRecruitment', flagged: ['agreement'] },
    { text: 'Teaching Experience\n- Implimented an efficient lesson plan for 22 students.\nEducation\nExample College\nKey skills\nLesson Planning', flagged: ['spelling'] },
    { text: 'Employment History\n- Delivered a automated dashboard.\nEducation\nExample College\nSkills\nExcel', flagged: ['impact-number', 'article'] },
    { text: 'Projects\n- Shipped a prototype used by 50 participants.\nSkills\nPrototyping\nEducation\nExample College', flagged: ['experience'] },
    { text: 'Work history\n- Planned weekly campaigns.\n- Helped with an onboarding program.\nSkills\nEmail Marketing\nEducation\nExample College', flagged: ['impact-number'] },
    { text: 'Experience\n- Reduced delays by 15%.\n- Followed the the updated process.\nSkills\nLogistics\nEducation\nExample College', flagged: ['repeated-word'] },
    { text: 'Research experience\n- Closed surveys with no measurable result.\nSkills\nResearch\nEducation\nExample College', flagged: ['impact-number'] },
  ],
}
