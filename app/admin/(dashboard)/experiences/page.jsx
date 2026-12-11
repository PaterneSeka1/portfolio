import { getAllExperiences } from "@/features/content/server/experiences"
import { getAllSkills } from "@/features/content/server/skills"
import ExperienceList from "./ExperienceList"

export const dynamic = "force-dynamic"
export const metadata = { title: "Expérience — Administration" }

export default async function AdminExperiencesPage() {
  const [experiences, skills] = await Promise.all([getAllExperiences(), getAllSkills()])
  return (
    <ExperienceList
      experiences={JSON.parse(JSON.stringify(experiences))}
      suggestions={skills.map((skill) => ({ name: skill.name, category: skill.category }))}
    />
  )
}
