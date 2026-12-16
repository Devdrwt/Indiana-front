import Sidebar from "@/components/Sidebar";
import VisiteGuidee from "@/components/VisiteGuidee";
import { exigerSessionPage } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Espace connecté. Le proxy filtre déjà les visiteurs sans session ; cette
 * vérification double la barrière et fournit le nom affiché.
 */
export default async function EspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const utilisateur = await exigerSessionPage();

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      <Sidebar nom={utilisateur.nom} />
      <main id="contenu" tabIndex={-1} className="flex-1 min-w-0 p-6 md:p-10 max-w-[1400px]">
        {children}
      </main>
      <VisiteGuidee />
    </div>
  );
}
