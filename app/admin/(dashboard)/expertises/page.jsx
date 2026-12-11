import { getAllExpertises } from "@/features/content/server/expertises"
import { getAllSkills } from "@/features/content/server/skills"
import ExpertiseList from "./ExpertiseList"

export const dynamic = "force-dynamic"
export const metadata = { title: "Expertise — Administration" }

export default async function AdminExpertisesPage() {
  const [expertises, skills] = await Promise.all([getAllExpertises(), getAllSkills()])
  return (
    <ExpertiseList
      expertises={JSON.parse(JSON.stringify(expertises))}
      suggestions={skills.map((skill) => ({ name: skill.name, category: skill.category }))}
    />
  )
}
