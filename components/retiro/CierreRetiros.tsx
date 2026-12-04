import { FormularioNewsletter } from "@/components/retiro/FormularioNewsletter";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getI18n } from "@/lib/i18n-server";

/**
 * End of every retreat page and of /retiros: two next steps side by side —
 * hold your own retreat here, or get news about upcoming ones.
 * `origen` (retreat slug or "retiros") goes with the signup.
 */
export async function CierreRetiros({ origen }: { origen: string }) {
  const { t, href } = await getI18n();
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="flex flex-col rounded-card bg-laguna-900 p-6 text-crema-50 shadow-card sm:p-8">
        <Icon name="yoga" size={28} className="text-arena-500" />
        <h2 className="mt-3 font-display text-h3 text-crema-50">{t("Organiza tu retiro aquí", "Hold your retreat here")}</h2>
        <p className="mt-2 text-crema-50/85">
          {t(
            "Hospedaje, comida a base de plantas y toda la logística frente a la laguna. Tú te enfocas en tu grupo.",
            "Lodging, plant-based food and all the logistics by the lake. You focus on your group.",
          )}
        </p>
        <div className="mt-auto flex flex-wrap gap-3 pt-6">
          <Button href={`${href("/organiza-tu-retiro")}#cotizar`}>{t("Cotiza tu retiro", "Get a quote")}</Button>
          <Button href={href("/organiza-tu-retiro")} variant="inverse">
            {t("Cómo funciona", "How it works")}
          </Button>
        </div>
      </div>
      <div className="flex flex-col rounded-card bg-crema-50 p-6 shadow-card sm:p-8">
        <Icon name="correo" size={28} className="text-arena-600" />
        <h2 className="mt-3 font-display text-h3 text-laguna-900">{t("Entérate de los próximos retiros", "Hear about upcoming retreats")}</h2>
        <p className="mt-2 mb-5 text-ink-700">
          {t(
            "Te avisamos por correo cuando abramos fechas nuevas, antes que en redes.",
            "We'll email you when new dates open, before we post them anywhere else.",
          )}
        </p>
        <div className="mt-auto">
          <FormularioNewsletter origen={origen} />
        </div>
      </div>
    </div>
  );
}
