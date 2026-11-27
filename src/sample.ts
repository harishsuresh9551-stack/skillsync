
import type { Resume } from './engine/model'

export const sampleText = 'Morgan Vale\nProduct Operations Specialist\nmorgan.vale@example.com | (202) 555-0147\n\nSummary\nProduct operations specialist with experience coordinating launches, improving reporting workflows, and partnering with engineering and customer teams.\n\nExperience\nProduct Operations Specialist · Example Studio\nMar 2022 – Present\n- Built SQL dashboards in Tableau to monitor 18 services and surface issues before weekly launches.\n- Coordinated go-to-market handoffs for 12 projects, reducing average launch delays by 24%.\n- Developed a reporting playbook and trained 15 employees on data collection and stakeholder updates.\n- Responsible for weekly status reports and worked on the team roadmap.\n- Collaborated with support and product teams to document recurring issues and improve the intake process\nOperations Coordinator · Example Works\n2019 – 2022\n- Managed onboarding requests, prepared weekly capacity reports, and recieved feedback from internal teams.\n- Created a shared checklist for handoffs across engineering, support, and commercial teams.\n\nSkills\nProject Management · SQL · Tableau · Jira · Process Improvement · Microsoft Excel\n\nEducation\nBachelor of Business Administration · Example University, 2019'

export const sampleResume: Resume = {
  name: 'Morgan_Vale_Resume.txt', format: 'txt', bytes: new TextEncoder().encode(sampleText).length,
  pages: [{ text: sampleText }], warnings: [],
}

export const sampleJob = 'Product Operations Manager\n\nRequired skills\n- Project management and SQL for operational reporting.\n- Build dashboards in Power BI and drive process improvement.\n- Partner with teams using Jira.\n\nPreferred qualifications\n- Tableau, Agile, and stakeholder management.'
