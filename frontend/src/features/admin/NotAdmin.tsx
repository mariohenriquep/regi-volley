import { t } from '@/i18n';
export function NotAdmin() {
  return <p className="py-8 text-center font-medium">{t.admin.notAdmin}</p>;
}
