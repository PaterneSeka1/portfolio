import LoginForm from "./LoginForm"

export const metadata = { title: "Connexion — PS Admin" }

const NOTICES = {
  expired: { tone: "warning", text: "Votre session a expiré ou a été fermée depuis un autre appareil. Reconnectez-vous pour continuer." },
  revoked: { tone: "info", text: "Tous les appareils ont été déconnectés." },
  logout: { tone: "info", text: "Vous êtes déconnecté." },
}

export default async function AdminLoginPage({ searchParams }) {
  const query = await searchParams
  const key = ["expired", "revoked", "logout"].find((name) => query[name])
  return <LoginForm next={typeof query.next === "string" ? query.next : ""} notice={key ? NOTICES[key] : null} />
}
