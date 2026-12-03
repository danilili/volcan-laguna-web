import { Icon } from "@/components/ui/Icon";
import { getI18n } from "@/lib/i18n-server";
import { whatsappUrl } from "@/lib/site";

/** Floating WhatsApp button, bottom-right, always visible. */
export async function WhatsAppFloat({ message }: { message?: string }) {
  const { t } = await getI18n();
  return (
    <a
      href={whatsappUrl(message ?? t("Hola, me interesa hospedarme en Volcán Laguna.", "Hi, I'm interested in staying at Volcán Laguna."))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("Escríbenos por WhatsApp", "Message us on WhatsApp")}
      className="fixed right-4 bottom-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-pill bg-whatsapp text-white shadow-float transition-[transform,background-color] duration-200 hover:scale-105 hover:bg-whatsapp-dark sm:right-6 sm:bottom-6"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <Icon name="whatsapp" size={28} />
    </a>
  );
}
