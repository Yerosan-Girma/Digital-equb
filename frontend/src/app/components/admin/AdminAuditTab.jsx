import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import AuditLogs from "./AuditLogs";
import { useI18n } from "../../providers/I18nProvider";

function AdminAuditTab() {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("admin.auditTabTitle")}</CardTitle>
        <CardDescription>{t("admin.auditTabDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <AuditLogs />
      </CardContent>
    </Card>
  );
}

export default AdminAuditTab;
