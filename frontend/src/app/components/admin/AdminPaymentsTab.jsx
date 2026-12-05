import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import PaymentManagement from "./PaymentManagement";
import { useI18n } from "../../providers/I18nProvider";

function AdminPaymentsTab() {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("admin.paymentsTabTitle")}</CardTitle>
        <CardDescription>{t("admin.paymentsTabDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <PaymentManagement />
      </CardContent>
    </Card>
  );
}

export default AdminPaymentsTab;
